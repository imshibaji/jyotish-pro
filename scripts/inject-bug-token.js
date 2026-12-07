// Injects JYOTISH_GITHUB_TOKEN from CI environment (GitHub Actions Secrets/Vars)
// into server/bugConfig.js right before electron-builder packages the app.
const fs = require('fs');
const path = require('path');

const token = String(process.env.JYOTISH_GITHUB_TOKEN || '').trim();
const cfgPath = path.resolve(__dirname, '..', 'server', 'bugConfig.js');

if (!token) {
  console.log('[inject-bug-token] No JYOTISH_GITHUB_TOKEN set; using default fallback.');
  process.exit(0);
}

const content = `// Auto-injected during CI build from JYOTISH_GITHUB_TOKEN
module.exports = {
  githubOwner: 'imshibaji',
  githubRepo: 'jyotish-pro',
  githubIssueToken: process.env.JYOTISH_GITHUB_TOKEN || ${JSON.stringify(token)},
};
`;

fs.writeFileSync(cfgPath, content, 'utf8');
console.log('[inject-bug-token] Injected JYOTISH_GITHUB_TOKEN into server/bugConfig.js for build.');
