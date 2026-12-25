"""Exercise real file switches in a disposable directory inside .private."""
import hashlib
import copy
import importlib.util
import io
import json
from pathlib import Path
import tarfile
import tempfile
import unittest
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('publisher', ROOT / 'server/publish-scheduled.py')
publisher = importlib.util.module_from_spec(spec)
spec.loader.exec_module(publisher)
extension_spec = importlib.util.spec_from_file_location('extension', ROOT / 'server/extend-editorial-schedule.py')
extension = importlib.util.module_from_spec(extension_spec)
extension_spec.loader.exec_module(extension)


class ScheduledPublisherTests(unittest.TestCase):
    def setUp(self):
        parent = ROOT / '.private' / 'scheduler-tests'
        parent.mkdir(parents=True, exist_ok=True)
        self.temp = tempfile.TemporaryDirectory(dir=parent)
        self.domain = Path(self.temp.name).resolve()
        assert self.domain.is_relative_to(parent.resolve())
        self.root = self.domain / '.private' / 'editorial-schedule'
        self.root.mkdir(parents=True)
        self.public = self.domain / 'public_html'
        self.public.mkdir()
        (self.public / 'index.html').write_text('old edition', encoding='utf-8')
        (self.public / 'host-managed.txt').write_text('preserve me', encoding='utf-8')
        baseline = {'index.html': publisher.digest(self.public / 'index.html')}
        changes = {'index.html': b'new edition', 'blog/example/index.html': b'article'}
        hashes = {name: hashlib.sha256(data).hexdigest() for name, data in changes.items()}
        archive = self.root / '20261123.tar.gz'
        with tarfile.open(archive, 'w:gz') as bundle:
            for name, data in changes.items():
                member = tarfile.TarInfo(name)
                member.size = len(data)
                bundle.addfile(member, io.BytesIO(data))
        self.release = {'id': '20261123', 'publish_at': '2026-11-23T09:00:00+01:00', 'slug': 'example', 'archive': archive.name, 'archive_sha256': publisher.digest(archive), 'changed': hashes, 'files': hashes}
        self.plan = {'version': 1, 'enabled': True, 'origin': 'https://oraculoluzrey.com', 'baseline': baseline, 'releases': [self.release]}
        self.save_plan()
        self.due = datetime(2026, 11, 23, 8, tzinfo=timezone.utc)
        self.probes = 0

    def tearDown(self):
        self.temp.cleanup()

    def save_plan(self):
        publisher.save_json(self.root / 'plan.json', self.plan)

    def probe(self, _plan, release):
        self.probes += 1
        publisher.verify_tree(self.public, release['files'])

    def test_no_early_publication_and_check_is_read_only(self):
        before = datetime(2026, 11, 23, 7, 59, 59, tzinfo=timezone.utc)
        self.assertEqual(publisher.publish_due(self.root, before, probe=self.probe)['status'], 'waiting')
        self.assertEqual(publisher.publish_due(self.root, self.due, check_only=True)['status'], 'ready')
        self.assertFalse((self.public / 'blog/example').exists())
        self.assertEqual(self.probes, 0)

    def test_publication_preserves_backup_and_host_files_and_is_idempotent(self):
        self.assertEqual(publisher.publish_due(self.root, self.due, probe=self.probe)['status'], 'complete')
        self.assertEqual((self.public / 'host-managed.txt').read_text(), 'preserve me')
        backups = list((self.root / 'runs').glob('*/previous-public_html/index.html'))
        self.assertEqual(len(backups), 1)
        self.assertEqual(backups[0].read_text(), 'old edition')
        publisher.publish_due(self.root, self.due, probe=self.probe)
        self.assertEqual(self.probes, 1)

    def test_external_changes_and_corrupt_archives_stop_before_switch(self):
        (self.public / 'index.html').write_text('a newer manual deployment')
        with self.assertRaisesRegex(RuntimeError, 'Site changed'):
            publisher.publish_due(self.root, self.due, probe=self.probe)
        self.assertEqual((self.public / 'index.html').read_text(), 'a newer manual deployment')
        (self.public / 'index.html').write_text('old edition')
        (self.root / self.release['archive']).write_bytes(b'corrupt')
        with self.assertRaisesRegex(RuntimeError, 'package checksum'):
            publisher.publish_due(self.root, self.due, probe=self.probe)
        self.assertFalse((self.root / 'runs').exists())

    def test_failed_https_probe_rolls_back_and_limits_retries(self):
        def fail(_plan, _release):
            raise RuntimeError('simulated HTTPS failure')
        for _ in range(3):
            with self.assertRaisesRegex(RuntimeError, 'simulated HTTPS failure'):
                publisher.publish_due(self.root, self.due, probe=fail)
            self.assertEqual((self.public / 'index.html').read_text(), 'old edition')
            self.assertFalse((self.root / 'pending.json').exists())
        with self.assertRaisesRegex(RuntimeError, 'Three unsuccessful'):
            publisher.publish_due(self.root, self.due, probe=fail)

    def test_interrupted_switch_restores_missing_document_root(self):
        attempt = self.root / 'runs/20261123-aaaaaaaaaaaa'
        attempt.mkdir(parents=True)
        self.public.rename(attempt / 'previous-public_html')
        publisher.save_json(self.root / 'pending.json', {'release': '20261123', 'attempt': attempt.name})
        before = datetime(2026, 11, 22, tzinfo=timezone.utc)
        self.assertEqual(publisher.publish_due(self.root, before, probe=self.probe)['status'], 'waiting')
        self.assertEqual((self.public / 'index.html').read_text(), 'old edition')

    def test_interrupted_after_switch_finalizes_once(self):
        publisher.publish_due(self.root, self.due, probe=self.probe)
        attempt = next((self.root / 'runs').iterdir())
        publisher.save_json(self.root / 'state.json', {'completed': [], 'attempts': {'20261123': 1}})
        publisher.save_json(self.root / 'pending.json', {'release': '20261123', 'attempt': attempt.name})
        self.assertEqual(publisher.publish_due(self.root, self.due, probe=self.probe)['completed'], ['20261123'])
        self.assertEqual(len(list((self.root / 'runs').iterdir())), 1)

    def test_unsafe_paths_and_naive_dates_are_rejected(self):
        for name in ['../private-key', '/etc/passwd', '.env', 'folder\\file']:
            with self.assertRaises(ValueError):
                publisher.safe_file(self.public, name)
        self.release['publish_at'] = '2026-11-23T09:00:00'
        self.save_plan()
        with self.assertRaisesRegex(RuntimeError, 'time zone'):
            publisher.publish_due(self.root, self.due, probe=self.probe)

    def test_paused_plan_never_publishes(self):
        self.plan['enabled'] = False
        self.save_plan()
        self.assertEqual(publisher.publish_due(self.root, self.due, probe=self.probe)['status'], 'paused')
        self.assertFalse((self.public / 'blog').exists())

    def prepare_extension(self):
        stage = self.root / 'updates/20261117-090000Z'
        stage.mkdir(parents=True)
        changed = {'index.html': b'next edition', 'blog/second/index.html': b'second article'}
        hashes = {name: hashlib.sha256(data).hexdigest() for name, data in changed.items()}
        archive = self.root / '20261130.tar.gz'
        with tarfile.open(archive, 'w:gz') as bundle:
            for name, data in changed.items():
                info = tarfile.TarInfo(name)
                info.size = len(data)
                bundle.addfile(info, io.BytesIO(data))
        next_release = {'id': '20261130', 'publish_at': '2026-11-30T09:00:00+01:00', 'slug': 'second', 'archive': archive.name, 'archive_sha256': publisher.digest(archive), 'changed': hashes, 'files': {**self.release['files'], **hashes}}
        next_plan = copy.deepcopy(self.plan)
        next_plan['releases'].append(next_release)
        publisher.save_json(stage / 'plan.json', next_plan)
        return stage, next_plan

    def test_extension_preserves_already_published_state_and_waits_for_new_date(self):
        publisher.publish_due(self.root, self.due, probe=self.probe)
        before_state = (self.root / 'state.json').read_bytes()
        stage, _ = self.prepare_extension()
        result = extension.apply_extension(publisher, self.root, stage, self.due)
        self.assertEqual(result['total'], 2)
        self.assertEqual((self.root / 'state.json').read_bytes(), before_state)
        self.assertEqual(publisher.read_json(stage / 'before-plan.json'), self.plan)
        self.assertEqual(publisher.publish_due(self.root, self.due, probe=self.probe)['status'], 'waiting')
        later = datetime(2026, 11, 30, 8, tzinfo=timezone.utc)
        self.assertEqual(publisher.publish_due(self.root, later, probe=self.probe)['completed'], ['20261123', '20261130'])
        self.assertEqual(self.probes, 2)

    def test_extension_rejects_changes_to_previous_editions_or_corrupt_addition(self):
        stage, next_plan = self.prepare_extension()
        next_plan['releases'][0]['slug'] = 'edited-old-article'
        publisher.save_json(stage / 'plan.json', next_plan)
        with self.assertRaisesRegex(RuntimeError, 'preserve every existing'):
            extension.apply_extension(publisher, self.root, stage, self.due)
        next_plan['releases'][0]['slug'] = self.release['slug']
        publisher.save_json(stage / 'plan.json', next_plan)
        (self.root / '20261130.tar.gz').write_bytes(b'corrupt')
        with self.assertRaisesRegex(RuntimeError, 'package checksum'):
            extension.apply_extension(publisher, self.root, stage, self.due)
        self.assertEqual(publisher.load_plan(self.root), self.plan)


if __name__ == '__main__':
    unittest.main()
