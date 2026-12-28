#!/usr/bin/env python3
"""
Finds new monthly progress reports on DoFE's site, reads the district-wise labour approval table from each, checks it,
and sends it to Raksha. Run by .github/workflows/sync-migration.yml once a day; DoFE publishes about once a month.

  python3 scripts/migration/fetch-dofe.py                 # check and send (needs APP and SYNC_SECRET)
  python3 scripts/migration/fetch-dofe.py --parse x.pdf   # print what one report would send, send nothing

A report is sent only when the district table has all 77 districts and its rows add up to the report's own Total row.
The country table (destinations) is read the same way and must add up to the same total; the app merges DoFE's
duplicate spellings (for example "Cambodia" and "Combodia") into one country.
Older reports are scanned images with no text; they are skipped, never guessed.
Needs pdftotext (poppler-utils). Uses only the Python standard library.
"""
import html, json, os, re, subprocess, sys, tempfile, time, urllib.request

LIST_URL = "https://dofe.gov.np/category/report-list"
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MONTHS = {"baishakh": 1, "baisakh": 1, "jestha": 2, "jeth": 2, "asar": 3, "ashadh": 3, "shrawan": 4, "saun": 4,
          "bhadra": 5, "asoj": 6, "ashwin": 6, "kartik": 7, "mangsir": 8, "poush": 9, "push": 9, "magh": 10,
          "falgun": 11, "phagun": 11, "chaitra": 12, "chait": 12}
NE_MONTHS = ["बैशाख", "जेठ", "असार", "साउन", "भदौ", "असोज", "कात्तिक", "मंसिर", "पुस", "माघ", "फागुन", "चैत"]
EN_MONTHS = ["Baishakh", "Jestha", "Asar", "Shrawan", "Bhadra", "Asoj", "Kartik", "Mangsir", "Poush", "Magh", "Falgun", "Chaitra"]
NE_DIGITS = str.maketrans("0123456789", "०१२३४५६७८९")


def aliases():
    """The same spelling table the app uses (lib/districts.ts), so both sides agree on district ids."""
    src = open(os.path.join(ROOT, "lib", "districts.ts"), encoding="utf-8").read()
    block = src[src.index("const ALIASES"):]
    return dict(re.findall(r'^\s+([a-z]+): "([a-z-]+)",$', block, re.M))


def get(url, timeout=60, attempts=1):
    req = urllib.request.Request(url, headers={"User-Agent": "Raksha data sync (github.com/Binod231/RAKSHA)"})
    for attempt in range(1, attempts + 1):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except Exception:
            if attempt == attempts:
                raise
            time.sleep(attempt * 5)


def parse_report(pdf_path, source_url=""):
    """Returns the period and the 77 district rows, or None when the report has no district table."""
    text = subprocess.run(["pdftotext", "-layout", pdf_path, "-"], capture_output=True, text=True, check=True).stdout
    head = re.search(r"Districtwise Labour Approval for\s+([A-Za-z]+)\s+(\d{4})", text)
    if not head:
        return None
    month = MONTHS.get(head.group(1).lower())
    year = int(head.group(2))
    if not month:
        raise ValueError(f"unknown month name {head.group(1)!r}")
    dates = re.search(r"District Wise from\s+(?:from\s+)?(\d{4}-\d{2}-\d{2})\s+to\s+(\d{4}-\d{2}-\d{2})", text)
    body = text[head.end():]
    stop = re.search(r"^\s*Total\s+((?:\d+\s+){20}\d+)\s*$", body, re.M)
    if not stop:
        raise ValueError("district table has no Total row")
    names = aliases()
    rows = {}
    for m in re.finditer(r"^\s*\d+\s+([A-Za-z][A-Za-z .]*?)\s+((?:\d+\s+){20}\d+)\s*$", body[: stop.start()], re.M):
        n = [int(x) for x in m.group(2).split()]
        did = names.get(re.sub(r"[^a-z]", "", m.group(1).lower()))
        if not did:
            raise ValueError(f"unknown district {m.group(1)!r}")
        # columns, each Male Female Total: recruiting, individual-new, G-to-G, re-entry, legalisation, with re-entry, without
        # The last group is not used: in some reports it does not add up, so "new" is computed as all minus re-entry.
        all_m, all_f, all_t = n[15], n[16], n[17]
        rows[did] = {"district": did, "all_male": all_m, "all_female": all_f, "all_total": all_t,
                     "new_male": all_m - n[9], "new_female": all_f - n[10], "new_total": all_t - n[11]}
    t = [int(x) for x in stop.group(1).split()]
    if len(rows) != 77:
        raise ValueError(f"expected 77 districts, read {len(rows)}")
    want_all, want_new = t[17], t[17] - t[11]
    got_all = sum(r["all_total"] for r in rows.values())
    got_new = sum(r["new_total"] for r in rows.values())
    if got_all != want_all or got_new != want_new:
        raise ValueError(f"rows do not add up to the Total row: all {got_all} vs {want_all}, new {got_new} vs {want_new}")
    for r in rows.values():
        if min(v for k, v in r.items() if k != "district") < 0:
            raise ValueError(f"negative count for {r['district']}")
    return {
        "period": {
            "key": f"bs-{year}-{month:02d}",
            "kind": "month",
            "label_ne": f"{NE_MONTHS[month - 1]} {str(year).translate(NE_DIGITS)}",
            "label_en": f"{EN_MONTHS[month - 1]} {year}",
            "start_date": dates.group(1) if dates else None,
            "end_date": dates.group(2) if dates else None,
            "source_url": source_url,
            "source_title": f"DoFE monthly progress report, district-wise labour approvals, {EN_MONTHS[month - 1]} {year}",
            "total_all": want_all,
            "total_new": want_new,
        },
        "districts": sorted(rows.values(), key=lambda r: r["district"]),
        "countries": parse_countries(text, want_all, want_new),
    }



