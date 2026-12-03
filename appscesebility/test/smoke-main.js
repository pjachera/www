// Uruchom: xvfb-run npx electron test/smoke-main.js  – klika po UI i robi zrzuty do /tmp/aps_*.png
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
require('../main.js');
const errors = [];
app.on('browser-window-created', (_e, win) => {
  win.webContents.on('console-message', (_ev, level, message) => { if (level >= 2) errors.push(message); });
  win.webContents.once('did-finish-load', async () => {
    const wc = win.webContents;
    const js = (c) => wc.executeJavaScript(c);
    const shot = async (n) => { await new Promise(r => setTimeout(r, 700)); fs.writeFileSync(`/tmp/aps_${n}.png`, (await wc.capturePage()).toPNG()); };
    try {
      await shot('1home');
      await js(`document.querySelector('[data-theme-btn="kominek"]').click(); document.querySelector('[data-size-btn="bardzo"]').click();`);
      await shot('2dark');
      await js(`document.querySelector('[data-theme-btn="kawa"]').click(); document.querySelector('[data-size-btn="duzy"]').click();`);
      await js(`[...document.querySelectorAll('.tile')].find(t=>t.textContent.includes('Pasjans')).click()`);
      await shot('3game');
      // grając podpowiedziami przez UI-owy silnik
      const r = await js(`(()=>{const S=Solitaire; let n=0; for(let k=0;k<40;k++){const h=S.hint(game); if(!h)break; h.draw?S.draw(game):S.doMove(game,h.from,h.to); n++;} renderGame(); document.getElementById('hintBtn').click(); return n + ' ruchów, karty na stole: ' + document.querySelectorAll('.card').length;})()`);
      console.log('GAME', r);
      await shot('4game2');
      await js(`document.getElementById('undoBtn').click()`);
      await js(`goHome(); document.getElementById('addBtn').click(); document.getElementById('mName').value='Onet'; document.getElementById('mUrl').value='onet.pl'; document.getElementById('modalForm').requestSubmit();`);
      console.log('TILES', await js(`[...document.querySelectorAll('.tile .nm')].map(e=>e.textContent).join(',')`));
      console.log('URLTEST', await js(`[normalizeUrl('24tp.pl'), normalizeUrl('pogoda zakopane'), normalizeUrl('https://x.pl/a b'), normalizeUrl('ala')].join(' | ')`));
      await js(`document.getElementById('q').value='pogoda zakopane'; document.getElementById('searchForm').requestSubmit();`);
      await new Promise(r => setTimeout(r, 4000));
      await shot('5browser');
      console.log('VIEWS', await js(`document.querySelectorAll('webview').length + ' ' + document.querySelector('webview').getURL()`));
      await js(`goHome()`);
      await shot('6home2');
    } catch (e) { console.log('SMOKE ERROR', e); }
    console.log('CONSOLE ERRORS', JSON.stringify(errors));
    app.exit(0);
  });
});
