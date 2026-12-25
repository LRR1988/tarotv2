"""Publish only reviewed, prebuilt editions. Standard library, Python 3.9+.

Installed outside public_html. No API keys, AI generation, or public trigger.
The CLI always uses the real UTC clock; date injection exists only in unit tests.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import ssl
import tarfile
from datetime import datetime, timezone
import urllib.request
import uuid


def digest(path):
    result = hashlib.sha256()
    with path.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            result.update(chunk)
    return result.hexdigest()


def read_json(path, fallback=None):
    return json.loads(path.read_text(encoding='utf-8')) if path.exists() else fallback


def save_json(path, value):
    temporary = path.with_name(path.name + '.tmp')
    with temporary.open('w', encoding='utf-8') as stream:
        json.dump(value, stream, ensure_ascii=False, indent=2)
        stream.flush()
        os.fsync(stream.fileno())
    temporary.replace(path)


def safe_file(folder, name):
    relative = PurePosixPath(name)
    if not name or relative.is_absolute() or '..' in relative.parts or '\\' in name or any(part.startswith('.') and part != '.htaccess' for part in relative.parts):
        raise ValueError('Unsafe release path: ' + name)
    path = folder.joinpath(*relative.parts)
    if path.is_symlink() or folder.resolve() not in path.resolve().parents:
        raise ValueError('Release path escapes its directory: ' + name)
    return path


def verify_tree(folder, files):
    for name, expected in files.items():
        path = safe_file(folder, name)
        if not path.is_file() or digest(path) != expected:
            raise RuntimeError('Site changed or file checksum mismatch: ' + name)


def verify_package(root, release):
    package = safe_file(root, release['archive'])
    if digest(package) != release['archive_sha256']:
        raise RuntimeError('Scheduled package checksum mismatch: ' + release['id'])
    with tarfile.open(package, 'r:gz') as archive:
        members = archive.getmembers()
        names = [member.name for member in members]
        if len(names) != len(set(names)) or set(names) != set(release['changed']):
            raise RuntimeError('Unexpected members in scheduled package')
        for member in members:
            safe_file(root, member.name)
            if not member.isfile() or member.size > 20 * 1024 * 1024:
                raise RuntimeError('Unsafe scheduled archive member')
            data = archive.extractfile(member).read()
            if hashlib.sha256(data).hexdigest() != release['changed'][member.name]:
                raise RuntimeError('Scheduled file checksum mismatch: ' + member.name)
    return package


def probe_https(plan, release):
    if plan['origin'] != 'https://oraculoluzrey.com':
        raise RuntimeError('Unexpected publication origin')
    paths = {'/': 'index.html', '/blog': 'blog/index.html', '/sitemap.xml': 'sitemap.xml', '/blog/' + release['slug']: 'blog/' + release['slug'] + '/index.html'}
    for route, name in paths.items():
        request = urllib.request.Request(plan['origin'] + route + '?editorial_release=' + release['id'], headers={'User-Agent': 'Oraculo-editorial-scheduler', 'Cache-Control': 'no-cache'})
        with urllib.request.urlopen(request, timeout=20, context=ssl.create_default_context()) as response:
            if response.status != 200 or hashlib.sha256(response.read()).hexdigest() != release['files'][name]:
                raise RuntimeError('Published HTTPS check failed: ' + route)


def load_plan(root):
    plan = read_json(root / 'plan.json')
    if not plan or plan.get('version') != 1 or plan.get('origin') != 'https://oraculoluzrey.com':
        raise RuntimeError('Invalid publication plan')
    ids = set()
    dates = []
    for release in plan['releases']:
        if not re.fullmatch(r'\d{8}', release['id']) or release['id'] in ids or not re.fullmatch(r'[a-z0-9-]+', release['slug']):
            raise RuntimeError('Invalid or duplicate release identity')
        ids.add(release['id'])
        due = datetime.fromisoformat(release['publish_at'].replace('Z', '+00:00'))
        if due.tzinfo is None:
            raise RuntimeError('Publication date needs a time zone')
        dates.append(due)
        if any(release['files'].get(name) != value for name, value in release['changed'].items()):
            raise RuntimeError('Delta and full manifest disagree')
    if dates != sorted(set(dates)):
        raise RuntimeError('Publication dates must be unique and ordered')
    return plan


def complete(root, state, release, now):
    if release['id'] not in state['completed']:
        state['completed'].append(release['id'])
    state.setdefault('published_at', {})[release['id']] = now.isoformat()
    save_json(root / 'state.json', state)
    (root / 'pending.json').unlink(missing_ok=True)


def rollback(public, attempt, expected):
    previous = attempt / 'previous-public_html'
    verify_tree(previous, expected)
    if public.exists():
        public.rename(attempt / 'failed-public_html')
    previous.rename(public)


def recover(root, public, plan, state, now, probe):
    pending = read_json(root / 'pending.json')
    if not pending:
        return
    index = next(i for i, item in enumerate(plan['releases']) if item['id'] == pending['release'])
    release = plan['releases'][index]
    expected = plan['baseline'] if index == 0 else plan['releases'][index - 1]['files']
    attempt = root / 'runs' / pending['attempt']
    if not re.fullmatch(r'\d{8}-[a-f0-9]{12}', pending['attempt']) or attempt.resolve().parent != (root / 'runs').resolve():
        raise RuntimeError('Unsafe recovery path')
    previous = attempt / 'previous-public_html'
    if not public.exists():
        rollback(public, attempt, expected)
        (root / 'pending.json').unlink()
        return
    if not previous.exists():
        # Interrupted before the first rename. Nothing public changed.
        verify_tree(public, expected)
        (root / 'pending.json').unlink()
        return
    # Never overwrite an unrelated edit made while this job was interrupted.
    verify_tree(public, release['files'])
    try:
        probe(plan, release)
    except Exception:
        rollback(public, attempt, expected)
        (root / 'pending.json').unlink()
        raise
    complete(root, state, release, now)


def publish_due(root, now, check_only=False, probe=probe_https):
    root = root.resolve()
    domain = root.parent.parent
    public = domain / 'public_html'
    if root.name != 'editorial-schedule' or root.parent.name != '.private' or public.is_symlink():
        raise RuntimeError('Unexpected schedule/document-root location')
    plan = load_plan(root)
    state = read_json(root / 'state.json', {'completed': [], 'attempts': {}})
    if not plan.get('enabled'):
        return {'status': 'paused', 'completed': state['completed']}
    if not check_only:
        recover(root, public, plan, state, now, probe)
    # The completion list is an ordered prefix, so skipped or edited state stops.
    if state['completed'] != [item['id'] for item in plan['releases'][:len(state['completed'])]]:
        raise RuntimeError('Unexpected publication order')
    next_index = len(state['completed'])
    if next_index == len(plan['releases']):
        return {'status': 'complete', 'completed': state['completed']}
    expected = plan['baseline'] if next_index == 0 else plan['releases'][next_index - 1]['files']
    if check_only:
        verify_tree(public, expected)
        for release in plan['releases'][next_index:]:
            verify_package(root, release)
        return {'status': 'ready', 'remaining': len(plan['releases']) - next_index, 'next': plan['releases'][next_index]['publish_at']}
    for release in plan['releases'][next_index:]:
        if datetime.fromisoformat(release['publish_at'].replace('Z', '+00:00')) > now:
            return {'status': 'waiting', 'completed': state['completed'], 'next': release['publish_at']}
        if state['attempts'].get(release['id'], 0) >= 3:
            raise RuntimeError('Three unsuccessful attempts; inspect before resuming: ' + release['id'])
        verify_tree(public, expected)
        # New files must not replace unexpected additions since plan creation.
        for name in set(release['files']) - set(expected):
            target = safe_file(public, name)
            if target.exists() and digest(target) != release['files'][name]:
                raise RuntimeError('Unexpected file occupies a scheduled path: ' + name)
        package = verify_package(root, release)
        attempt_id = release['id'] + '-' + uuid.uuid4().hex[:12]
        attempt = root / 'runs' / attempt_id
        attempt.mkdir(parents=True, mode=0o700)
        stage = attempt / 'prepared'
        previous = attempt / 'previous-public_html'
        # Preserve host-managed files, ACME and older hashed assets for open tabs.
        shutil.copytree(public, stage, symlinks=True)
        with tarfile.open(package, 'r:gz') as archive:
            for member in archive.getmembers():
                destination = safe_file(stage, member.name)
                destination.parent.mkdir(parents=True, exist_ok=True, mode=0o755)
                destination.write_bytes(archive.extractfile(member).read())
                destination.chmod(0o644)
        verify_tree(stage, release['files'])
        # Recheck immediately before the switch, including the snapshot backup.
        verify_tree(public, expected)
        state['attempts'][release['id']] = state['attempts'].get(release['id'], 0) + 1
        save_json(root / 'state.json', state)
        save_json(root / 'pending.json', {'release': release['id'], 'attempt': attempt_id})
        public.rename(previous)
        try:
            stage.rename(public)
        except Exception:
            previous.rename(public)
            (root / 'pending.json').unlink()
            raise
        try:
            probe(plan, release)
        except Exception:
            rollback(public, attempt, expected)
            (root / 'pending.json').unlink()
            raise
        complete(root, state, release, now)
        expected = release['files']
    return {'status': 'complete', 'completed': state['completed']}


def main():
    parser = argparse.ArgumentParser()
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument('--check', action='store_true', help='Verify packages and the current site without publishing')
    modes.add_argument('--pause', action='store_true', help='Wait for any running publication, then disable this queue')
    args = parser.parse_args()
    root = Path(__file__).resolve().parent
    if root != Path.home() / 'domains/oraculoluzrey.com/.private/editorial-schedule':
        raise RuntimeError('This CLI is installed only in the private domain directory')
    import fcntl
    with (root / 'publish.lock').open('a') as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | (0 if args.pause else fcntl.LOCK_NB))
        except BlockingIOError:
            print(json.dumps({'status': 'busy'}))
            return
        now = datetime.now(timezone.utc)
        try:
            if args.pause:
                plan = load_plan(root)
                plan['enabled'] = False
                save_json(root / 'plan.json', plan)
                status = {'status': 'paused'}
            else:
                status = publish_due(root, now, check_only=args.check)
        except Exception as error:
            status = {'status': 'error', 'error': str(error)}
        status['checked_at'] = now.isoformat()
        save_json(root / ('check.json' if args.check else 'status.json'), status)
        print(json.dumps(status, ensure_ascii=False))
        if status['status'] == 'error':
            raise SystemExit(1)


if __name__ == '__main__':
    main()
