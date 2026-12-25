"""Bounded SSH operations for oraculoluzrey.com; credentials stay in .private."""
import argparse
import base64
import hashlib
import json
import os
import shlex
import tarfile
import re
import urllib.request
import urllib.error
import ssl
import certifi
from datetime import datetime, timezone
from pathlib import Path

import paramiko

ROOT = Path(__file__).resolve().parents[1]
PRIVATE = ROOT / '.private' / 'publication'
HOST = os.environ.get('HOSTINGER_HOST', '')
PORT = int(os.environ.get('HOSTINGER_PORT', '22'))
USER = os.environ.get('HOSTINGER_USER', '')
DOMAIN = 'oraculoluzrey.com'
DOMAIN_ROOT = f'/home/{USER}/domains/{DOMAIN}'


def command(client, text, timeout=60):
    _, stdout, stderr = client.exec_command(text, timeout=timeout)
    result = stdout.read().decode('utf-8', errors='replace')
    error = stderr.read().decode('utf-8', errors='replace')
    status = stdout.channel.recv_exit_status()
    if status != 0:
        raise RuntimeError(f'Remote operation failed ({status}): {error[:1000]}')
    return result.strip()


def connect():
    if not HOST or not re.fullmatch(r'[A-Za-z0-9_][A-Za-z0-9_-]*', USER):
        raise RuntimeError('Set HOSTINGER_HOST, HOSTINGER_USER and the SSH port in HOSTINGER_PORT.')
    client = paramiko.SSHClient()
    known = PRIVATE / 'known_hosts'
    if known.exists():
        client.load_host_keys(str(known))
        client.set_missing_host_key_policy(paramiko.RejectPolicy())
    else:
        # Trust on first use; subsequent runs reject an unknown/changed key.
        client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    client.connect(HOST, port=PORT, username=USER,
                   key_filename=str(PRIVATE / 'hostinger_ed25519'),
                   look_for_keys=False, allow_agent=False, timeout=15,
                   auth_timeout=15, banner_timeout=15)
    client.save_host_keys(str(known))
    key = client.get_transport().get_remote_server_key()
    fingerprint = base64.b64encode(hashlib.sha256(key.asbytes()).digest()).decode().rstrip('=')
    print(f'SSH host key pinned: {key.get_name()} SHA256:{fingerprint}', flush=True)
    return client


def preflight(client):
    home = command(client, 'pwd -P')
    domain = f'{home}/domains/{DOMAIN}'
    public = f'{domain}/public_html'
    actual = command(client, f'realpath -- {shlex.quote(public)}')
    if actual != public or home != f'/home/{USER}':
        raise RuntimeError('Unexpected document root; inspect before any mutation.')
    listing = command(client, f'find {shlex.quote(public)} -maxdepth 2 -type f -printf "%P\\n" | head -100')
    versions = command(client, 'php -v | head -2; command -v tar; command -v sha256sum; command -v unzip')
    size = command(client, f'du -sh -- {shlex.quote(domain)}')
    result = {'home': home, 'domain': domain, 'public': public, 'size': size, 'runtime': versions, 'files': listing.splitlines()}
    (PRIVATE / 'preflight.json').write_text(json.dumps(result, indent=2), encoding='utf-8')
    print(json.dumps(result, indent=2), flush=True)
    return result


