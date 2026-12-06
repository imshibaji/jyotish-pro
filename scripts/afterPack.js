const { execSync } = require('child_process');
const path = require('path');

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'darwin') return;
  // Skip ad-hoc signing if an official Apple Developer certificate is configured
  if (process.env.CSC_LINK) return;

  const appName = context.packager.appInfo.productFilename;
  const appPath = path.join(context.appOutDir, `${appName}.app`);
  console.log(`[afterPack] Applying ad-hoc codesign to ${appPath}`);
  try {
    execSync(`codesign --force --deep --sign - "${appPath}"`, { stdio: 'inherit' });
  } catch (err) {
    console.warn('[afterPack] Ad-hoc codesign warning:', err.message);
  }
};
