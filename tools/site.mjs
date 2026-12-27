// Makes docs/privacy.html from PRIVACY.md, so the two never differ.
import fs from 'fs'; import path from 'path';
const root = path.join(import.meta.dirname, '..');
const inline = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`(.+?)`/g, '<code>$1</code>').replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>');
const body = fs.readFileSync(path.join(root, 'PRIVACY.md'), 'utf8').trim().split(/\n\n+/).map((b) => b.startsWith('# ') ? `<h1>${inline(b.slice(2))}</h1>` : `<p>${inline(b)}</p>`).join('\n');
fs.writeFileSync(path.join(root, 'docs/privacy.html'), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Privacy policy | Marsa New Tab</title>
<link rel="icon" href="icon.png"><link rel="stylesheet" href="site.css">
</head>
<body>
<header><a href="./"><img src="icon.png" alt="">Marsa New Tab</a><a href="./">Home</a></header>
<main class="legal">
${body}
</main>
<footer><a href="./">Marsa New Tab</a></footer>
</body>
</html>
`);
