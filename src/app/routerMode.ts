export type RouterMode = 'browser' | 'hash';

export interface RouterResolutionInput {
  readonly baseUrl: string;
  readonly pathname: string;
  readonly protocol: string;
  readonly explicitMode?: string;
}

export function isRelativeBaseUrl(baseUrl: string): boolean {
  const trimmed = baseUrl.trim();
  return trimmed === '' || trimmed === '.' || trimmed === './';
}

export function resolveRouterBasename(baseUrl: string): string | undefined {
  const trimmed = baseUrl.trim();
  if (isRelativeBaseUrl(trimmed) || trimmed === '/') {
    return undefined;
  }
  return trimmed.endsWith('/') ? trimmed.slice(0, -1) : trimmed;
}

/**
 * Selects hash routing for relative builds (./), file:// execution, direct
 * index.html entrypoints (e.g. /index.html or /preview/index.html), or explicit
 * VITE_ROUTER_MODE=hash so window.location.pathname and relative ./assets/ URLs
 * are never broken inside embedded WebViews/static containers.
 * Preserves browser history routing for standalone web roots (/) and subpaths (/case/).
 */
export function resolveRouterMode(input: RouterResolutionInput): RouterMode {
  if (input.explicitMode === 'hash' || input.explicitMode === 'browser') {
    return input.explicitMode;
  }
  if (isRelativeBaseUrl(input.baseUrl)) {
    return 'hash';
  }
  if (input.protocol === 'file:') {
    return 'hash';
  }
  if (/\/index\.html$/i.test(input.pathname)) {
    return 'hash';
  }
  return 'browser';
}
