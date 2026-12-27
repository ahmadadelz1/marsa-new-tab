// Makes dist/developer (fixed ID, for loading from a folder) and dist/store (for the Web Store, which assigns its own ID).
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
const root = path.join(import.meta.dirname, '..'), dist = path.join(root, 'dist');
fs.rmSync(dist, { recursive: true, force: true });
const id = /CLIENT_ID = '([^']*)'/.exec(fs.readFileSync(path.join(root, 'extension/config.js'), 'utf8'))[1];
for (const kind of ['developer', 'store']) {
  const dir = path.join(dist, kind);
  fs.cpSync(path.join(root, 'extension'), dir, { recursive: true });
  if (kind === 'store') {
    const f = path.join(dir, 'manifest.json'), m = JSON.parse(fs.readFileSync(f));
    delete m.key;
    if (!id) m.permissions = m.permissions.filter((p) => p !== 'identity'); // don't ask for sign-in before it works
    fs.writeFileSync(f, JSON.stringify(m, null, 2)); fs.rmSync(path.join(dir, 'README.txt'));
  }
  execFileSync('python3', ['-c', 'import shutil,sys;shutil.make_archive(sys.argv[1],"zip",sys.argv[1])', dir]);
}
console.log(id ? 'Google sign-in is on.' : 'No Google client ID yet: the store package leaves sign-in out.');
