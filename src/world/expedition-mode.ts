/** Browser URLs override the host default; Node tools select via PAMIR_WORLD. */
export function selectExpedition(browser: Pick<Location, 'hostname' | 'search'> | undefined, nodeWorld?: string): boolean {
  if (!browser) return nodeWorld === 'expedition' || nodeWorld === 'atlas';
  const world = new URLSearchParams(browser.search).get('world');
  if (world === 'classic') return false;
  if (world === 'expedition' || world === 'atlas') return true;
  const host = browser.hostname.toLowerCase();
  return host === 'pamirs-shadow-test.pages.dev' || host.endsWith('.pamirs-shadow-test.pages.dev');
}

// Select once per browser document, worker or isolated Node process.
export const expedition =
  selectExpedition(typeof location !== 'undefined' ? location : undefined,
    typeof process !== 'undefined' ? process.env.PAMIR_WORLD : undefined);

export const atlas = typeof location !== 'undefined'
  ? new URLSearchParams(location.search).get('world') === 'atlas'
  : typeof process !== 'undefined' && process.env.PAMIR_WORLD === 'atlas';
