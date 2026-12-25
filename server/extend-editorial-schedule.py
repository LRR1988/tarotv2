"""Append reviewed editions under the existing publisher's lock; never publish."""
import importlib.util
import json
from pathlib import Path
import shutil
from datetime import datetime, timezone


def apply_extension(publisher, root, stage, now):
    if stage.resolve().parent != (root / 'updates').resolve() or stage.is_symlink():
        raise RuntimeError('Unexpected update directory')
    if (root / 'pending.json').exists():
        raise RuntimeError('A publication needs recovery before changing the plan')
    old = publisher.load_plan(root)
    new = publisher.load_plan(stage)
    fields = set(old) | set(new)
    if any(old.get(key) != new.get(key) for key in fields - {'releases', 'updated_at'}):
        raise RuntimeError('An append cannot change the existing plan settings or baseline')
    if not old['enabled'] or len(new['releases']) <= len(old['releases']) or new['releases'][:len(old['releases'])] != old['releases']:
        raise RuntimeError('An append must preserve every existing scheduled edition')
    additions = new['releases'][len(old['releases']):]
    for release in additions:
        if datetime.fromisoformat(release['publish_at'].replace('Z', '+00:00')) <= now:
            raise RuntimeError('An appended article must have a future publication date')
        publisher.verify_package(root, release)
    before = publisher.publish_due(root, now, check_only=True)
    if before['status'] not in ['ready', 'complete']:
        raise RuntimeError('The current queue is not ready for extension')
    backup = stage / 'before-plan.json'
    if backup.exists():
        raise RuntimeError('This update directory has already been used')
    shutil.copy2(root / 'plan.json', backup)
    for filename in ['state.json', 'status.json', 'check.json']:
        if (root / filename).exists():
            shutil.copy2(root / filename, stage / ('before-' + filename))
    try:
        publisher.save_json(root / 'plan.json', new)
        checked = publisher.publish_due(root, now, check_only=True)
    except Exception:
        publisher.save_json(root / 'plan.json', old)
        raise
    checked['checked_at'] = now.isoformat()
    publisher.save_json(root / 'check.json', checked)
    result = {'status': 'extended', 'total': len(new['releases']), 'added': [item['id'] for item in additions], 'checked_at': now.isoformat(), 'check': checked}
    publisher.save_json(stage / 'result.json', result)
    return result


def main():
    stage = Path(__file__).resolve().parent
    root = stage.parent.parent
    if root != Path.home() / 'domains/oraculoluzrey.com/.private/editorial-schedule':
        raise RuntimeError('Unexpected installation location')
    spec = importlib.util.spec_from_file_location('publisher', root / 'publish.py')
    publisher = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(publisher)
    import fcntl
    with (root / 'publish.lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        print(json.dumps(apply_extension(publisher, root, stage, datetime.now(timezone.utc)), ensure_ascii=False))


if __name__ == '__main__':
    main()
