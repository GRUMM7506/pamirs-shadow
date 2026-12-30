/** One world and save namespace per document. Only the local QA fixture can open interim Classic 169. */
type BrowserWorldAddress = Pick<Location, 'hostname' | 'search'> & Partial<Pick<Location, 'hash' | 'pathname'>>;
export type WorldProfile = 'classic95' | 'expedition' | 'atlas' | 'archive169';
export function selectWorld(browser: BrowserWorldAddress | undefined, nodeWorld?: string): WorldProfile {
  if (!browser) return nodeWorld === 'expedition' || nodeWorld === 'atlas' || nodeWorld === 'archive169' ? nodeWorld : 'classic95';
  const requested = new URLSearchParams(browser.search).get('world');
  if (requested === 'classic') return 'classic95';
  if (requested === 'expedition' || requested === 'atlas') return requested;
  const host = browser.hostname.toLowerCase();
  const local = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  if (requested === 'archive169' && local) return 'archive169';
  const testHost = host === 'pamirs-shadow-test.pages.dev' || host.endsWith('.pamirs-shadow-test.pages.dev');
  const githubPages = host === 'grumm7506.github.io' && (!browser.pathname || /^\/pamirs-shadow(?:\/|$)/i.test(browser.pathname));
  const production = githubPages || host === 'pamirs-shadow.pages.dev';
  // Bare pre-4.0 transfer links were issued only by Classic. Never override explicit world
  // parameters or the historical default of the already-published Expedition test host.
  if (production && /[#&]perenos=TP1[zj]\./.test(browser.hash ?? '')) return 'classic95';
  return testHost || production ? 'expedition' : 'classic95';
}

/** Drop only the private transfer token. Reload must stay in the Classic world the player imported. */
export function afterTransferAddress(address: BrowserWorldAddress): string {
  const current = selectWorld(address), clean = { hostname: address.hostname, search: address.search, pathname: address.pathname, hash: '' };
  if (current === 'classic95' && selectWorld(clean) !== 'classic95') {
    const query = new URLSearchParams(address.search);
    query.set('world', 'classic');
    return (address.pathname ?? '/') + '?' + query.toString();
  }
  return (address.pathname ?? '/') + address.search;
}

export function selectExpedition(browser: BrowserWorldAddress | undefined, nodeWorld?: string): boolean {
  const w = selectWorld(browser, nodeWorld);
  return w === 'expedition' || w === 'atlas';
}

export const worldProfile = selectWorld(typeof location !== 'undefined' ? location : undefined,
  typeof process !== 'undefined' ? process.env.PAMIR_WORLD : undefined);
