// Runs the suites side by side. CH = path to a Chromium binary.
import fs from 'fs'; import path from 'path'; import { spawn } from 'child_process';
const here = import.meta.dirname, granted = path.join(here, '.granted');
fs.rmSync(granted, { recursive: true, force: true });
fs.cpSync(path.join(here, '../extension'), granted, { recursive: true });
const f = path.join(granted, 'manifest.json'), m = JSON.parse(fs.readFileSync(f));
m.host_permissions = m.optional_host_permissions; delete m.optional_host_permissions;
m.permissions.push(...m.optional_permissions); delete m.optional_permissions; fs.writeFileSync(f, JSON.stringify(m)); // tests can't click the browser's own prompt
fs.writeFileSync(path.join(granted, 'config.js'), "export const GOOGLE_CLIENT_ID = 'test.apps.googleusercontent.com';\n");
fs.mkdirSync(path.join(here, 'shots'), { recursive: true });
const codes = await Promise.all(['core.mjs', 'detect-and-folder.mjs', 'features.mjs', 'update.mjs', 'welcome.mjs', 'infinity.mjs', 'tasks.mjs', 'drag.mjs', 'search.mjs', 'checks.mjs'].map((t) => new Promise((done) => {
  let out = ''; const p = spawn('node', [t], { cwd: here }); p.stdout.on('data', (d) => out += d); p.stderr.on('data', (d) => out += d);
  p.on('close', () => { console.log(`== ${t}\n${out.split('\n').filter((l) => !l.startsWith('PASS')).join('\n')}`); done(/ALL PASSED/.test(out) ? 0 : 1); });
})));
process.exit(Math.max(...codes));
