"""Read-only capability check for this site's scheduled editorial releases."""
import json
from hostinger import DOMAIN_ROOT, connect, command, ROOT

with connect() as client:
    checks = {}
    for name, shell in {
        'runtime': 'python3 --version; command -v python3; command -v crontab; date -u +%Y-%m-%dT%H:%M:%SZ',
        'disk': f'df -Pk {DOMAIN_ROOT}',
        'cron': 'crontab -l 2>&1 || true',
    }.items():
        checks[name] = command(client, shell)
    # Existing cron commands can contain credentials; keep the raw listing private.
    folder = ROOT / '.private' / 'publication'
    (folder / 'schedule-capabilities.json').write_text(json.dumps(checks, indent=2), encoding='utf-8')
    print(json.dumps({
        'runtime': checks['runtime'], 'disk': checks['disk'],
        'cron_lines': len(checks['cron'].splitlines()),
        'cron_status': 'no crontab' if 'no crontab' in checks['cron'].lower() else 'listing stored privately',
    }))
