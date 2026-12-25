"""Install/inspect/pause this site's reviewed editorial queue over pinned SSH."""
import argparse
import hashlib
import json
from pathlib import Path
import shlex
import tarfile
from datetime import datetime, timezone
from hostinger import connect, command, ROOT, USER, DOMAIN

DOMAIN_ROOT = f'/home/{USER}/domains/{DOMAIN}'
REMOTE = DOMAIN_ROOT + '/.private/editorial-schedule'


def extend(client):
    assert command(client, 'pwd -P') == f'/home/{USER}'
    assert command(client, f'realpath -- {shlex.quote(REMOTE)}') == REMOTE
    report = json.loads((ROOT / '.private/publication/editorial-packages.json').read_text(encoding='utf-8'))
    directory = Path(report['directory']).resolve()
    assert directory.is_relative_to(ROOT / '.private/editorial-packages')
    assert hashlib.sha256((directory / 'plan.json').read_bytes()).hexdigest() == report['plan_sha256']
    candidates = [path for path in (ROOT / '.private/editorial-packages').glob('*/plan.json') if hashlib.sha256(path.read_bytes()).hexdigest() == report.get('previous_plan_sha256')]
    assert len(candidates) == 1, 'A verified prior plan is required for extension.'
    prior = json.loads(candidates[0].read_text(encoding='utf-8'))
    plan = json.loads((directory / 'plan.json').read_text(encoding='utf-8'))
    assert plan['releases'][:len(prior['releases'])] == prior['releases']
    additions = plan['releases'][len(prior['releases']):]
    assert additions and all(datetime.fromisoformat(item['publish_at']) > datetime.now(timezone.utc) for item in additions)
    stamp = datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%SZ')
    backup = ROOT / '.backups' / ('editorial-queue-' + stamp)
    backup.mkdir(parents=True, exist_ok=False)
    stage = REMOTE + '/updates/' + stamp
    with client.open_sftp() as sftp:
        with sftp.open(REMOTE + '/plan.json') as stream:
            current = json.loads(stream.read().decode('utf-8'))
        assert current == prior, 'Remote queue changed; inspect before extending.'
        names = ['plan.json', 'publish.py', 'status.json', 'check.json', 'state.json'] + [item['archive'] for item in prior['releases']]
        for name in names:
            try:
                sftp.get(REMOTE + '/' + name, str(backup / name))
            except FileNotFoundError:
                assert name in ['state.json', 'status.json', 'check.json']
        for item in prior['releases']:
            assert hashlib.sha256((backup / item['archive']).read_bytes()).hexdigest() == item['archive_sha256']
        backup_files = {path.name: hashlib.sha256(path.read_bytes()).hexdigest() for path in backup.iterdir() if path.is_file()}
        (backup / 'manifest.json').write_text(json.dumps(backup_files, indent=2), encoding='utf-8')
        try:
            sftp.stat(REMOTE + '/updates')
        except FileNotFoundError:
            sftp.mkdir(REMOTE + '/updates', mode=0o700)
        sftp.mkdir(stage, mode=0o700)
        for item in additions:
            local = directory / item['archive']
            assert local.resolve().parent == directory and hashlib.sha256(local.read_bytes()).hexdigest() == item['archive_sha256']
            remote = REMOTE + '/' + item['archive']
            try:
                sftp.stat(remote)
            except FileNotFoundError:
                sftp.put(str(local), remote)
                sftp.chmod(remote, 0o600)
            else:
                assert command(client, 'sha256sum -- ' + shlex.quote(remote)).split()[0] == item['archive_sha256']
        for local, name in [(directory / 'plan.json', 'plan.json'), (ROOT / 'server/extend-editorial-schedule.py', 'extend.py')]:
            sftp.put(str(local), stage + '/' + name)
            sftp.chmod(stage + '/' + name, 0o600)
    result = json.loads(command(client, '/usr/bin/python3 ' + shlex.quote(stage + '/extend.py'), timeout=120))
    assert result['status'] == 'extended' and result['total'] == len(plan['releases'])
    result.update({'backup': str(backup), 'remote_update': stage, 'schedule': [{'title': item['title'], 'date': item['publish_at'], 'slug': item['slug']} for item in plan['releases']], 'cron_changed': False})
    (ROOT / '.private/publication/editorial-schedule-extension.json').write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps(result, ensure_ascii=True), flush=True)


