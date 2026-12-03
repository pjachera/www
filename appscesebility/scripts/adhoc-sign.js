// Podpis ad-hoc (bez konta Apple), żeby na Macach z Apple Silicon aplikacja nie była "uszkodzona".
const { execSync } = require('child_process');
const path = require('path');
exports.default = async function (context) {
  if (context.electronPlatformName !== 'darwin' || process.platform !== 'darwin') return;
  const app = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`);
  console.log('ad-hoc signing', app);
  execSync(`codesign --force --deep --sign - "${app}"`, { stdio: 'inherit' });
};
