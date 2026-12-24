"""Email Forensics: explains why an email looks genuine or suspicious.

It reads a raw message (.eml) with the Python standard library. It never opens a link,
runs an attachment or contacts a server. From a terminal:

    python email_forensics.py message.eml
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
TWO_PART = {"co.uk", "org.uk", "gov.uk", "ac.uk", "co.in", "gov.in", "com.au", "co.nz", "co.jp", "com.br", "gc.ca", "on.ca"}
SWAPS = [("rn", "m"), ("vv", "w"), ("0", "o"), ("1", "l"), ("3", "e"), ("5", "s"), ("4", "a")]
PRESSURE = {
    "a deadline": r"\b(within \d+ (hours?|minutes?)|by (the )?end of (the )?day|immediately|urgent(ly)?|expires? today|final notice)\b",
    "secrecy": r"\b(confidential|keep this between us|do(n't| not) (tell|mention|call)|can'?t talk)\b",
    "money": r"\b(wire transfer|gift cards?|bank (details|account)|direct deposit|overdue|payment)\b",
    "account access": r"\b(verify your|confirm your (password|account|identity)|password (will )?expires?|suspended|unusual sign-?in)\b",
}
# The first bytes of a file show what it really is, whatever its name says.
MAGIC = [(b"MZ", "a Windows program", {"exe", "dll", "scr"}), (b"%PDF", "a PDF", {"pdf"}),
         (b"PK\x03\x04", "a ZIP-based file", {"zip", "docx", "xlsx", "pptx", "docm", "xlsm", "jar", "apk"}),
         (b"\x89PNG", "a PNG image", {"png"}), (b"\xff\xd8\xff", "a JPEG image", {"jpg", "jpeg"}),
         (b"\xd0\xcf\x11\xe0", "an older Office file", {"doc", "xls", "ppt", "msi"}),
         (b"<!DOCTYPE html", "a web page", {"html", "htm"}), (b"<html", "a web page", {"html", "htm"})]
RUNS = {"exe", "scr", "js", "vbs", "bat", "cmd", "ps1", "hta", "lnk", "iso", "img", "msi", "jar", "apk"}
MACROS = {"docm", "xlsm", "pptm"}


def main_domain(host: str) -> str:
    parts = host.lower().strip(".").split(".")
    return ".".join(parts[-3:] if ".".join(parts[-2:]) in TWO_PART else parts[-2:])


def defang(text: str) -> str:
    """Make an address safe to paste into a report."""
    return re.sub(r"^http", "hxxp", text, flags=re.I).replace(".", "[.]").replace("@", "[@]")


def link_host(link: str) -> str:
    """The server a link opens, or nothing if the address is broken."""
    try:
        return (urlsplit(link if "//" in link else "//" + link).hostname or "").lower()
    except ValueError:
        return ""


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
        invisible = bool(re.search(r"display:none|visibility:hidden|font-size:[01](px|pt)?(;|$)|opacity:0(;|$)", style))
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
    except Exception:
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
        hops.append({"from": came[1].strip("();") if came else "not given", "by": by[1].strip("();") if by else "not given",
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


def analyse(raw: bytes | str, company: str = "") -> dict:
    if isinstance(raw, str):
        raw = raw.lstrip("\ufeff\r\n ").encode("utf-8", "surrogateescape")
    message = message_from_bytes(raw, policy=policy.default)
    if not message.get("From") and not message.get("Received"):
        raise ValueError("That doesn’t look like a raw email. It needs headers such as From and Received.")
    findings = []

    def add(points, title, why, area):
        findings.append({"points": points, "title": title, "why": why, "area": area,
                         "level": "risk" if points >= 20 else "care" if points > 0 else "ok"})

    # ---- who sent it
    name, sender = address(message, "From")
    _, reply = address(message, "Reply-To")
    _, bounce = address(message, "Return-Path")
    host = sender.rpartition("@")[2].lower()
    known = dict(BRANDS)
    if company:
        known[main_domain(company).split(".")[0]] = {main_domain(company)}
    fake = imitates(host, known) if host else None
    if fake:
        add(40, "Look-alike sender", f"{host} is made to look like “{fake}”, but it belongs to someone else.", "Sender")
    claimed = next((b for b in known if re.search(rf"\b{re.escape(b)}\b", name.lower())
                    and main_domain(host) not in known[b]), None)
    if claimed and not fake:
        add(30, "Borrowed name", f"The display name says “{claimed}”, but the address is at {host}.", "Sender")
    if "@" in name and name.rpartition("@")[2].lower().strip(" >\"") != host:
        add(30, "Address hidden in the name", f"The name shows {name}, but the message is from {sender}.", "Sender")
    if reply and main_domain(reply.rpartition("@")[2]) != main_domain(host):
        add(25, "Replies go somewhere else", f"A reply would go to {reply}, not to {sender}.", "Sender")
    if bounce and main_domain(bounce.rpartition("@")[2]) != main_domain(host):
        add(5, "Different return address", f"Bounced mail goes to {bounce}. Newsletters do this too, so it is a weak sign.", "Sender")

    # ---- did it pass the checks
    checks = login_checks(message)
    failed = [k.upper() for k, v in checks.items() if v in ("fail", "softfail", "permerror")]
    missing = [k.upper() for k, v in checks.items() if v in ("missing", "none")]
    if checks["dmarc"] == "fail":
        add(30, "Failed sender check", f"{', '.join(failed)} failed, so the message can’t prove it came from {host}.", "Authentication")
    elif failed:
        add(15, "Partly failed sender check", f"{', '.join(failed)} did not pass.", "Authentication")
    if missing:
        add(8, "Missing sender check", f"There is no {', '.join(missing)} result, so nothing confirms the sender.", "Authentication")
    if not failed and not missing:
        add(0, "Sender checks passed", f"SPF, DKIM and DMARC passed for {host}. That proves the domain, not good intentions.", "Authentication")

    # ---- how it travelled
    hops = route(message)
    if any(h["delay"] is not None and h["delay"] < -300 for h in hops):
        add(12, "Time runs backwards", "One server’s timestamp is earlier than the one before it. A header may be forged.", "Route")
    if any(h["delay"] is not None and h["delay"] > 3600 for h in hops):
        add(5, "Long delay", "The message waited for more than an hour on the way.", "Route")

    # ---- what it says and links to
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
    text = " ".join((plain + " " + " ".join(page.text) + " " + str(message.get("Subject", ""))).split())
    links = list(dict.fromkeys(page.links + [(u.rstrip(".,)>"), "") for u in re.findall(r"https?://[^\s<>\"']+", plain)]))

    shown_links = []
    for url, label in links[:50]:
        try:
            parts = urlsplit(url if "//" in url else "//" + url)
            target = (parts.hostname or "").lower()
        except ValueError:
            target = ""
        if not target:
            continue
        notes = []
        shown = re.search(r"(?:https?://)?((?:[a-z0-9-]+\.)+[a-z]{2,})", label.lower())
        if shown and main_domain(shown[1]) != main_domain(target):
            notes.append(f"shows {shown[1]}")
            add(35, "Link shows one place and opens another", f"The text says {shown[1]}, but it opens {target}.", "Links")
        copy = imitates(target, known)
        if copy:
            notes.append(f"imitates {copy}")
            if not (fake and main_domain(target) == main_domain(host)):
                add(30, "Look-alike link", f"{target} is made to look like “{copy}”.", "Links")
        if re.fullmatch(r"[\d.]+", target):
            notes.append("numeric address")
            add(25, "Link to a bare IP address", f"{target} has no name. Genuine sign-in pages rarely do this.", "Links")
        if "xn--" in target:
            notes.append("special characters")
            add(25, "Look-alike letters in a link", f"{target} uses characters from another alphabet.", "Links")
        if parts.username:
            notes.append("hidden destination")
            add(25, "Hidden destination", f"Everything before the @ is ignored. The link opens {target}.", "Links")
        if sender and unquote(url).lower().find(sender.lower()) < 0 and re.search(r"[?&](email|e|user|id)=[^&]*(@|%40)", url, re.I):
            notes.append("carries your address")
            add(10, "Your address is in the link", "The link tells the sender exactly who clicked it.", "Links")
        shown_links.append({"text": " ".join(label.split())[:90], "url": defang(url)[:160], "notes": notes})

    pressure = [label for label, pattern in PRESSURE.items() if re.search(pattern, text, re.I)]
    if len(pressure) >= 2:
        add(8 * len(pressure), "Pressure tactics", f"The wording combines {', '.join(pressure[:-1])} and {pressure[-1]}.", "Wording")
    elif pressure:
        add(5, "A little pressure", f"The wording mentions {pressure[0]}. That is common in genuine mail too.", "Wording")
    if page.hidden:
        add(15, "Hidden text", f"The message contains text you can’t see: “{page.hidden[0][:80].rstrip('. ')}”. It can confuse spam filters.", "Wording")
    if page.forms:
        add(25, "Form inside the email", "It asks you to type information straight into the message.", "Wording")

    # ---- what came with it
    files = []
    for filename, kind, data in attachments:
        ext = filename.lower().rpartition(".")[2]
        real = next(((label, exts) for start, label, exts in MAGIC if data.lstrip()[:20].lower().startswith(start.lower())), None)
        notes = []
        if re.search(r"\.(pdf|docx?|xlsx?|jpe?g|png|txt)\.\w{2,4}$", filename, re.I):
            notes.append("two file endings")
            add(30, "Disguised file name", f"{filename} has two endings. Only the last one, .{ext}, counts.", "Attachments")
        if real and ext not in real[1]:
            notes.append(f"really {real[0]}")
            add(35, "File is not what it says", f"{filename} is really {real[0]}.", "Attachments")
        if ext in RUNS:
            notes.append("can run code")
            add(35, "File that runs code", f"A .{ext} file can take over a computer when opened.", "Attachments")
        elif ext in MACROS:
            notes.append("can contain macros")
            add(25, "Office file with macros", f"{filename} can run hidden commands.", "Attachments")
        elif ext in ("html", "htm"):
            notes.append("opens a web page")
            add(20, "Web page as an attachment", "Attached web pages are often fake sign-in forms that avoid link scanners.", "Attachments")
        files.append({"name": filename, "size": len(data), "type": real[0] if real else kind,
                      "sha256": hashlib.sha256(data).hexdigest(), "notes": notes})

    # The same problem on five links is one lesson, so repeated findings count once at full weight.
    seen, total = set(), 0
    for f in findings:
        total += f["points"] if f["title"] not in seen else f["points"] // 5
        seen.add(f["title"])
    total = min(100, total)
    findings.sort(key=lambda f: -f["points"])
    verdict = "high" if total >= 50 else "care" if total >= 20 else "low"
    domains = sorted({host, reply.rpartition("@")[2].lower(), *(link_host(u) for u, _ in links[:50])} - {""})
    return {
        "verdict": verdict, "score": total, "subject": str(message.get("Subject", "")), "from_name": name,
        "from": sender, "reply_to": reply, "date": str(message.get("Date", "")), "checks": checks,
        "hops": [{**h, "when": h["when"].astimezone(timezone.utc).isoformat() if h["when"] else None} for h in hops],
        "findings": findings, "links": shown_links, "files": files,
        "indicators": {"domains": [defang(d) for d in domains],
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
