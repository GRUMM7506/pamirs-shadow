// Select once per browser document, worker or isolated Node process.
export const expedition =
  typeof location !== 'undefined'
    ? new URLSearchParams(location.search).get('world') === 'expedition'
    : typeof process !== 'undefined' && process.env.PAMIR_WORLD === 'expedition';