def parse_countries(text, want_all, want_new):
    """Rows of the country-wise table. Long names wrap: the name is on one line and its numbers on the next."""
    head = re.search(r"Countrywise Labour Approval for\s+[A-Za-z]+\s+\d{4}", text)
    if not head:
        return None
    body = text[head.end():]
    stop = re.search(r"^\s*Total\s+((?:\d+\s+){20}\d+)\s*$", body, re.M)
    if not stop:
        raise ValueError("country table has no Total row")
    # DoFE's PDF text puts long names on two lines and sometimes glues the first number to the name
    # ("United Kingdom0", "BOSNIA AND 0HERZEGOVINA"). So each row is read as a block from its serial number to the
    # next one: the name is its words, the counts are its 21 numbers in order. The totals check below catches errors.
    page_header = re.compile(r"Male|Recruiting|Government of Nepal|Ministry of|Department of|^\s*Kathmandu\s*$|Report on|Countrywise")
    blocks = []
    for line in body[: stop.start()].split("\n"):
        if not line.strip() or page_header.search(line):
            continue
        sn = re.match(r"^\s*(\d+)\s*[A-Za-z(]", line)
        if sn and int(sn.group(1)) == len(blocks) + 1:  # a new row starts only at the next serial number
            blocks.append(line)
        elif blocks:
            blocks[-1] += " " + line
    rows = []
    for block in blocks:
        spaced = re.sub(r"(?<=[A-Za-z),])(?=\d)|(?<=\d)(?=[A-Za-z(])", " ", block)
        tokens = spaced.split()[1:]
        nums = [int(x) for x in tokens if x.isdigit()]
        name = " ".join(x for x in tokens if not x.isdigit())
        if len(nums) != 21:
            raise ValueError(f"country row {name!r} has {len(nums)} numbers, expected 21")
        n = nums
        rows.append({"name": name, "all_male": n[15], "all_female": n[16], "all_total": n[17],
                     "new_male": n[15] - n[9], "new_female": n[16] - n[10], "new_total": n[17] - n[11]})
    t = [int(x) for x in stop.group(1).split()]
    got_all = sum(r["all_total"] for r in rows)
    got_new = sum(r["new_total"] for r in rows)
    if t[17] != want_all or got_all != want_all or got_new != want_new:
        raise ValueError(f"country rows add up to {got_all}/{got_new}; the district table says {want_all}/{want_new}")
    return rows


# Only progress reports carry the district and country tables; the list also has tenders, renewals and vacancy notices.
PROGRESS = re.compile(r"progress|pragati|प्रगति|मसान्त", re.I)


def report_pdfs():
    """PDF links in the progress-report posts on DoFE's report list, newest first."""
    try:
        page = get(LIST_URL, timeout=60, attempts=3).decode("utf-8", "replace")
    except Exception as e:
        print(f"::warning::could not reach {LIST_URL} (will retry tomorrow): {e}")
        return []
    seen, out = set(), []
    for href, title in re.findall(r'href="(/content/\d+/[^"]+)"[^>]*>(.*?)</a>', page, re.S):
        if href in seen or not PROGRESS.search(href + " " + html.unescape(re.sub(r"<[^>]+>", " ", title))):
            continue
        seen.add(href)
        try:
            post = get("https://dofe.gov.np" + href).decode("utf-8", "replace")
        except Exception as e:  # one broken post must not stop the rest
            print(f"skip {href}: {e}")
            continue
        for pdf in re.findall(r'https://giwmscdnone\.gov\.np/media/pdf_upload/[^"\']+?\.pdf', post):
            out.append(html.unescape(pdf))
    return out


def main():
    if len(sys.argv) == 3 and sys.argv[1] == "--parse":
        print(json.dumps(parse_report(sys.argv[2]), ensure_ascii=False, indent=1))
        return
    app, secret = os.environ["APP"].rstrip("/"), os.environ["SYNC_SECRET"]
    known = set(json.loads(get(f"{app}/api/migration?sources=1"))["sources"])
    sent = failed = 0
    for url in report_pdfs():
        if url in known:
            continue
        with tempfile.NamedTemporaryFile(suffix=".pdf") as f:
            try:
                body = get(url, timeout=120, attempts=2)
            except Exception as e:
                print(f"::warning::could not download {url} (will retry tomorrow): {e}")
                continue
            f.write(body); f.flush()
            try:
                data = parse_report(f.name, url)
            except Exception as e:  # a real report that cannot be read must be looked at
                print(f"::error::could not read the tables in {url}: {e}")
                failed += 1
                continue
        if not data:
            print(f"no district table in {url}")
            continue
        req = urllib.request.Request(f"{app}/api/sync?part=migration", data=json.dumps(data).encode(), method="POST",
                                     headers={"content-type": "application/json", "x-sync-secret": secret})
        with urllib.request.urlopen(req, timeout=90) as r:
            answer = r.read().decode()
        if '"ok":true' not in answer.replace(" ", ""):
            print(f"::error::Raksha refused {data['period']['key']}: {answer[:300]}")
            failed += 1
            continue
        print(f"sent {data['period']['key']} ({data['period']['total_all']} approvals) from {url}")
        sent += 1
    print(f"done: {sent} new report(s) sent, {failed} failed")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
