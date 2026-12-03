const { app, BrowserWindow, session, Menu, shell } = require('electron');
const path = require('path');

const PARTITION = 'persist:strony';
const okUrl = (u) => { try { return ['http:', 'https:'].includes(new URL(u).protocol); } catch { return false; } };

function createWindow() {
  const win = new BrowserWindow({
    width: 1300, height: 900, minWidth: 900, minHeight: 650,
    title: 'appscesebility',
    backgroundColor: '#f6eedf',
    webPreferences: { webviewTag: true, contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
  // Główne okno nie może odejść od launchera.
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  // Zabezpieczenie <webview>: bez Node, tylko http/https, stała pamięć sesji.
  win.webContents.on('will-attach-webview', (e, prefs, params) => {
    delete prefs.preload;
    prefs.nodeIntegration = false;
    prefs.contextIsolation = true;
    params.partition = PARTITION;
    if (!okUrl(params.src)) e.preventDefault();
  });
}

app.on('web-contents-created', (_e, contents) => {
  if (contents.getType() !== 'webview') return;
  // Wyskakujące okienka otwieramy w tym samym widoku.
  contents.setWindowOpenHandler(({ url }) => {
    if (okUrl(url)) contents.loadURL(url);
    return { action: 'deny' };
  });
  contents.on('will-navigate', (e, url) => { if (!okUrl(url)) e.preventDefault(); });
  // Esc wraca do launchera nawet gdy kursor jest w stronie.
  contents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'Escape' && contents.hostWebContents) {
      contents.hostWebContents.executeJavaScript('window.goHome && window.goHome()').catch(() => {});
    }
  });
});

app.whenReady().then(() => {
  const ses = session.fromPartition(PARTITION);
  ses.setUserAgent(ses.getUserAgent().replace(/\s(Electron|appscesebility)\/\S+/g, ''));
  ses.setPermissionRequestHandler((_wc, perm, cb) => cb(['fullscreen', 'clipboard-sanitized-write'].includes(perm)));
  const isMac = process.platform === 'darwin';
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(isMac ? [{ role: 'appMenu' }] : []),
    { role: 'editMenu', label: 'Edycja' },
    { role: 'viewMenu', label: 'Widok' },
    { role: 'windowMenu', label: 'Okno' }
  ]));
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
