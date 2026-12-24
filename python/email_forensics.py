"""Email Forensics: explains why an email looks genuine or suspicious.

It reads a raw message (.eml) with the Python standard library. It never opens a link,
runs an attachment or contacts a server. From a terminal:

    python3 email_forensics.py message.eml
"""
from __future__ import annotations

import hashlib
import re
import sys
from datetime import timezone
from email import message_from_bytes, policy
from email.utils import getaddresses, parsedate_to_datetime
from html.parser import HTMLParser
from urllib.parse import unquote, urlsplit

BRANDS = {
    "microsoft": {"microsoft.com", "office.com", "live.com"}, "google": {"google.com", "gmail.com"},
    "paypal": {"paypal.com"}, "apple": {"apple.com", "icloud.com"}, "amazon": {"amazon.com", "amazon.ca"},
    "docusign": {"docusign.com", "docusign.net"}, "linkedin": {"linkedin.com"}, "netflix": {"netflix.com"},
    "interac": {"interac.ca"}, "fedex": {"fedex.com"},
}
# Endings with two parts, so "shop.example.co.uk" is read as "example.co.uk". A short list, not the full registry.
TWO_PART = {"co.uk", "org.uk", "gov.uk", "ac.uk", "co.in", "gov.in", "com.au", "co.nz", "co.jp", "com.br", "gc.ca",
            "on.ca"}
# Characters that look alike, and what they are meant to be read as.
SWAPS = [("rn", "m"), ("vv", "w"), ("0", "o"), ("1", "l"), ("3", "e"), ("5", "s"), ("4", "a")]
PRESSURE = {
    "a deadline": r"\b(within \d+ (hours?|minutes?)|by (the )?end of (the )?day|immediately|urgent(ly)?"
                  r"|expires? today|final notice)\b",
    "secrecy": r"\b(confidential|keep this between us|do(n't| not) (tell|mention|call)|can'?t talk)\b",
    "money": r"\b(wire transfer|gift cards?|bank (details|account)|direct deposit|overdue|payment)\b",
    "account access": r"\b(verify your|confirm your (password|account|identity)|password (will )?expires?"
                      r"|suspended|unusual sign-?in)\b",
}
# The first bytes of a file show what it really is, whatever its name says.
MAGIC = [(b"MZ", "a Windows program", {"exe", "dll", "scr"}), (b"%PDF", "a PDF", {"pdf"}),
         (b"PK\x03\x04", "a ZIP-based file", {"zip", "docx", "xlsx", "pptx", "docm", "xlsm", "jar", "apk"}),
         (b"\x89PNG", "a PNG image", {"png"}), (b"\xff\xd8\xff", "a JPEG image", {"jpg", "jpeg"}),
         (b"\xd0\xcf\x11\xe0", "an older Office file", {"doc", "xls", "ppt", "msi"}),
         (b"<!DOCTYPE html", "a web page", {"html", "htm"}), (b"<html", "a web page", {"html", "htm"})]
# File types that run code when opened.
RUNS = {"exe", "scr", "js", "vbs", "bat", "cmd", "ps1", "hta", "lnk", "iso", "img", "msi", "jar", "apk"}
MACROS = {"docm", "xlsm", "pptm"}
MOST_LINKS = 50  # A newsletter can hold hundreds, and the first ones show the pattern.


def main_domain(host: str) -> str:
    parts = host.lower().strip(".").split(".")
    return ".".join(parts[-3:] if ".".join(parts[-2:]) in TWO_PART else parts[-2:])


def defang(text: str) -> str:
    """Make an address safe to paste into a report."""
    return re.sub(r"^http", "hxxp", text, flags=re.I).replace(".", "[.]").replace("@", "[@]")


def domain_of(email: str) -> str:
    return email.rpartition("@")[2].lower()


def split_link(link: str):
    """Split a link into its parts. Returns None if the address is broken or names no server."""
    try:
        parts = urlsplit(link if "//" in link else "//" + link)
    except ValueError:
        return None
    return parts if parts.hostname else None


