/** Спрайты врагов: тени (тёмные силуэты со светящимися глазами) и пробуждённые механизмы. */
import { getAtlas } from './atlas';
import { grid, spriteFromAscii, type Palette } from './pixels';

const OUT = '#05020a';
const SH: Palette = { k: '#140a22', K: '#2a1644', q: '#3e2266', e: '#ff3d8b', E: '#ffffff' };

function add(name: string, src: string, pal: Palette, ay?: number): void {
  const p = spriteFromAscii(grid(src), pal, OUT);
  getAtlas().add(name, p, Math.floor(p.w / 2), ay ?? p.h, { white: true });
}

function pal(base: Palette, over: Palette): Palette {
  return { ...base, ...over };
}

export function buildEnemySprites(): void {
  const at = getAtlas();
  // 1. Тень-ползун
  add('crawler0', `
    ....kkkkkk......
    ..kkKKKKKKkk....
    .kKKqqKKKKKKk...
    kKKqKKKKeEKeEk..
    kKKKKKKKKKKKKKk.
    kKKKKKKKKKKKKKkk
    .kkkkkkkkkkkkkk.
    .k..k...k..k....
  `, SH);
  add('crawler1', `
    ....kkkkkk......
    ..kkKKKKKKkk....
    .kKKqqKKKKKKk...
    kKKqKKKKeEKeEk..
    kKKKKKKKKKKKKKk.
    kKKKKKKKKKKKKKkk
    .kkkkkkkkkkkkkk.
    ..k..k...k..k...
  `, SH);
  at.anim('crawler', ['crawler0', 'crawler1'], 10);

  // 2. Неоновый дрон
  const dr = { m: '#3a3a58', M: '#6a6a90', c: '#3fe0d0', C: '#e0fff8', r: '#ff3d8b', p: '#8a8aa0' };
  add('drone0', `
    pppp....pppp
    .....mm.....
    ...mmMMmm...
    ..mMMccMMm..
    .mMcCCCCcMm.
    .mmcCrrCcmm.
    ..mmccccmm..
    ....m..m....
  `, dr);
  add('drone1', `
    .pp......pp.
    .....mm.....
    ...mmMMmm...
    ..mMMccMMm..
    .mMcCCCCcMm.
    .mmcCrrCcmm.
    ..mmccccmm..
    ....m..m....
  `, dr);
  at.anim('drone', ['drone0', 'drone1'], 3);

  // 3. Плевун (цветок тени на стене)
  add('spitter0', `
    ..kk..kk..
    .kKKkkKKk.
    kKqKKKKKKk
    kKKKeeKKKk
    kKKeEEeKKk
    kKKKeeKKKk
    kKKKKKKqKk
    .kKKkkKKk.
    ..kk..kk..
  `, pal(SH, { e: '#ffb02a' }));
  add('spitter1', `
    .kk....kk.
    kKKk..kKKk
    kKqKKKKKKk
    kKKKkkKKKk
    kKKkEEkKKk
    kKKKkkKKKk
    kKKKKKKqKk
    kKKk..kKKk
    .kk....kk.
  `, pal(SH, { e: '#ffb02a' }));

  // 4. Каменный прыгун
  const rk = { r: '#58494a', R: '#8a7a70', d: '#2a2428', e: '#a8d56a', E: '#ffffff' };
  add('hopper0', `
    ...rrrrrr....
    ..rRRRrrrrr..
    .rRRrrrrrrrr.
    .rrrrreErreE.
    rrrrrrrrrrrrr
    rrrrrrrrrrrdr
    .ddrrrrrrrdd.
    ..d.......d..
  `, rk);
  add('hopper1', `
    ...rrrrrr....
    ..rRRRrrrrr..
    .rRRrrrrrrrr.
    .rrrrreErreE.
    rrrrrrrrrrrrr
    .ddrrrrrrrdd.
    .d.........d.
    d...........d
  `, rk);

  // 5. Летучая тень
  add('bat0', `
    k..............k
    kk....kkkk....kk
    kKk..kKKKKk..kKk
    .kKKkKeKKeKkKKk.
    ..kKKKKKKKKKKk..
    ...kk.kkkk.kk...
  `, SH);
  add('bat1', `
    ......kkkk......
    .....kKKKKk.....
    ..kkkKeKKeKkkk..
    .kKKKKKKKKKKKKk.
    kKKk.kkkkkk.kKKk
    kk............kk
  `, SH);
  add('bat_hang', `
    ...k..k...
    ...kkkk...
    ..kKKKKk..
    .kKKKKKKk.
    .kKKKKKKk.
    .kKeKKeKk.
    ..kKKKKk..
    ...kkkk...
  `, SH);
  at.anim('bat', ['bat0', 'bat1'], 6);

  // 6. Щитоносец
  const sp = pal(SH, { s: '#6a6a88', S: '#b8b8d0', o: '#c8a040' });
  add('shield0', `
    ....kkkk......
    ...kKKKKk.....
    ...kKeKeKk....
    ...kKKKKk..ss.
    ..kkKKKKkksSSs
    .kKKKKKKKKsSos
    .kKKqKKKKKsSSs
    .kKKKKKKKksSos
    ..kKKKKKk.sSSs
    ..kKKKKKk.sSSs
    ..kKk.kKk..ss.
    ..kk...kk.....
  `, sp);
  add('shield1', `
    ....kkkk......
    ...kKKKKk.....
    ...kKeKeKk....
    ...kKKKKk..ss.
    ..kkKKKKkksSSs
    .kKKKKKKKKsSos
    .kKKqKKKKKsSSs
    .kKKKKKKKksSos
    ..kKKKKKk.sSSs
    ..kKKKKKk.sSSs
    ...kKkKk...ss.
    ...kk.kk......
  `, sp);
  at.anim('shield', ['shield0', 'shield1'], 12);

  // 7. Тень-рыба
  const fsh = pal(SH, { e: '#5ef0e0' });
  add('fish0', `
    .....kkkkk.....k
    ...kkKKKKKkk..kk
    .kkKKKKKKKKKkkKk
    kKeEKKKKqKKKKKKk
    .kkKKKKKKKKKkkKk
    ...kkKKKKKkk..kk
    .....kkkkk.....k
  `, fsh);
  add('fish1', `
    .....kkkkk......
    ...kkKKKKKkk...k
    .kkKKKKKKKKKkkkk
    kKeEKKKKqKKKKKKk
    .kkKKKKKKKKKkkkk
    ...kkKKKKKkk...k
    .....kkkkk......
  `, fsh);
  at.anim('fish', ['fish0', 'fish1'], 8);

  // 8. Медуза
  const jl = { j: '#3fa8c8', J: '#9ae8ff', W: '#ffffff', t: '#2a7a9a' };
  add('jelly0', `
    ...jjjjjj...
    ..jJJJJJJj..
    .jJWWJJJJJj.
    .jJJJJJJJJj.
    jjjjjjjjjjjj
    .t..t..t..t.
    .t..t..t..t.
    t..t..t..t..
    t..t..t..t..
  `, jl);
  add('jelly1', `
    ...jjjjjj...
    ..jJJJJJJj..
    .jJWWJJJJJj.
    .jJJJJJJJJj.
    jjjjjjjjjjjj
    .t..t..t..t.
    ..t..t..t..t
    ..t..t..t..t
    .t..t..t..t.
  `, jl);
  at.anim('jelly', ['jelly0', 'jelly1'], 12);

  // 9. Краб-голем
  const cr = { c: '#2c6070', C: '#4a8a96', d: '#15303a', e: '#ffe9a8', o: '#7fd8c8' };
  add('crab0', `
    oo..............oo
    ooo....e..e....ooo
    .oo...d....d...oo.
    ..c.cccccccccc.c..
    ...cCCCCCCCCCCc...
    ..cCCCcccccCCCCc..
    ..cccccccccccccc..
    ..d.d..d..d..d.d..
    .d...d........d.d.
  `, cr);
  add('crab1', `
    .oo............oo.
    ooo....e..e....ooo
    oo....d....d....oo
    ..c.cccccccccc.c..
    ...cCCCCCCCCCCc...
    ..cCCCcccccCCCCc..
    ..cccccccccccccc..
    ...d.d..d..d.d....
    ..d...d......d.d..
  `, cr);
  at.anim('crab', ['crab0', 'crab1'], 10);

  // 10. Страж-автомат (бронза)
  const br = { b: '#7e5632', B: '#c8904a', d: '#3a2416', e: '#3fe0d0', E: '#e0fff8', o: '#ffd27a' };
  add('guardian0', `
    ....bbbbbb....
    ...bBBBBBBb...
    ...bBeEEeBb...
    ...bbbbbbbb...
    .bbbBBoBBbbbb.
    bBBbBBBBBBbBBb
    bBdbBBoBBBbdBb
    bBdbBBBBBBbdBb
    .dd.bBBBBb.dd.
    ....bbddbb....
    ....bd..db....
    ...bbd..dbb...
    ...ddd..ddd...
  `, br);
  add('guardian1', `
    ....bbbbbb....
    ...bBBBBBBb...
    ...bBeEEeBb...
    ...bbbbbbbb...
    .bbbBBoBBbbbb.
    bBBbBBBBBBbBBb
    bBdbBBoBBBbdBb
    bBdbBBBBBBbdBb
    .dd.bBBBBb.dd.
    ....bbddbb....
    ...bd....db...
    ..bbd....dbb..
    ..ddd....ddd..
  `, br);
  at.anim('guardian', ['guardian0', 'guardian1'], 8);

  // 11. Огненная чаша
  add('turret0', `
    ..f....f....
    .fYf..fYf...
    .fYYffYYf...
    bbbbbbbbbbbb
    bBBBBBBBBBBb
    .bBBoBBoBBb.
    ..bbbbbbbb..
    ....bddb....
    ...bbddbb...
  `, { ...br, f: '#ff6a2a', Y: '#ffd46b' });
  add('turret1', `
    ...f....f...
    ..fYf..fYf..
    ..fYYffYYf..
    bbbbbbbbbbbb
    bBBBBBBBBBBb
    .bBBoBBoBBb.
    ..bbbbbbbb..
    ....bddb....
    ...bbddbb...
  `, { ...br, f: '#ff6a2a', Y: '#ffd46b' });
  at.anim('turret', ['turret0', 'turret1'], 6);

  // 12. Мошка роя
  add('gnat0', `
    k.k
    .e.
    k.k
  `, pal(SH, { e: '#ffcf5a' }));
  add('gnat1', `
    ...
    kek
    ...
  `, pal(SH, { e: '#ffcf5a' }));
  at.anim('gnat', ['gnat0', 'gnat1'], 2);

  // 13. Засадник (видно только глаза в темноте)
  add('lurker0', `
    ......kkkkkk......
    ....kkKKKKKKkk....
    ..kkKKKKKKKKKKkk..
    .kKKKeEKKKKeEKKKk.
    kKKKKKKKKKKKKKKKKk
    kKKKkKkKkKkKkKKKKk
    kKKKKkKkKkKkKKKKKk
    .kKKKKKKKKKKKKKKk.
    ..kk.kk.kk.kk.kk..
  `, pal(SH, { e: '#a88cff' }));
  add('lurker1', `
    ......kkkkkk......
    ....kkKKKKKKkk....
    ..kkKKKKKKKKKKkk..
    .kKKKeEKKKKeEKKKk.
    kKKKKKKKKKKKKKKKKk
    kKKKKKKKKKKKKKKKKk
    kKKKkKkKkKkKkKKKKk
    .kKKKKkKkKkKKKKKk.
    .kk.kk.kk.kk.kk...
  `, pal(SH, { e: '#a88cff' }));
  at.anim('lurker', ['lurker0', 'lurker1'], 10);

  // 14. Кристальный жук
  const cb = { v: '#7a5cff', V: '#c0a8ff', W: '#ffffff', d: '#1b1632', e: '#ff7a2a' };
  add('cbug0', `
    ....v..v......
    ...vVv.vVv....
    ..vVWVvVWVv...
    .dddddddddddd.
    dddddddddddeed
    .dddddddddddd.
    ..d..d..d..d..
  `, cb);
  add('cbug1', `
    ....v..v......
    ...vVv.vVv....
    ..vVWVvVWVv...
    .dddddddddddd.
    dddddddddddeed
    .dddddddddddd.
    .d..d..d..d...
  `, cb);
  at.anim('cbug', ['cbug0', 'cbug1'], 8);

  // 15. Блуждающий огонёк (боится света)
  add('wisp0', `
    ..kk..
    .kKKk.
    kKeeKk
    kKeeKk
    .kKKk.
    ..k.k.
  `, pal(SH, { e: '#5ef0e0' }));
  add('wisp1', `
    ..kk..
    .kKKk.
    kKeeKk
    kKeeKk
    .kKKk.
    .k.k..
  `, pal(SH, { e: '#5ef0e0' }));
  at.anim('wisp', ['wisp0', 'wisp1'], 6);

  // 16. Снежный волк-тень
  const wf = pal(SH, { e: '#9ad8ff', s: '#d8e8ff' });
  add('wolf0', `
    ..............kk......
    .............kKKk.....
    ..kkkkkkkkkkkKeKKk....
    .kKKKKKKKKKKKKKKKKkk..
    kKsKKKKKKKKKKKKKKKKKk.
    k.kKKKKKKKKKKKKKkkkk..
    ...kKk..kKk..kKk......
    ...kk....kk..kk.......
  `, wf);
  add('wolf1', `
    ..............kk......
    .............kKKk.....
    ..kkkkkkkkkkkKeKKk....
    .kKKKKKKKKKKKKKKKKkk..
    kKsKKKKKKKKKKKKKKKKKk.
    k.kKKKKKKKKKKKKKkkkk..
    ..kKk....kKkkKk.......
    .kk.......kk.kk.......
  `, wf);
  add('wolf_leap', `
    ....................kk
    ..kkkkkkkkkkkkkkkkkKKk
    .kKKKKKKKKKKKKKKKKKeKk
    kKsKKKKKKKKKKKKKKKKKKk
    k..kKKk..........kKkk.
    ..kk..............kk..
  `, wf);
  at.anim('wolf', ['wolf0', 'wolf1'], 6);

  // 17. Тень-беркут
  add('eagle0', `
    kk..................
    kKk......kk.........
    .kKk....kKKkk.......
    ..kKkkkkKKKeKkkk....
    ...kKKKKKKKKKKKKkk..
    ....kkkkkKKKKkkk....
    .........kk.k.......
  `, pal(SH, { e: '#ffd8a8' }));
  add('eagle1', `
    ....................
    .........kk.........
    ........kKKkk.......
    ..kkkkkkKKKeKkkk....
    .kKKKKKKKKKKKKKKkk..
    kKKkkkkkkKKKKkkk....
    kk.......kk.k.......
  `, pal(SH, { e: '#ffd8a8' }));
  at.anim('eagle', ['eagle0', 'eagle1'], 7);

  // 18. Ледяной голем (мини-босс)
  const ig = { i: '#6e7e98', I: '#b8c8e0', W: '#f0f6ff', d: '#364258', e: '#3fe0d0' };
  add('golem0', `
    .......iiiiiiii.........
    ......iIIIIIIIIi........
    ......iIeeIIeeIi........
    ......iIIIIIIIIi........
    ...iiiiiiiiiiiiiiii.....
    ..iIIIWWIIIIIIIIIIIi....
    .iIIIIWIIIIIIIIIIIIIi...
    .iIIdIIIIIIIIIIIdIIIi...
    .iIIdIIIIIIIIIIIdIIIi...
    iIIIdIIIIIIIIIIIdIIIIi..
    iIIi.iIIIIIIIIIi.iIIIi..
    iIIi.iIIIIIIIIIi.iIIIi..
    .ii..iIIIIIIIIIi..iii...
    .....iIIIddIIIIi........
    .....iIIi..iIIIi........
    .....iIIi..iIIIi........
    ....iiIIi..iIIIii.......
    ....iiiii..iiiiii.......
  `, ig);
  add('golem1', `
    .......iiiiiiii.........
    ......iIIIIIIIIi........
    ......iIeeIIeeIi........
    ......iIIIIIIIIi........
    ...iiiiiiiiiiiiiiii.....
    ..iIIIWWIIIIIIIIIIIi....
    .iIIIIWIIIIIIIIIIIIIi...
    .iIIdIIIIIIIIIIIdIIIi...
    .iIIdIIIIIIIIIIIdIIIi...
    iIIIdIIIIIIIIIIIdIIIIi..
    iIIi.iIIIIIIIIIi.iIIIi..
    iIIi.iIIIIIIIIIi.iIIIi..
    .ii..iIIIIIIIIIi..iii...
    .....iIIIddIIIIi........
    ....iIIi....iIIIi.......
    ....iIIi....iIIIi.......
    ...iiIIi....iIIIii......
    ...iiiii....iiiiii......
  `, ig);
  at.anim('golem', ['golem0', 'golem1'], 14);

  // 19. Теневой воин
  const kn = pal(SH, { e: '#ff6a3a', s: '#8a4632', S: '#c87a4a', b: '#d8d0e0' });
  add('knight0', `
    .....kkkk.......
    ....kKKKKk......
    ....kKeeKk......
    ....kkKKkk......
    ..kkKKKKKKkk..b.
    .kKKKKKKKKKKk.b.
    kSSkKKqKKKKKkkb.
    kSsSkKKKKKKKKkb.
    kSsSkKKKKKKk..b.
    kSSkKKKKKKKk..k.
    .kk.kKKKKKk.....
    ....kKKkKKk.....
    ....kKk.kKk.....
    ...kKKk.kKKk....
    ...kkk...kkk....
  `, kn);
  add('knight1', `
    .....kkkk.......
    ....kKKKKk......
    ....kKeeKk......
    ....kkKKkk......
    ..kkKKKKKKkk..b.
    .kKKKKKKKKKKk.b.
    kSSkKKqKKKKKkkb.
    kSsSkKKKKKKKKkb.
    kSsSkKKKKKKk..b.
    kSSkKKKKKKKk..k.
    .kk.kKKKKKk.....
    ....kKKkKKk.....
    ...kKk...kKk....
    ..kKKk...kKKk...
    ..kkk.....kkk...
  `, kn);
  add('knight_atk', `
    .....kkkk...........
    ....kKKKKk..........
    ....kKeeKk..........
    ....kkKKkk..........
    ..kkKKKKKKkkkkbbbbbb
    .kKKKKKKKKKKKkkk....
    kSSkKKqKKKKKk.......
    kSsSkKKKKKKKk.......
    kSsSkKKKKKKk........
    kSSkKKKKKKKk........
    .kk.kKKKKKk.........
    ....kKKkKKk.........
    ...kKk...kKk........
    ..kKKk....kKKk......
    ..kkk......kkk......
  `, kn);
  at.anim('knight', ['knight0', 'knight1'], 10);
}
