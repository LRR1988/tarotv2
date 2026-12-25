"""Read-only checks against the published domain; never sends user content."""
import hashlib
import json
import urllib.request
import urllib.error
import ssl
import certifi
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://oraculoluzrey.com'
report = []

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

def fetch(path, follow=True):
    request = urllib.request.Request(ORIGIN + quote(path, safe='/?=&'), headers={'User-Agent': 'Oraculo-publication-check', 'Cache-Control': 'no-cache'})
    https = urllib.request.HTTPSHandler(context=ssl.create_default_context(cafile=certifi.where()))
    opener = urllib.request.build_opener(https) if follow else urllib.request.build_opener(https, NoRedirect)
    try:
        with opener.open(request, timeout=25) as response:
            return response.status, response.read(), dict(response.headers)
    except urllib.error.HTTPError as error:
        return error.code, error.read(), dict(error.headers)

routes = {
    '/': 'index.html',
    '/daily-card': 'daily-card/index.html',
    '/journey': 'journey/index.html',
    '/notebook': 'notebook/index.html',
    '/guide': 'guide/index.html',
    '/guide/preguntas-utiles': 'guide/preguntas-utiles/index.html',
    '/guide/lectura-comentada': 'guide/lectura-comentada/index.html',
    '/guide/comparar-cartas': 'guide/comparar-cartas/index.html',
    '/guide/diario-de-cartas': 'guide/diario-de-cartas/index.html',
    '/horoscope': 'horoscope/index.html',
    '/about': 'about/index.html',
    '/editorial': 'editorial/index.html',
    '/archive/nature-micelio': 'archive/nature-micelio/index.html',
    '/archive/monsters-hidra': 'archive/monsters-hidra/index.html',
    '/privacy': 'privacy/index.html',
    '/cookies': 'cookies/index.html',
    '/sitemap.xml': 'sitemap.xml',
    '/robots.txt': 'robots.txt',
    '/ads.txt': 'ads.txt',
    '/measurement.json': 'measurement.json',
    '/googlebd6b0c02d613da0b.html': 'googlebd6b0c02d613da0b.html',
    '/downloads/cuaderno-siete-pasos.pdf': 'downloads/cuaderno-siete-pasos.pdf',
}
snapshot = json.loads((ROOT / 'src/data/deckSnapshot.json').read_text(encoding='utf-8'))
card = next(item for item in snapshot['cards'] if 'ñ' in item['id'])
card_root = 'spread/archive' if card['deck_id'] == 'tarot_master' else 'archive'
routes[f'/{card_root}/{card["id"]}'] = f'{card_root}/{card["id"]}/index.html'
posts = json.loads((ROOT / 'src/data/blogSnapshot.json').read_text(encoding='utf-8'))['posts']
routes[f'/blog/{posts[0]["slug"]}'] = f'blog/{posts[0]["slug"]}/index.html'

for route, filename in routes.items():
    status, body, headers = fetch(route)
    assert status == 200, f'{route}: HTTP {status}'
    assert hashlib.sha256(body).digest() == hashlib.sha256((ROOT / 'dist' / filename).read_bytes()).digest(), f'{route}: differs from tested build'
    report.append({'path': route, 'status': status, 'bytes': len(body), 'matches_build': True})

for path in ['/archive/nature-1', '/archive/monsters-1', '/spread']:
    status, _, headers = fetch(path, follow=False)
    assert status == 301, f'{path}: expected 301, got {status}'
    report.append({'path': path, 'status': status, 'location': headers.get('Location')})

for path in ['/publication-this-page-does-not-exist', '/assets/index-DK-iYl0x.js']:
    status, _, _ = fetch(path)
    assert status == 404, f'{path}: expected 404, got {status}'
    report.append({'path': path, 'status': status})

for path in ['/.env', '/.git/HEAD', '/.private/oracle-config.php', '/.backups/']:
    status, _, _ = fetch(path)
    assert status in [403, 404], f'{path}: private URL returned {status}'
    report.append({'path': path, 'status': status})

status, body, _ = fetch('/api/interpret.php')
assert status == 405 and json.loads(body)['error'] == 'method_not_allowed', 'PHP endpoint is not executing correctly'
report.append({'path': '/api/interpret.php', 'status': status, 'php_executed': True})
destination = ROOT / '.private/publication/published-checks.json'
destination.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps({'checks': len(report), 'passed': True, 'report': str(destination)}))
