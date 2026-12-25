"""Package only the verified production output, with per-file SHA-256 checksums."""
import hashlib
import json
import tarfile
from datetime import datetime, timezone
from pathlib import Path

root = Path(__file__).resolve().parents[1]
dist = root / 'dist'
stamp = datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%SZ')
destination = root / '.private' / 'releases' / stamp
destination.mkdir(parents=True, exist_ok=False)
files = sorted(path for path in dist.rglob('*') if path.is_file())
assert files and (dist / '.htaccess').exists() and (dist / 'measurement.json').exists()
assert (dist / 'googlebd6b0c02d613da0b.html').read_bytes() == (root / 'public' / 'googlebd6b0c02d613da0b.html').read_bytes()
checksums = {}
for path in files:
    relative = path.relative_to(dist).as_posix()
    assert not path.is_symlink() and '\n' not in relative and '\r' not in relative
    assert not any(part.startswith('.') and part != '.htaccess' for part in path.relative_to(dist).parts)
    with path.open('rb') as stream:
        checksums[relative] = hashlib.file_digest(stream, 'sha256').hexdigest()

archive = destination / 'site.tar.gz'
def public_permissions(info):
    info.uid = info.gid = 0
    info.uname = info.gname = ''
    info.mode = 0o755 if info.isdir() else 0o644
    return info

with tarfile.open(archive, 'w:gz') as bundle:
    for path in sorted(dist.rglob('*')):
        assert not path.is_symlink()
        bundle.add(path, arcname=path.relative_to(dist).as_posix(), recursive=False, filter=public_permissions)
with tarfile.open(archive) as bundle:
    assert len([item for item in bundle.getmembers() if item.isfile()]) == len(files)
with archive.open('rb') as stream:
    sha256 = hashlib.file_digest(stream, 'sha256').hexdigest()
(destination / 'checksums.txt').write_text(''.join(f'{digest}  {name}\n' for name, digest in checksums.items()), encoding='utf-8', newline='\n')
report = {'timestamp': stamp, 'archive': str(archive), 'sha256': sha256, 'bytes': archive.stat().st_size, 'files': checksums}
(destination / 'manifest.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
(root / '.private' / 'publication' / 'release.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps({'release': str(archive), 'sha256': sha256, 'bytes': report['bytes'], 'files': len(files)}))
