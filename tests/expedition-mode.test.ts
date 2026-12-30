import { afterEach, expect, test, vi } from 'vitest';
import { afterTransferAddress, selectExpedition, selectWorld } from '../src/world/expedition-mode';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

test.each([
  ['pamirs-shadow-test.pages.dev', true],
  ['branch.pamirs-shadow-test.pages.dev', true],
  ['a1b2c3.pamirs-shadow-test.pages.dev', true],
  ['PAMIRS-SHADOW-TEST.PAGES.DEV', true],
  ['pamirs-shadow.pages.dev', true],
  ['grumm7506.github.io', true],
  ['branch.pamirs-shadow.pages.dev', false],
  ['localhost', false],
  ['127.0.0.1', false],
  ['evilpamirs-shadow-test.pages.dev', false],
  ['pamirs-shadow-test.pages.dev.example.org', false],
])('host defaults and explicit overrides: %s', (hostname, expected) => {
  for (const search of ['', '?room=c_roof', '?world=', '?world=unknown']) {
    expect(selectExpedition({ hostname, search })).toBe(expected);
  }
  expect(selectExpedition({ hostname, search: '?world=classic&room=c_roof' }, 'expedition')).toBe(false);
  expect(selectExpedition({ hostname, search: '?world=expedition' }, 'classic')).toBe(true);
});

test('Node selection remains explicit and browser defaults ignore the Node environment', () => {
  for (const world of [undefined, '', 'classic', 'unknown', 'expedition']) {
    expect(selectExpedition(undefined, world)).toBe(world === 'expedition');
  }
  expect(selectExpedition({ hostname: 'localhost', search: '' }, 'expedition')).toBe(false);
});

test.each([
  ['pamirs-shadow-test.pages.dev', '', true],
  ['preview.pamirs-shadow-test.pages.dev', '', true],
  ['pamirs-shadow-test.pages.dev', '?world=classic', false],
  ['pamirs-shadow.pages.dev', '', true],
  ['localhost', '?world=expedition', true],
])('initial module imports select matching rooms and draft keys: %s%s', async (hostname, search, modern) => {
  vi.stubGlobal('location', { hostname, search });
  vi.resetModules();
  const { expedition } = await import('../src/world/expedition-mode');
  const { getRoom } = await import('../src/world/world');
  const { DRAFT_KEY } = await import('../src/mod/keys');
  expect(expedition).toBe(modern);
  expect(getRoom('c_roof')!.w).toBe(modern ? 3 : 2);
  expect(DRAFT_KEY).toBe((modern ? 'expedition4:' : '') + 'pamir_shadow_draft');
});


test('released links, original game transfers and isolated archive route resolve without guessing from save data', () => {
  const root = {hostname:'grumm7506.github.io', pathname:'/pamirs-shadow/', search:''};
  const transfer = {...root, hash:'#perenos=TP1j.Abc.check'};
  expect(selectWorld(root)).toBe('expedition');
  expect(selectWorld({...root,pathname:'/other-game/'})).toBe('classic95');
  expect(selectWorld(transfer)).toBe('classic95');
  expect(afterTransferAddress(transfer)).toBe('/pamirs-shadow/?world=classic');
  expect(afterTransferAddress({...transfer,search:'?hd=1'})).toBe('/pamirs-shadow/?hd=1&world=classic');
  expect(afterTransferAddress({...transfer,search:'?world=classic&hd=1'})).toBe('/pamirs-shadow/?world=classic&hd=1');
  expect(selectWorld({...transfer,hash:'#perenos=TP1z.Abc.check'})).toBe('classic95');
  expect(selectWorld({...transfer,search:'?world=classic'})).toBe('classic95');
  expect(selectWorld({...transfer,search:'?world=expedition'})).toBe('expedition');
  expect(selectWorld({...transfer,search:'?world=atlas'})).toBe('atlas');
  expect(selectWorld({...transfer,hostname:'pamirs-shadow-test.pages.dev'})).toBe('expedition');
  expect(selectWorld({...root,search:'?world=archive169'})).toBe('expedition');
  expect(selectWorld({...root,hostname:'localhost',search:'?world=archive169'})).toBe('archive169');
  expect(selectWorld(undefined,'archive169')).toBe('archive169');
});

test('archive is never an alias of live slots or editor draft storage', async () => {
  vi.stubGlobal('location', {hostname:'localhost',pathname:'/',search:'?world=archive169'});
  const bytes=new Map<string,string>([['pamir_shadow_slot_0','untouched Classic'],['expedition4:pamir_shadow_slot_0','untouched Expedition']]);
  vi.stubGlobal('localStorage',{getItem:(k:string)=>bytes.get(k)??null,setItem:(k:string,v:string)=>bytes.set(k,v),removeItem:(k:string)=>bytes.delete(k)});
  vi.resetModules();
  const {worldProfile}=await import('../src/world/expedition-mode');
  const {DRAFT_KEY}=await import('../src/mod/keys');const {storage}=await import('../src/game/save');
  expect(worldProfile).toBe('archive169');expect(DRAFT_KEY).toBe('archive169:pamir_shadow_draft');
  storage()!.setItem('pamir_shadow_slot_0','audit fixture');
  expect(bytes.get('archive169:pamir_shadow_slot_0')).toBe('audit fixture');
  expect(bytes.get('pamir_shadow_slot_0')).toBe('untouched Classic');expect(bytes.get('expedition4:pamir_shadow_slot_0')).toBe('untouched Expedition');
});
