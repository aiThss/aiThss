import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 4321);

async function buildPreviewHtml() {
  const config = JSON.parse(await fs.readFile(path.join(__dirname, 'config.json'), 'utf8'));
  const projects = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);

  const cardBlock = (mode) => `
    <div class="gh-readme gh-${mode}">
      <div class="gh-topbar">
        <span class="gh-path">${config.username} / <strong>README.md</strong></span>
        <span class="gh-badge">${mode === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
      </div>
      <div class="gh-body">
        <p class="row"><img src="/profile/cards/header-${mode}.svg" alt="Header" style="width:100%"></p>
        <p class="row"><img src="/profile/cards/about-${mode}.svg" alt="About" style="width:100%"></p>
        <p class="row"><img src="/profile/cards/stack-${mode}.svg" alt="Stack" style="width:100%"></p>
        <p class="row pair">
          <img src="/profile/cards/stats-${mode}.svg" alt="Stats" style="width:49%">
          <img src="/profile/cards/languages-${mode}.svg" alt="Languages" style="width:49%">
        </p>
        <p class="row"><img src="/profile/cards/streak-${mode}.svg" alt="Streak" style="width:100%"></p>
        <p class="row"><img src="/profile/cards/projects-header-${mode}.svg" alt="Projects" style="width:100%"></p>
        <p class="row pair">
          <a href="${projects[0]?.url || '#'}" target="_blank" rel="noreferrer"><img src="/profile/cards/project-1-${mode}.svg" alt="${projects[0]?.name || ''}"></a>
          <a href="${projects[1]?.url || '#'}" target="_blank" rel="noreferrer"><img src="/profile/cards/project-2-${mode}.svg" alt="${projects[1]?.name || ''}"></a>
        </p>
        <p class="row pair">
          <a href="${projects[2]?.url || '#'}" target="_blank" rel="noreferrer"><img src="/profile/cards/project-3-${mode}.svg" alt="${projects[2]?.name || ''}"></a>
          <a href="${projects[3]?.url || '#'}" target="_blank" rel="noreferrer"><img src="/profile/cards/project-4-${mode}.svg" alt="${projects[3]?.name || ''}"></a>
        </p>
        <p class="row quad">
          ${links
            .map(
              (l, i) =>
                `<a href="${l.url}" target="_blank" rel="noreferrer"><img src="/profile/cards/link-${i + 1}-${mode}.svg" alt="${l.label}"></a>`
            )
            .join('')}
        </p>
        <p class="row"><img src="/profile/cards/footer-${mode}.svg" alt="Footer" style="width:100%"></p>
      </div>
    </div>
  `;

  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${config.username} — GitHub Profile Preview</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px 16px 64px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #0d1117;
      color: #e6edf3;
      transition: background 0.2s ease, color 0.2s ease;
    }
    body[data-view="light"] {
      background: #f6f8fa;
      color: #1f2328;
    }
    .toolbar {
      max-width: 900px;
      margin: 0 auto 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .toolbar h1 { font-size: 16px; margin: 0; font-weight: 600; }
    .btns { display: flex; gap: 8px; }
    button {
      border: 1px solid #30363d;
      background: #161b22;
      color: #e6edf3;
      padding: 7px 14px;
      border-radius: 8px;
      font-size: 13px;
      cursor: pointer;
    }
    body[data-view="light"] button {
      border-color: #d0d7de;
      background: #ffffff;
      color: #1f2328;
    }
    button.active {
      border-color: #e1141a;
      background: #e1141a;
      color: #ffffff;
    }
    .stage {
      display: flex;
      justify-content: center;
      gap: 24px;
      flex-wrap: wrap;
    }
    .gh-readme {
      width: 100%;
      max-width: 896px;
      border-radius: 12px;
      overflow: hidden;
    }
    .gh-dark {
      background: #0d1117;
      border: 1px solid #30363d;
      color: #e6edf3;
    }
    .gh-light {
      background: #ffffff;
      border: 1px solid #d0d7de;
      color: #1f2328;
    }
    .gh-topbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 18px;
      font-size: 13px;
      border-bottom: 1px solid rgba(127,127,127,0.2);
    }
    .gh-badge {
      font-size: 11px;
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid rgba(127,127,127,0.35);
    }
    .gh-body {
      padding: 20px 24px 24px;
    }
    .row {
      margin: 0 0 12px;
      display: flex;
      justify-content: center;
      gap: 1.8%;
    }
    .row:last-child { margin-bottom: 0; }
    .row img { display: block; height: auto; border-radius: 10px; }
    .row.pair > a, .row.pair > img { width: 49.1%; }
    .row.pair > a img { width: 100%; }
    .row.quad { gap: 2%; }
    .row.quad > a { width: 23.5%; }
    .row.quad > a img { width: 100%; }
    body[data-view="dark"] .gh-light { display: none; }
    body[data-view="light"] .gh-dark { display: none; }
    body[data-view="both"] .gh-readme { max-width: 680px; }
  </style>
</head>
<body data-view="dark">
  <div class="toolbar">
    <h1>GitHub Profile README Preview · ${config.username}</h1>
    <div class="btns">
      <button id="btn-dark" class="active" onclick="setView('dark')">Dark Mode</button>
      <button id="btn-light" onclick="setView('light')">Light Mode</button>
      <button id="btn-both" onclick="setView('both')">Side by Side</button>
    </div>
  </div>
  <div class="stage">
    ${cardBlock('dark')}
    ${cardBlock('light')}
  </div>
  <script>
    function setView(v) {
      document.body.dataset.view = v;
      for (const id of ['dark', 'light', 'both']) {
        document.getElementById('btn-' + id).classList.toggle('active', id === v);
      }
    }
  </script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
    if (reqUrl.pathname === '/' || reqUrl.pathname === '/index.html') {
      const html = await buildPreviewHtml();
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(html);
      return;
    }

    const rel = path.normalize(reqUrl.pathname).replace(/^(\.\.[/\\])+/, '');
    const filePath = path.join(ROOT, rel);
    if (!filePath.startsWith(ROOT)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    const buf = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const mime =
      ext === '.svg'
        ? 'image/svg+xml'
        : ext === '.jpg' || ext === '.jpeg'
          ? 'image/jpeg'
          : ext === '.png'
            ? 'image/png'
            : 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-store' });
    res.end(buf);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Preview server running at http://127.0.0.1:${PORT}`);
});
