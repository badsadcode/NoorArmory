/** Pictures for the library and the attachment picker: npm run thumbs [name parts, separated by commas]. Uses the bench page; writes public/thumbs/*.webp and build/icon.png */
const path = require('path'), fs = require('fs'), root = path.join(__dirname, '..');
if (!process.versions.electron) {
  const { spawnSync } = require('child_process'), v = spawnSync(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js'), 'build', '--outDir', 'dist-lab', '--logLevel', 'warn'], { cwd: root, stdio: 'inherit', env: { ...process.env, ARMORY_LAB: '1' } }); if (v.status) process.exit(v.status);
  process.exit(spawnSync(require('electron'), [__filename, process.argv[2] ?? ''], { cwd: root, stdio: 'inherit' }).status ?? 1);
}
const { app, BrowserWindow, protocol, net } = require('electron'), { pathToFileURL } = require('url'), only = process.argv[process.argv.length - 1].endsWith('.cjs') ? '' : process.argv[process.argv.length - 1];
app.setPath('userData', path.join(app.getPath('temp'), 'noorarmory-thumbs'));
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
app.whenReady().then(async () => {
  protocol.handle('app', r => net.fetch(pathToFileURL(path.join(root, 'dist-lab', decodeURIComponent(new URL(r.url).pathname))).toString()));
  const w = new BrowserWindow({ show: false, webPreferences: { backgroundThrottling: false } }); await w.loadURL('app://lab/lab.html'); const js = s => w.webContents.executeJavaScript(s), out = path.join(root, 'public/thumbs'); fs.mkdirSync(out, { recursive: true });
  const put = (f, url) => fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')), list = await js('thumbList()'); let n = 0;
  for (const t of list) { if (only && !only.split(',').some(x => t.file.includes(x))) continue; put(path.join(out, t.file + '.webp'), await js(`thumb(${JSON.stringify(t)})`)); n++; }
  if (!only || only === 'icon') put(path.join(root, 'build/icon.png'), await js('icon()'));
  console.log(n + ' pictures'); app.exit(0);
}).catch(e => { console.error(e); app.exit(1); });
