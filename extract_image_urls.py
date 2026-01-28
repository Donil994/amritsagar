import json
import re
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request


def fetch_text(url: str, timeout_seconds: int = 30) -> str:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (compatible; image-url-extractor/1.0)",
            "Accept": "text/html,application/json;q=0.9,*/*;q=0.8",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout_seconds) as resp:
        return resp.read().decode("utf-8", errors="replace")


def fetch_json(url: str, timeout_seconds: int = 30):
    return json.loads(fetch_text(url, timeout_seconds=timeout_seconds))


IMAGE_URL_RE = re.compile(
    r"https?://[^\s'\")>]+\.(?:png|jpe?g|gif|webp|svg|avif|ico)(?:\?[^\s'\")>]+)?",
    re.IGNORECASE,
)


def extract_image_urls_from_text(text: str) -> set[str]:
    return set(m.group(0) for m in IMAGE_URL_RE.finditer(text))


def wp_media_urls(base_url: str, per_page: int = 100, delay_seconds: float = 0.0) -> set[str]:
    urls: set[str] = set()
    page = 1
    while True:
        api_url = f"{base_url.rstrip('/')}/wp-json/wp/v2/media?per_page={per_page}&page={page}"
        try:
            items = fetch_json(api_url)
        except urllib.error.HTTPError as e:
            if e.code in (400, 404):
                break
            raise

        if not isinstance(items, list) or len(items) == 0:
            break

        for item in items:
            if isinstance(item, dict):
                src = item.get("source_url")
                if isinstance(src, str) and src:
                    urls.add(src)

                media_details = item.get("media_details")
                if isinstance(media_details, dict):
                    sizes = media_details.get("sizes")
                    if isinstance(sizes, dict):
                        for size_info in sizes.values():
                            if isinstance(size_info, dict):
                                s = size_info.get("source_url")
                                if isinstance(s, str) and s:
                                    urls.add(s)

        page += 1
        if delay_seconds:
            time.sleep(delay_seconds)

    return urls


def wp_pages(base_url: str, per_page: int = 100, delay_seconds: float = 0.0) -> list[dict]:
    pages: list[dict] = []
    page = 1
    while True:
        api_url = f"{base_url.rstrip('/')}/wp-json/wp/v2/pages?per_page={per_page}&page={page}"
        try:
            items = fetch_json(api_url)
        except urllib.error.HTTPError as e:
            if e.code in (400, 404):
                break
            raise

        if not isinstance(items, list) or len(items) == 0:
            break

        for item in items:
            if isinstance(item, dict):
                pages.append(item)

        page += 1
        if delay_seconds:
            time.sleep(delay_seconds)

    return pages


def scan_site_pages_for_images(page_urls: list[str], delay_seconds: float = 0.0) -> set[str]:
    urls: set[str] = set()
    for i, url in enumerate(page_urls):
        try:
            html = fetch_text(url)
        except Exception:
            continue
        urls |= extract_image_urls_from_text(html)
        if delay_seconds:
            time.sleep(delay_seconds)
    return urls


def main() -> int:
    base_url = sys.argv[1] if len(sys.argv) > 1 else "https://amritsagar.org"
    delay_seconds = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0

    all_urls: set[str] = set()

    all_urls |= wp_media_urls(base_url, delay_seconds=delay_seconds)

    pages = wp_pages(base_url, delay_seconds=delay_seconds)
    page_urls: list[str] = []
    for p in pages:
        link = p.get("link")
        if isinstance(link, str) and link:
            page_urls.append(link)

        content = p.get("content")
        if isinstance(content, dict):
            rendered = content.get("rendered")
            if isinstance(rendered, str) and rendered:
                all_urls |= extract_image_urls_from_text(rendered)

    page_urls = sorted(set(page_urls))
    all_urls |= scan_site_pages_for_images(page_urls, delay_seconds=delay_seconds)

    out_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "image-urls.txt")
    with open(out_path, "w", encoding="utf-8") as f:
        for url in sorted(all_urls):
            f.write(url + "\n")

    print(f"Found {len(all_urls)} image URLs")
    print(f"Saved to {out_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
