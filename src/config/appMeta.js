/**
 * Application Ownership, Developer Attribution & Version Metadata.
 * Edit these values directly in code to update the Footer and branding.
 * See DEVELOPER_GUIDE.md for full customization instructions.
 */
export const APP_META = {
  appName: 'Jyotish Pro',
  // Automatically synced from package.json during Vite build; fallback '1.0.0'
  // eslint-disable-next-line no-undef
  version: typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.104',
  developerName: 'Shibaji Debnath',
  websiteUrl: 'https://shibajidebnath.com',
  websiteLabel: 'shibajidebnath.com',
  poweredBy: 'Swiss Ephemeris · Electron · React · Tailwind CSS',
  copyrightYear: new Date().getFullYear(),
  githubRepoUrl: 'https://github.com/imshibaji/jyotish-pro',
};