def edits(a: str, b: str) -> int:
    """How many single-letter changes turn a into b (Damerau-Levenshtein)."""
    rows = [list(range(len(b) + 1))]
    for i, x in enumerate(a, 1):
        row = [i]
        for j, y in enumerate(b, 1):
            best = min(rows[-1][j] + 1, row[-1] + 1, rows[-1][j - 1] + (x != y))
            if i > 1 and j > 1 and x == b[j - 2] and a[i - 2] == y:
                best = min(best, rows[-2][j - 2] + 1)
            row.append(best)
        rows.append(row)
    return rows[-1][-1]


def imitates(domain: str, known: dict) -> str | None:
    """Return the name a domain pretends to be, if any."""
    main = main_domain(domain)
    if any(main in real for real in known.values()):
        return None
    words = {w for label in domain.lower().split(".")[:-1] for w in [label, *label.split("-")]}
    for name in known:
        for word in words:
            plain = word
            for fake, real in SWAPS:
                plain = plain.replace(fake, real)
            if name in (word, plain) or (len(name) >= 6 and len(word) >= 5 and edits(word, name) == 1):
                return name
    return None


class Page(HTMLParser):
    """Collects visible text, links and hidden text from an HTML body."""

    VOID = {"br", "img", "hr", "input", "meta", "link", "area", "base", "col", "wbr"}

    def __init__(self):
        super().__init__()
        self.text, self.links, self.hidden, self.forms = [], [], [], 0
        self._link, self._stack = None, []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        style = (attrs.get("style") or "").replace(" ", "").lower()
        invisible = bool(re.search(
            r"display:none|visibility:hidden|font-size:[01](px|pt)?(;|$)|opacity:0(;|$)", style))
        if tag == "a" and attrs.get("href"):
            self._link = [attrs["href"].strip(), ""]
        if tag == "form":
            self.forms += 1
        if tag not in self.VOID:
            self._stack.append((tag, invisible or tag in ("style", "script")))

    def handle_endtag(self, tag):
        if tag == "a" and self._link:
            self.links.append(tuple(self._link))
            self._link = None
        for i in range(len(self._stack) - 1, -1, -1):
            if self._stack[i][0] == tag:
                del self._stack[i:]
                break

    def handle_data(self, data):
        if any(tag in ("style", "script") for tag, _ in self._stack):
            return
        if any(hidden for _, hidden in self._stack):
            if data.strip():
                self.hidden.append(data.strip())
            return
        self.text.append(data)
        if self._link:
            self._link[1] += data


def address(message, header):
    """Return (display name, address) from a header."""
    try:
        found = getaddresses([str(message.get(header, ""))])
    except Exception:  # A malformed header can raise almost anything, and must not stop the analysis.
        found = []
    return found[0] if found else ("", "")


def route(message):
    """Rebuild the path from the Received headers, oldest first."""
    hops = []
    for raw in reversed(message.get_all("Received", [])):
        raw = " ".join(str(raw).split())
        came = re.search(r"\bfrom\s+(\S+)", raw)
        by = re.search(r"\bby\s+(\S+)", raw)
        ip = re.search(r"\[(?:IPv6:)?([0-9a-fA-F.:]+)\]", raw)
        try:
            when = parsedate_to_datetime(raw.rsplit(";", 1)[1].strip())
            when = when.replace(tzinfo=timezone.utc) if when.tzinfo is None else when
        except (IndexError, ValueError, TypeError):
            when = None
        hops.append({"from": came[1].strip("();") if came else "not given",
                     "by": by[1].strip("();") if by else "not given",
                     "ip": ip[1] if ip else "", "when": when})
    for i, hop in enumerate(hops):
        last = hops[i - 1]["when"] if i else None
        hop["delay"] = round((hop["when"] - last).total_seconds()) if last and hop["when"] else None
    return hops


