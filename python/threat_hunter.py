"""Threat Hunter: finds attacks in sign-in logs and joins them into incidents.

It uses only the Python standard library. On the website it runs in the browser.
From a terminal:

    python threat_hunter.py signins.jsonl
    python threat_hunter.py /var/log/auth.log
"""
from __future__ import annotations

import json
import math
import random
import re
import sys
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from statistics import median

UTC = timezone.utc
SEVERITY = {"low": 1, "medium": 2, "high": 3, "critical": 4}


@dataclass(frozen=True)
class Event:
    time: datetime
    user: str
    action: str          # sign_in, mfa_push, role_change or mail_rule
    result: str          # success, failure, denied or approved
    ip: str = ""
    city: str = ""
    detail: str = ""


@dataclass
class Settings:
    fail_limit: int = 8          # failed sign-ins for one account
    spray_accounts: int = 12     # different accounts tried from one address
    window_minutes: int = 10     # how close together events must be
    travel_speed: int = 900      # km/h, about the speed of an airliner
    mfa_prompts: int = 4         # rejected prompts before an approval
    trusted_ips: tuple = ()      # for example, the company VPN

    @property
    def window(self) -> timedelta:
        return timedelta(minutes=self.window_minutes)


@dataclass
class Alert:
    rule: str
    technique: str
    severity: str
    message: str
    events: list = field(default_factory=list)

    @property
    def start(self): return self.events[0].time

    @property
    def end(self): return self.events[-1].time

    @property
    def users(self): return {e.user for e in self.events}

    @property
    def ips(self): return {e.ip for e in self.events if e.ip}


# ---------------------------------------------------------------- reading logs

SSH = re.compile(
    r"^(?P<when>\w{3}\s+\d+ \d\d:\d\d:\d\d) \S+ sshd\[\d+\]: "
    r"(?P<verb>Failed|Accepted) \w+ for (?:invalid user )?(?P<user>\S+) from (?P<ip>\S+)")


def parse(text: str, year: int = 2026) -> tuple[list[Event], int]:
    """Read JSON lines or Linux SSH logs. Returns the events and the number of skipped lines."""
    events, skipped = [], 0
    for line in text.splitlines():
        line = line.strip()
        if not line:
            continue
        try:
            events.append(_parse_line(line, year))
        except (ValueError, KeyError, TypeError, AttributeError):
            skipped += 1
    events.sort(key=lambda e: e.time)
    return events, skipped


def _parse_line(line: str, year: int) -> Event:
    if line.startswith("{"):
        row = json.loads(line)
        when = datetime.fromisoformat(row["time"].replace("Z", "+00:00"))
        if when.tzinfo is None:
            when = when.replace(tzinfo=UTC)
        return Event(when, str(row["user"]), str(row["action"]), str(row["result"]),
                     str(row.get("ip", "")), str(row.get("city", "")), str(row.get("detail", "")))
    found = SSH.match(line)
    if not found:
        raise ValueError("unknown format")
    when = datetime.strptime(f"{year} {found['when']}", "%Y %b %d %H:%M:%S").replace(tzinfo=UTC)
    return Event(when, found["user"], "sign_in",
                 "success" if found["verb"] == "Accepted" else "failure", found["ip"])


# ------------------------------------------------------------- detection rules

RULES = []


def rule(func):
    """Register a detection rule. Each rule takes events and settings, and yields alerts."""
    RULES.append(func)
    return func


def bursts(events, window, limit, distinct=None):
    """Yield groups of events that are close together and reach the limit.

    A sliding window moves over the events. Windows that overlap are joined, so one long
    attack becomes one group and not dozens. With `distinct`, it counts different values,
    such as different accounts, in place of events.
    """
    left, current = 0, None
    for right, event in enumerate(events):
        while event.time - events[left].time > window:
            left += 1
        inside = events[left:right + 1]
        size = len({distinct(e) for e in inside}) if distinct else len(inside)
        if size >= limit:
            if current and left <= current[1]:
                current = (current[0], right)
            else:
                if current:
                    yield events[current[0]:current[1] + 1]
                current = (left, right)
    if current:
        yield events[current[0]:current[1] + 1]