def backup(client):
    info = preflight(client)
    timestamp = datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%SZ')
    remote_dir = f"{info['domain']}/.private/deployments/{timestamp}"
    archive = f'{remote_dir}/before-publication.tar.gz'
    domain = shlex.quote(info['domain'])
    # Include domain files and existing private app configuration, never this
    # deployment archive or older deployment archives recursively.
    command(client, f'umask 077; mkdir -p -- {shlex.quote(remote_dir)}', timeout=30)
    command(client, f'tar --exclude=./.private/deployments -czf {shlex.quote(archive)} -C {domain} .', timeout=300)
    command(client, f'tar -tzf {shlex.quote(archive)} > /dev/null', timeout=120)
    expected = command(client, f'sha256sum -- {shlex.quote(archive)}').split()[0]
    destination = ROOT / '.backups' / f'hosting-{timestamp}'
    destination.mkdir(parents=True, exist_ok=False)
    local = destination / 'before-publication.tar.gz'
    with client.open_sftp() as sftp:
        sftp.get(archive, str(local))
    with local.open('rb') as stream:
        actual = hashlib.file_digest(stream, 'sha256').hexdigest()
    if actual != expected:
        raise RuntimeError('Downloaded backup checksum mismatch; do not deploy.')
    report = {**info, 'timestamp': timestamp, 'remote_archive': archive, 'local_archive': str(local), 'sha256': actual, 'bytes': local.stat().st_size}
    (destination / 'manifest.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    (PRIVATE / 'last-backup.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    print(json.dumps({'backup': str(local), 'sha256': actual, 'bytes': report['bytes']}), flush=True)


def deploy(client):
    info = preflight(client)
    schedule_root = info['domain'] + '/.private/editorial-schedule'
    with client.open_sftp() as sftp:
        try:
            with sftp.open(schedule_root + '/plan.json') as stream:
                plan = json.loads(stream.read().decode('utf-8'))
        except FileNotFoundError:
            plan = None
        if plan and plan.get('enabled'):
            try:
                with sftp.open(schedule_root + '/state.json') as stream:
                    state = json.loads(stream.read().decode('utf-8'))
            except FileNotFoundError:
                state = {'completed': []}
            if any(item['id'] not in state['completed'] for item in plan['releases']):
                raise RuntimeError('Weekly editorial releases are active. Pause and rebuild the remaining queue against the new deployment before resuming; do not overwrite its baseline.')
    saved = json.loads((PRIVATE / 'last-backup.json').read_text(encoding='utf-8'))
    release = json.loads((PRIVATE / 'release.json').read_text(encoding='utf-8'))
    assert saved['public'] == info['public']
    assert re.fullmatch(r'\d{8}-\d{6}Z', release['timestamp'])
    assert (datetime.now(timezone.utc) - datetime.strptime(saved['timestamp'], '%Y%m%d-%H%M%SZ').replace(tzinfo=timezone.utc)).total_seconds() < 86400, 'Make a fresh hosting backup.'
    with Path(saved['local_archive']).open('rb') as stream:
        assert hashlib.file_digest(stream, 'sha256').hexdigest() == saved['sha256']
    with tarfile.open(saved['local_archive']) as archive:
        original_index = hashlib.sha256(archive.extractfile('./public_html/index.html').read()).hexdigest()
    public = info['public']
    current_index = command(client, f'sha256sum -- {shlex.quote(public + "/index.html")}').split()[0]
    assert current_index == original_index, 'The live site changed after the backup. Review before deploying.'
    archive_path = Path(release['archive']).resolve()
    assert archive_path.is_relative_to(ROOT / '.private' / 'releases')
    with archive_path.open('rb') as stream:
        assert hashlib.file_digest(stream, 'sha256').hexdigest() == release['sha256']
    with tarfile.open(archive_path) as archive:
        for member in archive.getmembers():
            assert not member.name.startswith('/') and '..' not in Path(member.name).parts
            assert member.isfile() or member.isdir()
    operation = f"{info['domain']}/.private/deployments/release-{release['timestamp']}"
    stage = f'{operation}/prepared'
    previous = f'{operation}/previous-public_html'
    remote_archive = f'{operation}/site.tar.gz'
    q = shlex.quote
    command(client, f'umask 077; mkdir -p -- {q(operation)} && mkdir -p -m 755 -- {q(stage)}')
    assert command(client, f'realpath -- {q(operation)}') == operation
    assert command(client, f'realpath -- {q(stage)}') == stage
    with client.open_sftp() as sftp:
        try:
            already_uploaded = sftp.stat(remote_archive).st_size == archive_path.stat().st_size and command(client, f'sha256sum -- {q(remote_archive)}').split()[0] == release['sha256']
        except FileNotFoundError:
            already_uploaded = False
        if not already_uploaded:
            print('Uploading production archive.', flush=True)
            sftp.put(str(archive_path), remote_archive)
        else:
            print('Reusing uploaded archive; SHA-256 matches.', flush=True)
        sftp.put(str(archive_path.parent / 'checksums.txt'), f'{operation}/checksums.txt')
    assert command(client, f'sha256sum -- {q(remote_archive)}').split()[0] == release['sha256']
    command(client, f'tar -xzf {q(remote_archive)} -C {q(stage)}', timeout=120)
    command(client, f'cd {q(stage)} && sha256sum -c {q(operation + "/checksums.txt")} > /dev/null', timeout=120)
    # Keep any ACME challenge directory managed by the host, if one exists.
    command(client, f'if [ -d {q(public + "/.well-known")} ]; then cp -a -- {q(public + "/.well-known")} {q(stage + "/.well-known")}; fi')
    command(client, f'php -l {q(stage + "/api/interpret.php")}')
    assert command(client, f'realpath -- {q(public)}') == public
    assert command(client, f'realpath -- {q(stage)}') == stage
    print('Package uploaded and every file checksum verified. Switching document root.', flush=True)
    command(client, f'mv -T -- {q(public)} {q(previous)} && if mv -T -- {q(stage)} {q(public)}; then :; else mv -T -- {q(previous)} {q(public)}; exit 1; fi')
    report = {**release, 'public': public, 'previous': previous, 'backup': saved['local_archive']}
    (PRIVATE / 'deployment.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    try:
        for route, filename in [('/', 'index.html'), ('/journey', 'journey/index.html'), ('/notebook', 'notebook/index.html'), ('/measurement.json', 'measurement.json')]:
            request = urllib.request.Request(f'https://{DOMAIN}{route}?release={release["timestamp"]}', headers={'User-Agent': 'Oraculo-publication-check', 'Cache-Control': 'no-cache'})
            with urllib.request.urlopen(request, timeout=30, context=ssl.create_default_context(cafile=certifi.where())) as response:
                digest = hashlib.sha256(response.read()).hexdigest()
                assert response.status == 200 and digest == release['files'][filename], f'Published file differs: {route}'
        try:
            urllib.request.urlopen(f'https://{DOMAIN}/publication-check-not-a-page-{release["timestamp"]}', timeout=20, context=ssl.create_default_context(cafile=certifi.where()))
            raise AssertionError('Unknown URL did not return HTTP 404')
        except urllib.error.HTTPError as error:
            assert error.code == 404
    except Exception:
        failed = f'{operation}/failed-public_html-{datetime.now(timezone.utc).strftime("%H%M%S%f")}'
        command(client, f'mv -T -- {q(public)} {q(failed)} && mv -T -- {q(previous)} {q(public)}')
        report['status'] = 'rolled_back'
        (PRIVATE / 'deployment.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
        raise
    report['status'] = 'published_verified'
    (PRIVATE / 'deployment.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({'status': report['status'], 'release': release['timestamp'], 'previous': previous}), flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('action', choices=['preflight', 'backup', 'deploy'])
    args = parser.parse_args()
    with connect() as client:
        if args.action == 'preflight':
            preflight(client)
        elif args.action == 'backup':
            backup(client)
        elif args.action == 'deploy':
            deploy(client)


if __name__ == '__main__':
    main()
