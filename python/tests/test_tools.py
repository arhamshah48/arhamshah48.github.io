"""Run from the python folder: python -m unittest discover tests"""
import sys
import unittest
from datetime import timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import email_forensics as mail
import scan_consolidator as scan
import threat_hunter as hunter

TUNED = {"spray_accounts": 7, "trusted_ips": [hunter.VPN]}


class ThreatHunter(unittest.TestCase):
    def test_default_rules_miss_one_attack_and_raise_false_alarms(self):
        log, answers = hunter.make_shift(7)
        score = hunter.hunt(log, answers=answers)["score"]
        self.assertEqual(score["missed"], ["Password spraying"])
        self.assertGreater(score["false_alarms"], 0)

    def test_tuned_rules_catch_every_attack_on_every_day(self):
        for seed in range(1, 200):
            log, answers = hunter.make_shift(seed)
            self.assertEqual(hunter.hunt(log, TUNED, answers)["score"]["missed"], [], seed)

    def test_the_first_day_can_be_solved(self):
        log, answers = hunter.make_shift(7)
        self.assertEqual(hunter.hunt(log, TUNED, answers)["score"]["false_alarms"], 0)

    def test_reads_linux_logs(self):
        lines = [f"Mar  2 03:0{i // 6}:{i % 6}0 web sshd[91]: Failed password for root from 203.0.113.5 port 22 ssh2" for i in range(12)]
        lines += ["Mar  2 03:02:30 web sshd[91]: Accepted password for root from 203.0.113.5 port 22 ssh2", "not a log line"]
        result = hunter.hunt("\n".join(lines))
        self.assertEqual((result["events"], result["skipped"]), (13, 1))
        self.assertEqual(result["incidents"][0]["severity"], "critical")

    def test_bursts_join_overlapping_windows(self):
        log, _ = hunter.make_shift(7)
        event = hunter.parse(log)[0][0]
        run = [hunter.Event(event.time + timedelta(minutes=i), "a", "sign_in", "failure") for i in range(30)]
        self.assertEqual([len(b) for b in hunter.bursts(run, timedelta(minutes=10), 5)], [30])

    def test_distance(self):
        self.assertAlmostEqual(hunter.distance_km("Toronto", "Vancouver"), 3360, delta=15)

    def test_empty_log(self):
        self.assertEqual(hunter.hunt("")["incidents"], [])

    def test_custom_rule(self):
        log, _ = hunter.make_shift(7)
        code = "def my_rule(events):\n    yield events[0], 'first event'"
        found = [a for i in hunter.hunt(log, custom=code)["incidents"] for a in i["alerts"] if a["technique"] == "Custom"]
        self.assertEqual(found[0]["message"], "first event")
        with self.assertRaises(ValueError):
            hunter.hunt(log, custom="x = 1")


def message(sender="Ann <ann@example.org>", auth="spf=pass; dkim=pass; dmarc=pass", extra="", body="Hello"):
    return f"From: {sender}\nTo: me@example.com\nSubject: Hi\nAuthentication-Results: mx.example.com; {auth}\n{extra}\n{body}\n"


def titles(raw, **options):
    return {f["title"] for f in mail.analyse(raw, **options)["findings"]}


class EmailForensics(unittest.TestCase):
    def test_ordinary_email_is_low_risk(self):
        result = mail.analyse(message())
        self.assertEqual((result["verdict"], result["score"]), ("low", 0))

    def test_look_alike_domains(self):
        for domain in ("micros0ft-login.example", "paypa1.example", "arnazon.example", "gogle-mail.example", "goggle.example", "linkedln.example"):
            self.assertTrue(mail.imitates(domain, mail.BRANDS), domain)
        for domain in ("microsoft.com", "login.microsoft.com", "amazon.ca", "riverside-library.example", "snapple.example", "pineapple.example"):
            self.assertIsNone(mail.imitates(domain, mail.BRANDS), domain)

    def test_company_imitation(self):
        raw = message("Boss <boss@maplebridge-office.example>")
        self.assertIn("Look-alike sender", titles(raw, company="maplebridge.example"))
        self.assertNotIn("Look-alike sender", titles(message("Boss <boss@maplebridge.example>"), company="maplebridge.example"))

    def test_reply_to_and_failed_checks(self):
        found = titles(message(auth="spf=fail; dkim=none; dmarc=fail", extra="Reply-To: x@other.example"))
        self.assertLessEqual({"Replies go somewhere else", "Failed sender check"}, found)

    def test_misleading_link_and_hidden_text(self):
        body = '<p style="display:none">secret</p><a href="http://203.0.113.9/x">www.example.org</a>'
        found = titles(message(extra="Content-Type: text/html", body=body).replace("\n\n", "\n\n", 1))
        self.assertLessEqual({"Link shows one place and opens another", "Link to a bare IP address", "Hidden text"}, found)

    def test_disguised_attachment(self):
        raw = ('From: a@example.org\nMIME-Version: 1.0\nContent-Type: multipart/mixed; boundary="b"\n\n--b\n'
               'Content-Type: application/pdf\nContent-Disposition: attachment; filename="bill.pdf"\n'
               'Content-Transfer-Encoding: base64\n\nTVqQAAMAAAAEAAAA\n--b--\n')
        self.assertIn("File is not what it says", titles(raw))

    def test_unusual_input(self):
        with self.assertRaises(ValueError):
            mail.analyse("hello")
        for raw in ("From:\nReceived: nonsense", "From: a@b\nContent-Type: text/html; charset=nope\n\n<a href='http://[bad'>x</a>",
                    "From: =?utf-8?q?=ff=fe?= <x@y.example>\n\n\u2603", "Received: from a by b; yesterday\nFrom: a@b.example\n\n"):
            mail.analyse(raw)

    def test_defang(self):
        self.assertEqual(mail.defang("https://a.example/x"), "hxxps://a[.]example/x")


class ScanConsolidator(unittest.TestCase):
    def test_practice_run(self):
        result = scan.practice_run()
        self.assertEqual(result["totals"], {"filtered": 22, "not theirs": 3})
        self.assertTrue(result["repeatable"])

    def test_a_real_service_is_reported(self):
        xml = ('<nmaprun><host><address addr="192.0.2.1" addrtype="ipv4"/><ports><port portid="22"><state state="open"/>'
               '<service name="ssh"/></port></ports></host></nmaprun>')
        hosts = scan.read_scan(xml)
        result = scan.consolidate(hosts, hosts, {"192.0.2.1": "Us"}, "Us", {("192.0.2.1", 22): True})
        self.assertEqual(result["rows"][0]["verdict"], "exposed")

    def test_entities_are_refused(self):
        with self.assertRaises(ValueError):
            scan.read_scan('<!DOCTYPE x [<!ENTITY a "b">]><nmaprun/>')


if __name__ == "__main__":
    unittest.main()