def login_checks(message):
    """Read SPF, DKIM and DMARC results recorded by the receiving server (the topmost header)."""
    header = " ".join(str((message.get_all("Authentication-Results") or [""])[0]).split())
    return {name: (re.search(rf"\b{name}=(\w+)", header, re.I) or [None, "missing"])[1].lower()
            for name in ("spf", "dkim", "dmarc")}


class Findings(list):
    """The problems found in one message, and the score they add up to."""

    def add(self, points: int, title: str, why: str, area: str) -> None:
        level = "risk" if points >= 20 else "care" if points > 0 else "ok"
        self.append({"points": points, "title": title, "why": why, "area": area, "level": level})

    def score(self) -> int:
        """The same problem on five links is one lesson, so repeated findings count once at full weight."""
        seen, total = set(), 0
        for finding in self:
            total += finding["points"] // 5 if finding["title"] in seen else finding["points"]
            seen.add(finding["title"])
        return min(100, total)


def check_sender(findings, name, sender, reply, bounce, known) -> str | None:
    """Look for a sender who pretends to be someone else. Returns the imitated name, if any."""
    host = domain_of(sender)
    imitated = imitates(host, known) if host else None
    if imitated:
        findings.add(40, "Look-alike sender",
                     f"{host} is made to look like “{imitated}”, but it belongs to someone else.", "Sender")
    claimed = next((brand for brand in known if re.search(rf"\b{re.escape(brand)}\b", name.lower())
                    and main_domain(host) not in known[brand]), None)
    if claimed and not imitated:
        findings.add(30, "Borrowed name", f"The display name says “{claimed}”, but the address is at {host}.", "Sender")
    if "@" in name and domain_of(name).strip(" >\"") != host:
        findings.add(30, "Address hidden in the name", f"The name shows {name}, but the message is from {sender}.",
                     "Sender")
    if reply and main_domain(domain_of(reply)) != main_domain(host):
        findings.add(25, "Replies go somewhere else", f"A reply would go to {reply}, not to {sender}.", "Sender")
    if bounce and main_domain(domain_of(bounce)) != main_domain(host):
        findings.add(5, "Different return address",
                     f"Bounced mail goes to {bounce}. Newsletters do this too, so it is a weak sign.", "Sender")
    return imitated


def check_authentication(findings, checks, host) -> None:
    failed = [name.upper() for name, result in checks.items() if result in ("fail", "softfail", "permerror")]
    missing = [name.upper() for name, result in checks.items() if result in ("missing", "none")]
    if checks["dmarc"] == "fail":
        findings.add(30, "Failed sender check",
                     f"{', '.join(failed)} failed, so the message can’t prove it came from {host}.", "Authentication")
    elif failed:
        findings.add(15, "Partly failed sender check", f"{', '.join(failed)} did not pass.", "Authentication")
    if missing:
        findings.add(8, "Missing sender check",
                     f"There is no {', '.join(missing)} result, so nothing confirms the sender.", "Authentication")
    if not failed and not missing:
        findings.add(0, "Sender checks passed",
                     f"SPF, DKIM and DMARC passed for {host}. That proves the domain, not good intentions.",
                     "Authentication")


def check_route(findings, hops) -> None:
    delays = [hop["delay"] for hop in hops if hop["delay"] is not None]
    # Servers' clocks differ a little, so a few minutes backwards is normal.
    if any(delay < -300 for delay in delays):
        findings.add(12, "Time runs backwards",
                     "One server’s timestamp is earlier than the one before it. A header may be forged.", "Route")
    if any(delay > 3600 for delay in delays):
        findings.add(5, "Long delay", "The message waited for more than an hour on the way.", "Route")