def group(events, key):
    groups = defaultdict(list)
    for event in events:
        groups[key(event)].append(event)
    return groups


def sign_ins(events, result):
    return [e for e in events if e.action == "sign_in" and e.result == result]


@rule
def brute_force(events, s):
    wins = group(sign_ins(events, "success"), lambda e: (e.user, e.ip))
    for (user, ip), fails in group(sign_ins(events, "failure"), lambda e: (e.user, e.ip)).items():
        for burst in bursts(fails, s.window, s.fail_limit):
            got_in = [w for w in wins[(user, ip)] if timedelta(0) <= w.time - burst[-1].time <= s.window]
            if got_in:
                yield Alert("Brute force, then a successful sign-in", "T1110.001", "critical",
                            f"{len(burst)} failed attempts on {user} from {ip}, then the password worked.",
                            burst + got_in[:1])
            else:
                yield Alert("Repeated failed sign-ins", "T1110.001", "medium",
                            f"{len(burst)} failed attempts on {user} from {ip}.", burst)


@rule
def password_spray(events, s):
    for ip, fails in group(sign_ins(events, "failure"), lambda e: e.ip).items():
        for burst in bursts(fails, s.window, s.spray_accounts, distinct=lambda e: e.user):
            accounts = len({e.user for e in burst})
            yield Alert("Password spraying", "T1110.003", "high",
                        f"{ip} tried {accounts} different accounts, only once or twice each.", burst)


CITIES = {
    "Toronto": (43.65, -79.38), "Montreal": (45.50, -73.57), "Vancouver": (49.28, -123.12),
    "Calgary": (51.05, -114.07), "Mumbai": (19.08, 72.88), "Singapore": (1.35, 103.82),
    "Lisbon": (38.72, -9.14), "Reykjavik": (64.15, -21.94), "Sydney": (-33.87, 151.21),
}


def distance_km(a: str, b: str) -> float:
    """Great-circle distance between two known cities."""
    (lat1, lon1), (lat2, lon2) = (map(math.radians, CITIES[c]) for c in (a, b))
    h = (math.sin((lat2 - lat1) / 2) ** 2
         + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2)
    return 6371 * 2 * math.asin(math.sqrt(h))


@rule
def impossible_travel(events, s):
    located = [e for e in sign_ins(events, "success") if e.city in CITIES and e.ip not in s.trusted_ips]
    for user, visits in group(located, lambda e: e.user).items():
        for before, after in zip(visits, visits[1:]):
            km = distance_km(before.city, after.city)
            hours = max((after.time - before.time).total_seconds() / 3600, 1 / 60)
            if km > 100 and km / hours > s.travel_speed:
                yield Alert("Impossible travel", "T1078", "high",
                            f"{user} signed in from {before.city}, then from {after.city} "
                            f"{describe(after.time - before.time)} later. That is {km:,.0f} km.",
                            [before, after])


@rule
def mfa_fatigue(events, s):
    for user, pushes in group([e for e in events if e.action == "mfa_push"], lambda e: e.user).items():
        denied = [e for e in pushes if e.result == "denied"]
        for burst in bursts(denied, s.window, s.mfa_prompts):
            gave_in = [e for e in pushes if e.result == "approved"
                       and timedelta(0) <= e.time - burst[-1].time <= s.window]
            yield Alert("MFA fatigue" if gave_in else "Unwanted MFA prompts", "T1621",
                        "critical" if gave_in else "medium",
                        f"{user} rejected {len(burst)} prompts" + (", then approved one." if gave_in else "."),
                        burst + gave_in[:1])


@rule
def changes_after_attack(events, s):
    """An account change matters more when the account was attacked just before it."""
    suspects = {}
    for finder in (brute_force, impossible_travel, mfa_fatigue):
        for alert in finder(events, s):
            if SEVERITY[alert.severity] >= 3:
                suspects.setdefault(alert.events[-1].user, alert.end)
    names = {"role_change": ("Admin role added after a suspicious sign-in", "T1098.003"),
             "mail_rule": ("Mail forwarding set up after a suspicious sign-in", "T1114.003")}
    for e in events:
        since = suspects.get(e.user)
        if e.action in names and since and timedelta(0) <= e.time - since <= timedelta(hours=2):
            yield Alert(names[e.action][0], names[e.action][1], "critical",
                        f"{e.user}: {e.detail or e.action}, {describe(e.time - since)} after the attack.", [e])


