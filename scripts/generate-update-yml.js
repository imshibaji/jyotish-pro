// Generates latest.yml / latest-mac.yml / latest-linux.yml in release/ if electron-builder skipped it
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const platform = process.argv[2] || '';
const releaseDir = path.resolve(__dirname, '..', 'release');
const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'package.json'), 'utf8'));
const version = pkg.version;

if (!fs.existsSync(releaseDir)) {
  console.log('[generate-update-yml] No release/ directory found.');
  process.exit(0);
}

const files = fs.readdirSync(releaseDir);

function fileMeta(filename) {
  const full = path.join(releaseDir, filename);
  const buf = fs.readFileSync(full);
  const sha512 = crypto.createHash('sha512').update(buf).digest('base64');
  return { url: filename, sha512, size: buf.length };
}

function writeYml(ymlName, primary, extras = []) {
  const target = path.join(releaseDir, ymlName);
  if (fs.existsSync(target)) {
    console.log(`[generate-update-yml] ${ymlName} already exists.`);
    return;
  }
  const all = [primary, ...extras];
  const lines = [
    `version: ${version}`,
    'files:',
    ...all.flatMap((f) => [
      `  - url: ${f.url}`,
      `    sha512: ${f.sha512}`,
      `    size: ${f.size}`,
    ]),
    `path: ${primary.url}`,
    `sha512: ${primary.sha512}`,
    `releaseDate: '${new Date().toISOString()}'`,
    '',
  ];
  fs.writeFileSync(target, lines.join('\n'), 'utf8');
  console.log(`[generate-update-yml] Generated ${ymlName} for ${primary.url}`);
}

if (platform === 'mac' || process.platform === 'darwin') {
  const zipFile = files.find((f) => /-mac\.zip$/i.test(f));
  const dmgFile = files.find((f) => /\.dmg$/i.test(f));
  if (zipFile) {
    writeYml('latest-mac.yml', fileMeta(zipFile), dmgFile ? [fileMeta(dmgFile)] : []);
  }
} else if (platform === 'win' || process.platform === 'win32') {
  const exeFile = files.find((f) => /Setup.*\.exe$/i.test(f)) || files.find((f) => /\.exe$/i.test(f));
  if (exeFile) {
    writeYml('latest.yml', fileMeta(exeFile));
  }
} else if (platform === 'linux' || process.platform === 'linux') {
  const appImg = files.find((f) => /\.AppImage$/i.test(f));
  if (appImg) {
    writeYml('latest-linux.yml', fileMeta(appImg));
  }
}
