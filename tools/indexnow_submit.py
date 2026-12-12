#!/usr/bin/env python3
"""Submit the site's sitemap URLs to IndexNow (Bing, Yandex and other participating engines).

Safe by default: without --confirm-production this only prints what it WOULD send.
Run it only after the changes are live on https://xpressseptictankpumpinglehighacres.com and
ORyan has approved it:

    python3 tools/indexnow_submit.py                      # dry run, prints the URL list
    python3 tools/indexnow_submit.py --confirm-production # actually submits

The key file lives at the site root as <key>.txt and must be live before submitting.
A normal browser User-Agent is sent so a CDN or host does not reject the request with a 403.
"""
import argparse
import glob
import json
import os
import re
import sys
import urllib.error
import urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
HOST = "xpressseptictankpumpinglehighacres.com"
ENDPOINT = "https://api.indexnow.org/indexnow"
BROWSER_UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
)


def find_key():
    for path in glob.glob(os.path.join(ROOT, "*.txt")):
        name = os.path.basename(path)[:-4]
        if re.fullmatch(r"[0-9a-f]{32}", name):
            with open(path, encoding="utf-8") as fh:
                if fh.read().strip() == name:
                    return name
    sys.exit("No 32-hex IndexNow key file found at the site root.")


def sitemap_urls():
    with open(os.path.join(ROOT, "sitemap.xml"), encoding="utf-8") as fh:
        return re.findall(r"<loc>([^<]+)</loc>", fh.read())


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--confirm-production", action="store_true", help="actually submit to IndexNow (otherwise dry run)")
    ap.add_argument("--url", action="append", help="submit only these URLs instead of the whole sitemap")
    args = ap.parse_args()

    key = find_key()
    urls = args.url or sitemap_urls()
    payload = {"host": HOST, "key": key, "keyLocation": f"https://{HOST}/{key}.txt", "urlList": urls}

    print(f"IndexNow key: {key}")
    print(f"Key file: https://{HOST}/{key}.txt")
    print(f"URLs: {len(urls)}")
    if not args.confirm_production:
        for u in urls:
            print("  ", u)
        print("\nDRY RUN: nothing was sent. Re-run with --confirm-production after the site is live and approved.")
        return

    req = urllib.request.Request(
        ENDPOINT,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json; charset=utf-8", "User-Agent": BROWSER_UA, "Accept": "*/*"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            print("IndexNow response:", resp.status, resp.reason)
    except urllib.error.HTTPError as e:
        print("IndexNow error:", e.code, e.reason, e.read().decode("utf-8", "replace")[:300])
        sys.exit(1)


if __name__ == "__main__":
    main()