def describe(gap: timedelta) -> str:
    minutes = max(1, round(gap.total_seconds() / 60))
    if minutes < 90:
        return f"{minutes} minute{'s' if minutes != 1 else ''}"
    return f"{minutes / 60:.1f} hours"


# ----------------------------------------------------- joining alerts together

RESPONSE = {
    "T1110.001": ["Reset the password and end every active session"],
    "T1110.003": ["Block the source address", "Check every account it tried for a successful sign-in"],
    "T1078": ["Call the account owner to confirm the sign-in"],
    "T1621": ["End every active session and turn on number matching for MFA"],
    "T1098.003": ["Remove the new admin role and review what it was used for"],
    "T1114.003": ["Delete the forwarding rule and check which messages left"],
}


def shared_places(events, people=3):
    """Addresses that several people use successfully, such as an office. They link nothing."""
    users = defaultdict(set)
    for e in sign_ins(events, "success"):
        users[e.ip].add(e.user)
    return {ip for ip, names in users.items() if len(names) >= people}


def correlate(alerts, ignore=frozenset()):
    """Join alerts that share an account or an unusual address into one incident (union-find)."""
    parent = list(range(len(alerts)))

    def root(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    seen = {}
    for i, alert in enumerate(alerts):
        # A spray touches many accounts, so only its address can link it to other alerts.
        users = set() if alert.technique == "T1110.003" else alert.users
        for key in [("user", u) for u in users] + [("ip", ip) for ip in alert.ips - set(ignore)]:
            if key in seen:
                parent[root(i)] = root(seen[key])
            seen[key] = i
    groups = defaultdict(list)
    for i, alert in enumerate(alerts):
        groups[root(i)].append(alert)

    incidents = []
    for members in groups.values():
        members.sort(key=lambda a: a.start)
        worst = max(members, key=lambda a: SEVERITY[a.severity])
        steps = list(dict.fromkeys(step for a in members for step in RESPONSE.get(a.technique, [])))
        incidents.append({
            "title": worst.rule, "severity": worst.severity,
            "score": min(100, 22 * SEVERITY[worst.severity] + 6 * (len(members) - 1)),
            "alerts": members, "steps": steps or ["Review the evidence with the rule's author"]})
    return sorted(incidents, key=lambda i: (-i["score"], i["alerts"][0].start))


def unusual_hours(events):
    """Find hours with far more failures than normal, using the median so attacks don't hide themselves."""
    if not events:
        return []
    first = events[0].time.replace(minute=0, second=0, microsecond=0)
    hours = int((events[-1].time - first).total_seconds() // 3600) + 1
    if hours > 24 * 60:
        return []
    counts = Counter(int((e.time - first).total_seconds() // 3600) for e in sign_ins(events, "failure"))
    series = [counts[h] for h in range(hours)]
    middle = median(series)
    spread = median(abs(n - middle) for n in series) or 1
    return [(first + timedelta(hours=h)).isoformat() for h, n in enumerate(series)
            if 0.6745 * (n - middle) / spread > 6]


# ------------------------------------------------------ practice logs with answers

PEOPLE = [f"{a}.{b}" for a, b in zip(
    "amara ben chloe dev elena farid grace hugo imani jonas kavya leo mina noah olive priya "
    "quinn rosa sam tara umar vera wes xena yusuf zoe".split(),
    "okoye hart dubois mehta rossi aziz lin marsh diallo berg nair costa sato reid park shah "
    "doyle vega cole singh khan novak grant lam demir ward".split())]
OFFICE, VPN = "192.0.2.10", "192.0.2.77"


def make_shift(seed: int = 7):
    """Create one day of sign-in logs with hidden attacks. Returns the log text and the answers."""
    rng = random.Random(seed)
    day = datetime(2026, 3, 2, tzinfo=UTC) + timedelta(days=seed % 200)
    rows, answers = [], []
    home = {p: f"198.51.100.{i + 10}" for i, p in enumerate(PEOPLE)}

    def add(when, user, action, result, ip="", city="Toronto", detail=""):
        rows.append(dict(time=when.isoformat().replace("+00:00", "Z"), user=user, action=action,
                         result=result, ip=ip, city=city, detail=detail))

    def at(hour, minute=0):
        return day + timedelta(hours=hour, minutes=minute, seconds=rng.randrange(60))

    # An ordinary day: people arrive, mistype passwords and reconnect through the VPN.
    for person in PEOPLE:
        start = at(8, rng.randrange(75))
        for i in range(rng.choice([0, 0, 0, 1, 1, 2, 3])):
            add(start - timedelta(seconds=25 * (i + 1)), person, "sign_in", "failure", OFFICE)
        add(start, person, "sign_in", "success", OFFICE)
        add(start + timedelta(seconds=9), person, "mfa_push", "approved", OFFICE)
        for _ in range(rng.randrange(2, 6)):
            add(at(rng.randrange(10, 17), rng.randrange(60)), person, "sign_in", "success", OFFICE)
        if rng.random() < 0.45:
            add(at(rng.randrange(18, 22), rng.randrange(60)), person, "sign_in", "success", home[person])
    victims = rng.sample(PEOPLE, 7)

    # Two harmless habits that look odd: a VPN with an exit in another city, and an old saved password.
    for person in victims[4:6]:
        when = at(13, rng.randrange(40))
        add(when, person, "sign_in", "success", OFFICE)
        add(when + timedelta(minutes=rng.randrange(6, 15)), person, "sign_in", "success", VPN, "Vancouver")
    when = at(11)
    for i in range(16):
        add(when + timedelta(minutes=2.4 * i), victims[6], "sign_in", "failure", home[victims[6]],
            detail="phone with an old password")

    def hide(name, users, ip, start, end):
        answers.append(dict(name=name, users=users, ip=ip, start=start.isoformat(), end=end.isoformat()))

    # Attack 1: many guesses against one account, then a hidden mail rule.
    user, ip, when = victims[0], f"203.0.113.{rng.randrange(10, 90)}", at(rng.randrange(2, 5), 12)
    count = rng.randrange(12, 22)
    for i in range(count):
        add(when + timedelta(seconds=31 * i), user, "sign_in", "failure", ip, "Lisbon")
    done = when + timedelta(seconds=31 * count)
    add(done, user, "sign_in", "success", ip, "Lisbon")
    add(done + timedelta(minutes=6), user, "mail_rule", "success", ip, "Lisbon", "forwards invoices outside the company")
    hide("Password guessing", [user], ip, when, done + timedelta(minutes=6))

    # Attack 2: one careful guess against many accounts.
    ip, when = f"203.0.113.{rng.randrange(100, 160)}", at(rng.randrange(14, 16), 5)
    targets = rng.sample(PEOPLE, 18)
    for i, person in enumerate(targets):
        add(when + timedelta(seconds=68 * i), person, "sign_in", "failure", ip, "Reykjavik")
    hide("Password spraying", targets, ip, when, when + timedelta(seconds=68 * 17))

    # Attack 3: a stolen session used on the other side of the world.
    user, city = victims[1], rng.choice(["Singapore", "Sydney", "Mumbai"])
    ip, when = f"203.0.113.{rng.randrange(170, 200)}", at(17, 20)
    add(when - timedelta(minutes=40), user, "sign_in", "success", OFFICE)
    add(when, user, "sign_in", "success", ip, city)
    hide("Stolen session", [user], ip, when - timedelta(minutes=40), when)

    # Attack 4: MFA prompts in the middle of the night until someone taps Approve.
    user, ip, when = victims[2], f"203.0.113.{rng.randrange(210, 250)}", at(rng.randrange(0, 2), 30)
    prompts = rng.randrange(6, 10)
    for i in range(prompts):
        add(when + timedelta(seconds=44 * i), user, "mfa_push", "denied", ip, "Lisbon")
    done = when + timedelta(seconds=44 * prompts)
    add(done, user, "mfa_push", "approved", ip, "Lisbon")
    add(done + timedelta(minutes=11), user, "role_change", "success", ip, "Lisbon", "gave itself the global admin role")
    hide("MFA fatigue", [user], ip, when, done + timedelta(minutes=11))

    rows.sort(key=lambda r: r["time"])
    return "\n".join(json.dumps({k: v for k, v in r.items() if v}) for r in rows), answers


def score(alerts, answers):
    """Compare the alerts with the hidden attacks."""
    def matches(alert, answer):
        return (answer["ip"] in alert.ips and alert.start <= datetime.fromisoformat(answer["end"])
                and alert.end >= datetime.fromisoformat(answer["start"]))
    caught = [a["name"] for a in answers if any(matches(alert, a) for alert in alerts)]
    noise = [alert for alert in alerts if not any(matches(alert, a) for a in answers)]
    return {"caught": caught, "missed": [a["name"] for a in answers if a["name"] not in caught],
            "false_alarms": len(noise)}


# ------------------------------------------------------------------ public API

def load_custom_rule(source: str):
    """Turn a visitor's code into a rule. It must define my_rule(events) and yield (events, message)."""
    space = {"Event": Event, "timedelta": timedelta, "bursts": bursts, "group": group,
             "sign_ins": sign_ins, "distance_km": distance_km}
    exec(compile(source, "my_rule.py", "exec"), space)
    if not callable(space.get("my_rule")):
        raise ValueError("Define a function called my_rule(events).")

    def custom(events, _settings):
        for found, message in space["my_rule"](events):
            found = [found] if isinstance(found, Event) else list(found)
            if found:
                yield Alert("Your rule", "Custom", "medium", str(message), found)
    return custom


def hunt(text, settings=None, answers=None, custom=None):
    """Run every rule and return plain data that a web page or a terminal can show."""
    if isinstance(settings, dict):
        settings = Settings(**{**settings, "trusted_ips": tuple(settings.get("trusted_ips", ()))})
    settings = settings or Settings()
    events, skipped = parse(text)
    rules = RULES + ([load_custom_rule(custom)] if custom else [])
    alerts = sorted((a for r in rules for a in r(events, settings)), key=lambda a: a.start)

    def show_event(e):
        return {"time": e.time.isoformat(), "user": e.user, "action": e.action, "result": e.result,
                "ip": e.ip, "city": e.city, "detail": e.detail}

    def show_alert(a):
        return {"rule": a.rule, "technique": a.technique, "severity": a.severity, "message": a.message,
                "start": a.start.isoformat(), "end": a.end.isoformat(), "count": len(a.events),
                "events": [show_event(e) for e in (a.events if len(a.events) <= 8 else a.events[:4] + a.events[-4:])]}

    incidents = [{**i, "alerts": [show_alert(a) for a in i["alerts"]]} for i in correlate(alerts, shared_places(events))]
    chart = Counter((e.time.replace(minute=e.time.minute // 30 * 30, second=0, microsecond=0).isoformat(),
                     "bad" if e.result in ("failure", "denied") else "good") for e in events)
    return {"events": len(events), "skipped": skipped, "accounts": len({e.user for e in events}),
            "addresses": len({e.ip for e in events if e.ip}), "alerts": len(alerts), "incidents": incidents,
            "chart": [{"time": t, "kind": k, "count": n} for (t, k), n in sorted(chart.items())],
            "unusual_hours": unusual_hours(events),
            "score": score(alerts, answers) if answers else None}


def main(paths):
    if not paths:
        sys.exit(__doc__)
    for path in paths:
        with open(path, encoding="utf-8", errors="replace") as handle:
            result = hunt(handle.read())
        print(f"{path}: {result['events']:,} events, {result['alerts']} alerts, {len(result['incidents'])} incidents")
        for incident in result["incidents"]:
            print(f"\n[{incident['severity'].upper()}] {incident['title']} (score {incident['score']})")
            for alert in incident["alerts"]:
                print(f"  {alert['start'][:19]}  {alert['technique']:<10} {alert['message']}")
            for step in incident["steps"]:
                print(f"  Next: {step}")


if __name__ == "__main__":
    main(sys.argv[1:])
