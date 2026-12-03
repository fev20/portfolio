"""Check the downloadable RRIP report builder and its published inputs."""
import json
import re
import shutil
import stat
import subprocess
import sys
import tempfile
from html.parser import HTMLParser
from pathlib import Path, PurePosixPath
from zipfile import ZipFile


ROOT = Path(__file__).resolve().parents[1] / 'client/public/rrip-reproduction'
PREFIX = 'RRIP_Reproduction/'


class ReportParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.scripts = []
        self.active = False

    def handle_starttag(self, tag, attrs):
        if tag == 'script':
            if dict(attrs).get('src') == '../tool-ui/nav.js':
                return
            self.scripts.append([dict(attrs).get('id'), ''])
            self.active = True

    def handle_endtag(self, tag):
        if tag == 'script':
            self.active = False

    def handle_data(self, data):
        if self.active:
            self.scripts[-1][1] += data


def parse_report(html):
    parser = ReportParser()
    parser.feed(html)
    assert [name for name, _ in parser.scripts] == ['evidence', None]
    return json.loads(parser.scripts[0][1]), parser.scripts[1][1].strip()


def build(folder, *, success):
    completed = subprocess.run([sys.executable, '-I', 'build_report.py'], cwd=folder,
                               capture_output=True, timeout=15, check=False)
    assert (completed.returncode == 0) == success, 'Unexpected offline builder result'


def main():
    with ZipFile(ROOT / 'RRIP_Reproduction_Source.zip') as archive, tempfile.TemporaryDirectory() as name:
        entries = archive.infolist()
        assert len(entries) <= 100 and sum(item.file_size for item in entries) <= 16 * 1024**2
        seen = set()
        for item in entries:
            path = PurePosixPath(item.filename)
            assert item.filename.startswith(PREFIX) and not path.is_absolute()
            assert not re.search(r'[\\:\x00-\x1f]', item.filename)
            assert '..' not in path.parts and not stat.S_ISLNK(item.external_attr >> 16)
            assert not any(part.startswith('.') for part in path.parts)
            assert path.as_posix().casefold() not in seen
            seen.add(path.as_posix().casefold())
        assert archive.testzip() is None

        folder = Path(name)
        for filename in ('build_report.py', 'report.template.html', 'results/evidence.json', 'results/scan_resistance.png'):
            target = folder / filename
            target.parent.mkdir(exist_ok=True)
            with archive.open(PREFIX + filename) as src, target.open('wb') as dst:
                shutil.copyfileobj(src, dst)
        output = folder / 'RRIP_Reproduction.html'
        build(folder, success=True)
        original = parse_report(archive.read(PREFIX + output.name).decode())
        assert parse_report(output.read_text(encoding='utf-8')) == original
        assert parse_report((ROOT / 'index.html').read_text(encoding='utf-8')) == original
        assert '../tool-ui/' not in output.read_text(encoding='utf-8')
        assert 'https://miel02.site/tools/' in output.read_text(encoding='utf-8')

        fixture = folder / 'results/evidence.json'
        data = json.loads(fixture.read_bytes())
        label = 'cache A <sample> & literal </script>'
        data['figure'][0]['access'] = label
        fixture.write_text(json.dumps(data), encoding='utf-8')
        build(folder, success=True)
        embedded, _ = parse_report(output.read_text(encoding='utf-8'))
        assert embedded['figure'][0]['access'] == label
        fixture.write_bytes(b' ' * (8 * 1024**2 + 1))
        build(folder, success=False)

    print('RRIP archive, generated and published reports, literal labels and input limit passed.')


if __name__ == '__main__':
    main()
