#!/usr/bin/env python3
"""Capture the four Hearth & Ledger screenshots from the running site.

Serves the repository root on 127.0.0.1:8099, renders each entry in shots.json at
its own viewport, and writes screenshots/<file>. Playwright drives the system
Chromium. Every file is checked for the JPEG magic bytes, its true dimensions and
the 262144-byte cap the scorer enforces, and the script exits non-zero if any
shot is missing, empty, not a JPEG, the wrong size, or too heavy.
"""
import json
import os
import struct
import subprocess
import sys
import time
import urllib.request

PORT = 8099
MAX_BYTES = 262144
CHROMIUM = "/usr/bin/chromium"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "screenshots")
SHOTS = os.path.join(ROOT, "shots.json")


def wait_for_server(url, timeout=15.0):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=1) as response:
                if response.status == 200:
                    return True
        except Exception:
            time.sleep(0.2)
    return False


def jpeg_size(path):
    """Width and height from the first SOFn marker; None when the file is not a JPEG."""
    with open(path, "rb") as handle:
        data = handle.read()
    if len(data) < 4 or data[0:2] != b"\xff\xd8":
        return None
    index = 2
    while index < len(data) - 9:
        if data[index] != 0xFF:
            index += 1
            continue
        marker = data[index + 1]
        if marker in (0xD8, 0xD9) or 0xD0 <= marker <= 0xD7:
            index += 2
            continue
        length = struct.unpack(">H", data[index + 2:index + 4])[0]
        if marker in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
            height, width = struct.unpack(">HH", data[index + 5:index + 9])
            return width, height
        index += 2 + length
    return None


def launch_browser(playwright):
    """Prefer the system Chromium; fall back to Playwright's own build."""
    args = ["--no-sandbox", "--hide-scrollbars"]
    if os.path.exists(CHROMIUM):
        try:
            return playwright.chromium.launch(executable_path=CHROMIUM, args=args)
        except Exception:
            pass
    return playwright.chromium.launch(args=args)


def main():
    with open(SHOTS, "r", encoding="utf-8") as handle:
        plan = json.load(handle)

    os.makedirs(OUT, exist_ok=True)
    server = subprocess.Popen(
        [sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"],
        cwd=ROOT,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    report = []
    failures = []
    try:
        if not wait_for_server("http://127.0.0.1:%d/app/index.html" % PORT):
            raise SystemExit("server did not start on port %d" % PORT)

        from playwright.sync_api import sync_playwright

        with sync_playwright() as playwright:
            browser = launch_browser(playwright)
            for entry in plan:
                viewport = entry.get("viewport") or {"width": 1280, "height": 800}
                path = os.path.join(OUT, entry["file"])
                page = browser.new_page(viewport=viewport, device_scale_factor=1)
                page.goto("http://127.0.0.1:%d/app/%s" % (PORT, entry["path"]), wait_until="load")
                # The pages paint from localStorage-backed JS; give the modules a frame to finish.
                page.wait_for_timeout(500)
                try:
                    page.evaluate("() => document.fonts.ready")
                except Exception:
                    pass
                page.screenshot(path=path, type="jpeg", quality=84, full_page=False)
                page.close()

                size = os.path.getsize(path) if os.path.exists(path) else -1
                dims = jpeg_size(path) if size > 0 else None
                expected = (viewport["width"], viewport["height"])
                ok = bool(dims == expected and 0 < size <= MAX_BYTES)
                report.append({
                    "file": entry["file"],
                    "path": entry["path"],
                    "bytes": size,
                    "width": dims[0] if dims else None,
                    "height": dims[1] if dims else None,
                    "expected": "%dx%d" % expected,
                    "ok": ok,
                })
                if not ok:
                    failures.append(entry["file"])
            browser.close()

        print(json.dumps({"shots": report}, indent=2))
        if failures:
            print("FAILED: %s" % ", ".join(failures), file=sys.stderr)
            return 1
        return 0
    finally:
        server.terminate()
        try:
            server.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server.kill()


if __name__ == "__main__":
    raise SystemExit(main())
