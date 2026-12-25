"""Verify scheduled material is not exposed before its first publication."""
import hashlib
import json
from pathlib import Path
import ssl
import urllib.error
import urllib.request
import certifi

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://oraculoluzrey.com'
schedule = json.loads((ROOT / 'content/scheduledPosts.json').read_text(encoding='utf-8'))
baseline = json.loads((ROOT / '.private/publication/deployment.json').read_text(encoding='utf-8'))['files']
report = []


def fetch(path):
    request = urllib.request.Request(ORIGIN + path, headers={'User-Agent': 'Oraculo-schedule-check', 'Cache-Control': 'no-cache'})
    try:
        with urllib.request.urlopen(request, timeout=25, context=ssl.create_default_context(cafile=certifi.where())) as response:
            return response.status, response.read()
    except urllib.error.HTTPError as error:
        return error.code, error.read()


for route, file in [('/', 'index.html'), ('/blog', 'blog/index.html'), ('/sitemap.xml', 'sitemap.xml')]:
    status, body = fetch(route)
    assert status == 200 and hashlib.sha256(body).hexdigest() == baseline[file]
    assert all(post['slug'].encode() not in body for post in schedule)
    report.append({'path': route, 'status': status, 'matches_current_edition': True})
for post in schedule:
    route = '/blog/' + post['slug']
    status, _ = fetch(route)
    assert status == 404, 'Future article is public early: ' + route
    report.append({'path': route, 'status': status})
for route in ['/.private/editorial-schedule/plan.json', '/.private/editorial-schedule/publish.py']:
    status, _ = fetch(route)
    assert status in [403, 404], 'Private scheduler exposed: ' + route
    report.append({'path': route, 'status': status})
(ROOT / '.private/publication/scheduled-public-checks.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
print(json.dumps({'checks': len(report), 'passed': True, 'published_early': False}))
