// =====================================================================
//  server/bugConfig.js — Backend-Only GitHub Bug Reporter Configuration
//  Set `githubIssueToken` here (or via JYOTISH_GITHUB_TOKEN env var)
//  before building/deploying. Never expose tokens in src/ frontend files.
// =====================================================================
module.exports = {
  githubOwner: 'imshibaji',
  githubRepo: 'jyotish-pro',
  githubIssueToken: process.env.JYOTISH_GITHUB_TOKEN || '',
};