def install(client):
    assert command(client, 'pwd -P') == f'/home/{USER}'
    assert command(client, f'realpath -- {shlex.quote(DOMAIN_ROOT + "/public_html")}') == DOMAIN_ROOT + '/public_html'
    report = json.loads((ROOT / '.private/publication/editorial-packages.json').read_text(encoding='utf-8'))
    directory = Path(report['directory']).resolve()
    assert directory.is_relative_to(ROOT / '.private/editorial-packages')
    assert hashlib.sha256((directory / 'plan.json').read_bytes()).hexdigest() == report['plan_sha256']
    plan = json.loads((directory / 'plan.json').read_text(encoding='utf-8'))
    saved = json.loads((ROOT / '.private/publication/last-backup.json').read_text(encoding='utf-8'))
    age = datetime.now(timezone.utc) - datetime.strptime(saved['timestamp'], '%Y%m%d-%H%M%SZ').replace(tzinfo=timezone.utc)
    assert age.total_seconds() < 86400, 'Take a fresh domain backup before installing.'
    with tarfile.open(saved['local_archive']) as archive:
        assert hashlib.sha256(archive.extractfile('./public_html/index.html').read()).hexdigest() == plan['baseline']['index.html'], 'Backup is not the current edition.'
    stamp = datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%SZ')
    stage = DOMAIN_ROOT + '/.private/editorial-schedule-install-' + stamp
    with client.open_sftp() as sftp:
        try:
            sftp.stat(REMOTE)
        except FileNotFoundError:
            pass
        else:
            raise RuntimeError('An editorial schedule already exists. Inspect/pause/rebuild explicitly; never replace a running queue.')
        sftp.mkdir(stage, mode=0o700)
        for release in plan['releases']:
            archive = directory / release['archive']
            assert hashlib.sha256(archive.read_bytes()).hexdigest() == release['archive_sha256']
            sftp.put(str(archive), stage + '/' + archive.name)
            sftp.chmod(stage + '/' + archive.name, 0o600)
        sftp.put(str(ROOT / 'server/publish-scheduled.py'), stage + '/publish.py')
        sftp.chmod(stage + '/publish.py', 0o600)
        sftp.put(str(directory / 'plan.json'), stage + '/plan.json')
        sftp.chmod(stage + '/plan.json', 0o600)
        sftp.rename(stage, REMOTE)
    check = command(client, '/usr/bin/python3 ' + shlex.quote(REMOTE + '/publish.py') + ' --check', timeout=120)
    readiness = json.loads(check)
    assert readiness['status'] == 'ready' and readiness['remaining'] == len(plan['releases'])
    initial = json.loads(command(client, '/usr/bin/python3 ' + shlex.quote(REMOTE + '/publish.py'), timeout=120))
    assert initial['status'] == 'waiting' and initial['completed'] == []
    result = {'installed_at': datetime.now(timezone.utc).isoformat(), 'directory': REMOTE, 'cron_command': '/usr/bin/python3 ' + REMOTE + '/publish.py', 'cron_expression': '*/5 * * * *', 'timezone': 'Europe/Madrid (dates include UTC offset)', 'schedule': [{'title': entry['title'], 'date': entry['publish_at'], 'slug': entry['slug']} for entry in plan['releases']], 'check': readiness, 'initial_run': initial, 'cron_verified': False, 'backup': saved['local_archive']}
    (ROOT / '.private/publication/editorial-schedule-install.json').write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps(result, ensure_ascii=False), flush=True)


def status(client):
    with client.open_sftp() as sftp:
        result = {}
        for filename in ['status.json', 'state.json', 'check.json']:
            try:
                with sftp.open(REMOTE + '/' + filename) as stream:
                    result[filename] = json.loads(stream.read().decode('utf-8'))
            except FileNotFoundError:
                result[filename] = None
    result['fetched_at'] = datetime.now(timezone.utc).isoformat()
    (ROOT / '.private/publication/editorial-schedule-status.json').write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps(result, ensure_ascii=False), flush=True)


def pause(client):
    print(command(client, '/usr/bin/python3 ' + shlex.quote(REMOTE + '/publish.py') + ' --pause', timeout=120))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('action', choices=['install', 'status', 'pause'])
    parser.add_argument('--append', action='store_true', help='Append verified later editions without changing the existing cron or releases')
    args = parser.parse_args()
    if args.append and args.action != 'install':
        parser.error('--append is only valid for install')
    with connect() as client:
        if args.append:
            extend(client)
        else:
            {'install': install, 'status': status, 'pause': pause}[args.action](client)
