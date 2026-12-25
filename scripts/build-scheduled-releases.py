"""Build/verify future editions privately, optionally appending to an unchanged queue."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tarfile
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
STAMP = datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%SZ')
DESTINATION = ROOT / '.private' / 'editorial-packages' / STAMP


def sha(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def inventory():
    files = sorted(path for path in DIST.rglob('*') if path.is_file())
    assert files and all(not path.is_symlink() for path in files)
    return {path.relative_to(DIST).as_posix(): sha(path) for path in files}


def build(as_of, label, render_at):
    env = dict(os.environ)
    env['PRERENDER_AS_OF'] = render_at
    if as_of:
        env['EDITORIAL_AS_OF'] = as_of
    else:
        env.pop('EDITORIAL_AS_OF', None)
    log = DESTINATION / (label + '.log')
    with log.open('w', encoding='utf-8') as stream:
        for action in ['build', 'verify:build']:
            result = subprocess.run(['npm.cmd' if os.name == 'nt' else 'npm', 'run', action], cwd=ROOT, env=env, stdout=stream, stderr=subprocess.STDOUT)
            if result.returncode:
                raise RuntimeError('Build failed; inspect ' + str(log))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--append', action='store_true', help='Keep verified editions and build only later additions')
    args = parser.parse_args()
    DESTINATION.mkdir(parents=True, exist_ok=False)
    published = json.loads((ROOT / '.private/publication/deployment.json').read_text(encoding='utf-8'))
    assert published['status'] == 'published_verified'
    baseline_time = datetime.strptime(published['timestamp'], '%Y%m%d-%H%M%SZ').replace(tzinfo=timezone.utc).isoformat()
    schedule = json.loads((ROOT / 'content/scheduledPosts.json').read_text(encoding='utf-8'))
    schedule.sort(key=lambda post: datetime.fromisoformat(post['published_at']))
    plan = {'version': 1, 'enabled': True, 'origin': 'https://oraculoluzrey.com', 'created_at': datetime.now(timezone.utc).isoformat(), 'baseline_release': published['timestamp'], 'baseline': published['files'], 'releases': []}
    prior_report = None
    prior_plan_hash = None
    if args.append:
        prior_report = json.loads((ROOT / '.private/publication/editorial-packages.json').read_text(encoding='utf-8'))
        prior_directory = Path(prior_report['directory']).resolve()
        assert prior_directory.is_relative_to(ROOT / '.private/editorial-packages')
        assert sha(prior_directory / 'plan.json') == prior_report['plan_sha256']
        prior_plan_hash = prior_report['plan_sha256']
        plan = json.loads((prior_directory / 'plan.json').read_text(encoding='utf-8'))
        assert plan['baseline'] == published['files'] and plan['enabled']
        assert 0 < len(plan['releases']) < len(schedule)
        for old, source in zip(plan['releases'], schedule):
            assert (old['slug'], old['title'], old['publish_at']) == (source['slug'], source['title'], source['published_at'])
    try:
        print('Building today; verifying it matches the live baseline.', flush=True)
        build(None, 'baseline', baseline_time)
        baseline = inventory()
        if baseline != plan['baseline']:
            differing = sorted(name for name in set(baseline) | set(plan['baseline']) if baseline.get(name) != plan['baseline'].get(name))
            raise RuntimeError('Baseline differs from the published release; review before scheduling: ' + ', '.join(differing[:8]))
        previous = baseline
        start = len(plan['releases'])
        if args.append:
            print('Verifying that the final existing edition is unchanged.', flush=True)
            build(plan['releases'][-1]['publish_at'], 'existing-final', plan['releases'][-1].get('render_at', plan['created_at']))
            previous = inventory()
            assert previous == plan['releases'][-1]['files'], 'Existing scheduled content changed; do not append over it.'
            for release in plan['releases']:
                source = prior_directory / release['archive']
                assert sha(source) == release['archive_sha256']
                shutil.copy2(source, DESTINATION / release['archive'])
            plan['updated_at'] = datetime.now(timezone.utc).isoformat()
        for index, post in enumerate(schedule[start:], start=start):
            assert datetime.fromisoformat(post['published_at']) > datetime.now(timezone.utc), 'New scheduled dates must be in the future.'
            release_id = post['published_at'][:10].replace('-', '')
            print('Building scheduled edition ' + release_id, flush=True)
            build(post['published_at'], release_id, post['published_at'])
            files = inventory()
            current = json.loads((ROOT / 'src/data/blogSnapshot.json').read_text(encoding='utf-8'))['posts']
            assert len(current) == 20 + index
            assert not (set(previous) - set(files) - {name for name in previous if name.startswith('assets/')})
            text_files = [path for path in DIST.rglob('*') if path.is_file() and path.suffix in ['.html', '.js', '.json', '.xml']]
            for future in schedule[index + 1:]:
                assert not any(future['slug'] in path.read_text(encoding='utf-8') for path in text_files), 'Future article leaked into a public asset'
            changed = {name: digest for name, digest in files.items() if previous.get(name) != digest}
            archive = DESTINATION / (release_id + '.tar.gz')
            def permissions(info):
                info.uid = info.gid = 0
                info.uname = info.gname = ''
                info.mode = 0o644
                return info
            with tarfile.open(archive, 'w:gz') as bundle:
                for name in sorted(changed):
                    bundle.add(DIST / name, arcname=name, recursive=False, filter=permissions)
            plan['releases'].append({'id': release_id, 'title': post['title'], 'slug': post['slug'], 'publish_at': post['published_at'], 'render_at': post['published_at'], 'archive': archive.name, 'archive_sha256': sha(archive), 'bytes': archive.stat().st_size, 'changed': changed, 'files': files})
            print(json.dumps({'edition': release_id, 'articles': len(current), 'changed_files': len(changed), 'package_bytes': archive.stat().st_size}), flush=True)
            previous = files
        # A private, local preview of the final edition for desktop/mobile review.
        shutil.copytree(DIST, DESTINATION / 'preview')
        (DESTINATION / 'plan.json').write_text(json.dumps(plan, ensure_ascii=False, indent=2), encoding='utf-8')
    finally:
        print('Restoring the current edition; no future articles in dist.', flush=True)
        build(None, 'restored-current', baseline_time)
    assert inventory() == plan['baseline']
    report = {'directory': str(DESTINATION), 'plan_sha256': sha(DESTINATION / 'plan.json'), 'releases': len(plan['releases']), 'baseline_matches_live': True, 'added': [entry['id'] for entry in plan['releases'][start:]], 'previous_plan_sha256': prior_plan_hash}
    (ROOT / '.private/publication/editorial-packages.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    print(json.dumps(report), flush=True)


if __name__ == '__main__':
    main()
