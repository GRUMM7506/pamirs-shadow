// Select once, before the first lookup of a room or a save.
export const expedition =
  typeof location !== 'undefined' && new URLSearchParams(location.search).get('world') === 'expedition';