def read_body(message):
    """Return the parsed HTML, the plain text and the attachments as (file name, type, bytes)."""
    page, plain, attachments = Page(), "", []
    for part in message.walk():
        if part.is_multipart():
            continue
        filename = part.get_filename()
        kind = part.get_content_type()
        if filename or part.get_content_disposition() == "attachment":
            attachments.append((filename or "unnamed", kind, part.get_payload(decode=True) or b""))
        elif kind in ("text/html", "text/plain"):
            try:
                body = part.get_content()
            except (LookupError, UnicodeError):
                body = (part.get_payload(decode=True) or b"").decode("utf-8", "replace")
            if kind == "text/html":
                page.feed(body)
            else:
                plain += body
    return page, plain, attachments


def check_links(findings, links, sender, known, reported=None) -> list[dict]:
    """Compare what each link shows with what it opens. Returns the links in a form that can't be clicked.

    reported  a look-alike domain that the sender check has already described
    """
    shown_links = []
    for url, label in links:
        parts = split_link(url)
        if not parts:
            continue
        target, notes = parts.hostname.lower(), []
        shown = re.search(r"(?:https?://)?((?:[a-z0-9-]+\.)+[a-z]{2,})", label.lower())
        if shown and main_domain(shown[1]) != main_domain(target):
            notes.append(f"shows {shown[1]}")
            findings.add(35, "Link shows one place and opens another",
                         f"The text says {shown[1]}, but it opens {target}.", "Links")
        imitated = imitates(target, known)
        if imitated:
            notes.append(f"imitates {imitated}")
            if main_domain(target) != reported:
                findings.add(30, "Look-alike link", f"{target} is made to look like “{imitated}”.", "Links")
        if re.fullmatch(r"[\d.]+", target):
            notes.append("numeric address")
            findings.add(25, "Link to a bare IP address",
                         f"{target} has no name. Genuine sign-in pages rarely do this.", "Links")
        if "xn--" in target:
            notes.append("special characters")
            findings.add(25, "Look-alike letters in a link",
                         f"{target} uses characters from another alphabet.", "Links")
        if parts.username:
            notes.append("hidden destination")
            findings.add(25, "Hidden destination",
                         f"Everything before the @ is ignored. The link opens {target}.", "Links")
        carries_address = re.search(r"[?&](email|e|user|id)=[^&]*(@|%40)", url, re.I)
        if sender and carries_address and sender.lower() not in unquote(url).lower():
            notes.append("carries your address")
            findings.add(10, "Your address is in the link",
                         "The link tells the sender exactly who clicked it.", "Links")
        shown_links.append({"text": " ".join(label.split())[:90], "url": defang(url)[:160], "notes": notes})
    return shown_links


def check_wording(findings, text, page) -> None:
    pressure = [label for label, pattern in PRESSURE.items() if re.search(pattern, text, re.I)]
    if len(pressure) >= 2:
        findings.add(8 * len(pressure), "Pressure tactics",
                     f"The wording combines {', '.join(pressure[:-1])} and {pressure[-1]}.", "Wording")
    elif pressure:
        findings.add(5, "A little pressure",
                     f"The wording mentions {pressure[0]}. That is common in genuine mail too.", "Wording")
    if page.hidden:
        sample = page.hidden[0][:80].rstrip(". ")
        findings.add(15, "Hidden text",
                     f"The message contains text you can’t see: “{sample}”. It can confuse spam filters.", "Wording")
    if page.forms:
        findings.add(25, "Form inside the email",
                     "It asks you to type information straight into the message.", "Wording")


def real_type(data: bytes):
    """Name a file type from its first bytes. Returns (description, usual endings), or None if unknown."""
    beginning = data.lstrip()[:20].lower()
    return next(((label, endings) for magic, label, endings in MAGIC if beginning.startswith(magic.lower())), None)


