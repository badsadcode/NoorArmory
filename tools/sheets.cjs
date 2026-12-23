/**
 * Contact sheets for looking at the catalogue: node tools/sheets.cjs <jobs.json|all>
 * A job is { file, shots, cols, w, h }; see Shot in src/lab.ts. Builds the bench page first, into dist-lab.
 */
const path = require('path'), fs = require('fs'), root = path.join(__dirname, '..');
if (!process.versions.electron) {
  const { spawnSync } = require('child_process'), arg = process.argv[2] ?? 'all';
  const v = spawnSync(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js'), 'build', '--outDir', 'dist-lab', '--logLevel', 'warn'], { cwd: root, stdio: 'inherit', env: { ...process.env, ARMORY_LAB: '1' } }); if (v.status) process.exit(v.status);
  process.exit(spawnSync(require('electron'), [__filename, arg], { cwd: root, stdio: 'inherit' }).status ?? 1);
}
const { app, BrowserWindow, protocol, net } = require('electron'), { pathToFileURL } = require('url');
const arg = process.argv[process.argv.length - 1];
app.setPath('userData', path.join(app.getPath('temp'), 'noorarmory-sheets'));
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
app.whenReady().then(async () => {
  protocol.handle('app', r => net.fetch(pathToFileURL(path.join(root, 'dist-lab', decodeURIComponent(new URL(r.url).pathname))).toString()));
  const w = new BrowserWindow({ show: false, webPreferences: { backgroundThrottling: false } }); w.webContents.on('console-message', e => { if (e.level === 'error') console.log('PAGE', e.message); });
  await w.loadURL('app://lab/lab.html'); const js = s => w.webContents.executeJavaScript(s);
  let jobs; if (arg === 'all') { const list = await js('({w:Object.values(WEAPONS).flatMap(d=>Object.keys(d.styles).map(s=>({type:d.id,style:s,family:d.family}))),a:Object.keys(ATTACHMENTS)})'), fam = [...new Set(list.w.map(x => x.family))]; jobs = fam.map(f => ({ file: `sheets/${f.toLowerCase().replace(/\W+/g, '-')}.png`, shots: list.w.filter(x => x.family === f), cols: 2, w: 900, h: 330 })); } else jobs = JSON.parse(fs.readFileSync(arg, 'utf8'));
  for (const j of jobs) { const r = await js(`sheet(${JSON.stringify(j.shots)},${j.cols ?? 1},${j.w ?? 1200},${j.h ?? 600})`); const f = path.resolve(root, j.file); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(r.url.split(',')[1], 'base64')); console.log(j.file + '\n  ' + r.info.join('\n  ')); }
  app.exit(0);
}).catch(e => { console.error(e); app.exit(1); });
