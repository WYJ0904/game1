/**
 * Resolves a local public/ asset path against Vite's configured BASE_URL so the
 * app works cleanly at root (/), subpaths (/case/), or relative embedded containers (./).
 * Never rewrites external URLs (and the app prohibits external media dependencies).
 */
export function resolvePublicAssetUrl(assetPath: string): string {
  if (/^https?:\/\//i.test(assetPath) || assetPath.startsWith('data:')) {
    return assetPath;
  }
  const base = import.meta.env.BASE_URL || '/';
  const normalizedPath = assetPath.replace(/^\/+/, '');
  if (base === './' || base === '.') {
    return `./${normalizedPath}`;
  }
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${normalizedPath}`;
}