def check_attachments(findings, attachments) -> list[dict]:
    files = []
    for filename, kind, data in attachments:
        ending = filename.lower().rpartition(".")[2]
        real, notes = real_type(data), []
        if re.search(r"\.(pdf|docx?|xlsx?|jpe?g|png|txt)\.\w{2,4}$", filename, re.I):
            notes.append("two file endings")
            findings.add(30, "Disguised file name",
                         f"{filename} has two endings. Only the last one, .{ending}, counts.", "Attachments")
        if real and ending not in real[1]:
            notes.append(f"really {real[0]}")
            findings.add(35, "File is not what it says", f"{filename} is really {real[0]}.", "Attachments")
        if ending in RUNS:
            notes.append("can run code")
            findings.add(35, "File that runs code",
                         f"A .{ending} file can take over a computer when opened.", "Attachments")
        elif ending in MACROS:
            notes.append("can contain macros")
            findings.add(25, "Office file with macros", f"{filename} can run hidden commands.", "Attachments")
        elif ending in ("html", "htm"):
            notes.append("opens a web page")
            findings.add(20, "Web page as an attachment",
                         "Attached web pages are often fake sign-in forms that avoid link scanners.", "Attachments")
        files.append({"name": filename, "size": len(data), "type": real[0] if real else kind,
                      "sha256": hashlib.sha256(data).hexdigest(), "notes": notes})
    return files


def analyse(raw: bytes | str, company: str = "") -> dict:
    """Examine one raw message. `company` is the reader's own domain, so imitations of it are noticed too."""
    if isinstance(raw, str):
        raw = raw.lstrip("\ufeff\r\n ").encode("utf-8", "surrogateescape")
    message = message_from_bytes(raw, policy=policy.default)
    if not message.get("From") and not message.get("Received"):
        raise ValueError("That doesn’t look like a raw email. It needs headers such as From and Received.")

    known = dict(BRANDS)
    if company:
        known[main_domain(company).split(".")[0]] = {main_domain(company)}
    name, sender = address(message, "From")
    reply, bounce = address(message, "Reply-To")[1], address(message, "Return-Path")[1]
    host, checks, hops = domain_of(sender), login_checks(message), route(message)
    page, plain, attachments = read_body(message)
    text = " ".join((plain + " " + " ".join(page.text) + " " + str(message.get("Subject", ""))).split())
    plain_links = [(url.rstrip(".,)>"), "") for url in re.findall(r"https?://[^\s<>\"']+", plain)]
    links = list(dict.fromkeys(page.links + plain_links))[:MOST_LINKS]

    findings = Findings()
    imitated = check_sender(findings, name, sender, reply, bounce, known)
    check_authentication(findings, checks, host)
    check_route(findings, hops)
    shown_links = check_links(findings, links, sender, known, reported=main_domain(host) if imitated else None)
    check_wording(findings, text, page)
    files = check_attachments(findings, attachments)

    score = findings.score()
    link_hosts = {parts.hostname.lower() for parts in (split_link(url) for url, _ in links) if parts}
    return {
        "verdict": "high" if score >= 50 else "care" if score >= 20 else "low", "score": score,
        "subject": str(message.get("Subject", "")), "from_name": name, "from": sender, "reply_to": reply,
        "date": str(message.get("Date", "")), "checks": checks,
        "hops": [{**h, "when": h["when"].astimezone(timezone.utc).isoformat() if h["when"] else None} for h in hops],
        "findings": sorted(findings, key=lambda f: -f["points"]), "links": shown_links, "files": files,
        "indicators": {"domains": [defang(d) for d in sorted({host, domain_of(reply), *link_hosts} - {""})],
                       "addresses": sorted({defang(h["ip"]) for h in hops if h["ip"]}),
                       "hashes": [f["sha256"] for f in files if f["notes"]]}}


def main(paths):
    if not paths:
        sys.exit(__doc__)
    for path in paths:
        with open(path, "rb") as handle:
            result = analyse(handle.read())
        print(f"{path}: {result['verdict'].upper()} risk, score {result['score']} of 100")
        for f in result["findings"]:
            print(f"  [{f['level']:<4}] {f['title']}: {f['why']}")


if __name__ == "__main__":
    main(sys.argv[1:])
