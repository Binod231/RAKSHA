#!/usr/bin/env python3
"""
Reads Table 3.2 of the Ministry of Labour's Nepal Labour Migration Report ("New Labour Approvals by province and top 10
destinations") and prints the 2023/24 (2080/81 BS) column as JSON: for each province, its top 10 destination countries
plus "Others", counting first-time (new) labour approvals.

  pdftotext -layout report.pdf report.txt
  python3 scripts/migration/parse-annual-provinces.py report.txt > provinces.json

The ministry publishes this once a year, so it is run by hand when a new report comes out. The table is refused unless
every province's rows add up to its own Total line and the Grand Total is right.
DoFE and the ministry do not publish destinations by district; this province table is the finest real breakdown.
"""
import json, re, sys

PROVINCES = {"Koshi": "koshi", "Madhesh": "madhesh", "Bagmati": "bagmati", "Gandaki": "gandaki", "Lumbini": "lumbini",
             "Karnali": "karnali", "Sudurpaschim": "sudurpashchim"}
# The report estimates Nawalparasi East/West and Rukum East/West from the census (its Box 3.1), so the provinces that
# contain them (Gandaki, Lumbini, Karnali) carry rounding: in the 2024 report Gandaki's rows add up to one more than
# its Total line. Those provinces may differ by at most 2; every other province must add up exactly.
ESTIMATED = {"gandaki", "lumbini", "karnali"}
num = lambda s: int(s.replace(",", ""))


def parse(text):
    start = text.index("Table 3.2: New Labour Approvals")
    end = text.index("Grand Total", start)
    grand = re.search(r"Grand Total\s+([\d,]+)\s+([\d,]+)", text[end:]).groups()
    out, prov = {}, None
    row = re.compile(r"^\s*(" + "|".join(PROVINCES) + r")?\s+([A-Za-z][A-Za-z ]*?)\s+([\d,]+)\s+([A-Za-z][A-Za-z ]*?)\s+([\d,]+)\s*$")
    for line in text[start:end].split("\n"):
        m = row.match(line)
        if not m:
            continue
        if m.group(1):
            prov = PROVINCES[m.group(1)]
            out[prov] = {"rows": [], "total": None}
        if not prov:
            continue
        name, value = m.group(4).strip(), num(m.group(5))  # the 2023/24 column
        if name == "Total":
            out[prov]["total"] = value
            prov = None
        else:
            out[prov]["rows"].append({"name": name, "new_total": value})
    if set(out) != set(PROVINCES.values()):
        raise SystemExit(f"expected 7 provinces, read {sorted(out)}")
    for p, v in out.items():
        got = sum(r["new_total"] for r in v["rows"])
        slack = 2 if p in ESTIMATED else 0
        if v["total"] is None or abs(got - v["total"]) > slack or len(v["rows"]) != 11:
            raise SystemExit(f"{p}: {len(v['rows'])} rows adding up to {got}, the table says {v['total']}")
    if sum(v["total"] for v in out.values()) != num(grand[1]):
        raise SystemExit("provinces do not add up to the Grand Total")
    return out


if __name__ == "__main__":
    data = parse(open(sys.argv[1], encoding="utf-8").read())
    print(json.dumps(data, indent=1))
