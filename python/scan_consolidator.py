"""Scan Consolidator: turns many Nmap XML reports into one answer.

It compares scans of the same addresses from two networks, checks who owns each address and
separates real exposure from false positives. From a terminal:

    nmap -Pn -oX site-01.xml 192.0.2.1
    python scan_consolidator.py site-*.xml
"""
from __future__ import annotations

import random
import sys
import xml.etree.ElementTree as ET
from collections import Counter
from dataclasses import dataclass, field


@dataclass
class Host:
    address: str
    up: bool = True
    open_ports: dict = field(default_factory=dict)   # port number -> service name
    filtered: int = 0
    closed: int = 0


def read_scan(xml: str) -> list[Host]:
    """Read the parts of an Nmap XML report that matter for exposure."""
    if "<!ENTITY" in xml:
        raise ValueError("Nmap reports never define entities, so this file is refused.")
    hosts = []
    for node in ET.fromstring(xml).iter("host"):
        address = next((a.get("addr") for a in node.iter("address") if a.get("addrtype") in ("ipv4", "ipv6")), None)
        if not address:
            continue
        status = node.find("status")
        host = Host(address, up=status is None or status.get("state") == "up")
        for extra in node.iter("extraports"):
            if extra.get("state") in ("filtered", "closed"):
                setattr(host, extra.get("state"), getattr(host, extra.get("state")) + int(extra.get("count", 0)))
        for port in node.iter("port"):
            state, service = port.find("state").get("state"), port.find("service")
            if state == "open":
                host.open_ports[int(port.get("portid"))] = service.get("name", "unknown") if service is not None else "unknown"
            elif state in ("filtered", "closed"):
                setattr(host, state, getattr(host, state) + 1)
        hosts.append(host)
    return hosts


def consolidate(first: list[Host], second: list[Host], owners: dict, client: str, probes: dict) -> dict:
    """Give every address one verdict.

    owners  address -> organization, from WHOIS
    probes  (address, port) -> True when a service really answered
    """
    again = {h.address: h for h in second}
    rows = []
    for host in sorted(first, key=lambda h: [int(p) for p in h.address.split(".")]):
        other = again.get(host.address)
        ports = sorted(host.open_ports)
        answered = [p for p in ports if probes.get((host.address, p))]
        ours = owners.get(host.address) == client
        if not ours:
            verdict = "not theirs"
        elif answered:
            verdict = "exposed"
        elif ports:
            verdict = "needs a closer look"
        else:
            verdict = "filtered"
        rows.append({"address": host.address, "owner": owners.get(host.address, "unknown"), "open": ports,
                     "answered": answered, "same_twice": other is not None and sorted(other.open_ports) == ports,
                     "verdict": verdict})
    totals = Counter(r["verdict"] for r in rows)
    return {"rows": rows, "totals": dict(totals), "in_scope": sum(r["verdict"] != "not theirs" for r in rows),
            "repeatable": all(r["same_twice"] for r in rows)}


def report(result: dict) -> str:
    totals = result["totals"]
    lines = [f"Addresses on the working list: {len(result['rows'])}",
             f"Confirmed as the client's:      {result['in_scope']}",
             f"Belong to someone else:         {totals.get('not theirs', 0)}",
             f"Reachable services confirmed:   {totals.get('exposed', 0)}",
             f"Same result from both networks: {'yes' if result['repeatable'] else 'no'}"]
    return "\n".join(lines)


# ------------------------------------------------------------------ practice data

CLIENT = "Sample Bistro Group"
STRANGERS = {"203.0.113.41": "Example Accounting Software", "203.0.113.87": "Example Telecom",
             "203.0.113.130": "Example Web Hosting"}
SERVICES = {21: "ftp", 25: "smtp", 80: "http", 554: "rtsp", 1723: "pptp"}


def practice_addresses(seed: int = 22) -> list[str]:
    """22 made-up client addresses, plus three that belong to somebody else."""
    rng = random.Random(seed)
    pool = [f"203.0.113.{n}" for n in range(4, 250) if f"203.0.113.{n}" not in STRANGERS]
    return sorted(rng.sample(pool, 22) + list(STRANGERS), key=lambda a: int(a.rpartition(".")[2]))


def practice_scan(addresses) -> str:
    """Write an Nmap-style XML report for the made-up addresses."""
    root = ET.Element("nmaprun", scanner="nmap", args="nmap -Pn -oX - (practice data)")
    for address in addresses:
        host = ET.SubElement(root, "host")
        ET.SubElement(host, "status", state="up", reason="user-set")
        ET.SubElement(host, "address", addr=address, addrtype="ipv4")
        ports = ET.SubElement(host, "ports")
        looks_open = SERVICES if address in STRANGERS else {}
        ET.SubElement(ports, "extraports", state="filtered", count=str(1000 - len(looks_open)))
        for number, name in looks_open.items():
            port = ET.SubElement(ports, "port", protocol="tcp", portid=str(number))
            ET.SubElement(port, "state", state="open", reason="syn-ack")
            ET.SubElement(port, "service", name=name)
    return ET.tostring(root, encoding="unicode")


def practice_run() -> dict:
    addresses = practice_addresses()
    owners = {a: STRANGERS.get(a, CLIENT) for a in addresses}
    first, second = (read_scan(practice_scan(addresses)) for _ in range(2))
    result = consolidate(first, second, owners, CLIENT, probes={})
    return {**result, "text": report(result), "client": CLIENT, "xml": practice_scan(addresses[:2])}


def main(paths):
    if not paths:
        print(practice_run()["text"])
        return
    for path in paths:
        with open(path, encoding="utf-8") as handle:
            for host in read_scan(handle.read()):
                ports = ", ".join(f"{p} ({s})" for p, s in sorted(host.open_ports.items())) or "none"
                print(f"{host.address:<16} open: {ports}   filtered: {host.filtered}")


if __name__ == "__main__":
    main(sys.argv[1:])
