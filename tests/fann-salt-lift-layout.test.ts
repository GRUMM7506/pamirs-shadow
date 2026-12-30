import { expect, test } from 'vitest';
import { createHash } from 'node:crypto';
import { fannBucket } from '../src/world/expedition-fann-bucket';
import { previewOpenings } from '../src/world/preview-passages';
import { FANN_SIPHON_GATE } from '../src/world/fann-siphon';
import { checkRoomShape, mapAnchor, ownsCell, parseRoom } from '../src/world/room';
import { makeFannSaltLift } from '../src/world/expedition-fann-salt-lift';
import { FANN_SALT_LIFT_BRAKE, FANN_SALT_LIFT_LEGACY_MASK, FANN_SALT_LIFT_MASK, SALT_LIFT_LAYOUT, isAuthoredFannSaltLift, isTrimmedFannSaltLift, saltLiftNext, saltLiftCheckpoint } from '../src/world/fann-salt-lift';

test('salt cage shaft has a reciprocal bucket mouth and no premature exits', () => {
  for (const pairedScale of [false,true]) {
    const room = makeFannSaltLift(pairedScale);
    expect(isAuthoredFannSaltLift(room)).toBe(true);
    expect(checkRoomShape(room)).toEqual([]);
    expect(room.rows).toHaveLength(170);
    expect(room.rows.every(r => r.length === 180)).toBe(true);
    expect(room.rows[169]!.slice(73,77)).toBe('....');
    expect(room.rows[34]!.slice(73,77)).toBe(pairedScale ? '....' : '####');
    expect(room.rows[0]!.slice(163,167)).toBe('####');
    expect(room.ents?.some(e => e.type === 'gate' && e.flag === FANN_SALT_LIFT_BRAKE)).toBe(pairedScale);
  }
});

test('the cage and passenger have a clear vertical shaft plus a hard safety floor', () => {
  const room = makeFannSaltLift(true);
  const { docks, rail } = SALT_LIFT_LAYOUT;
  for (let y = docks[2] - 2; y <= docks[0]; y++) {
    expect(room.rows[y]!.slice(rail[0]-1,rail[0]+rail[1]+1)).toMatch(/^[.=]\.{8}[.=]$/);
  }
  expect(room.rows[162]!.slice(rail[0],rail[0]+rail[1])).toBe('########');
});

test('the middle brake unlocks the top but does not block a return', () => {
  expect(saltLiftNext(0,false)).toBe(1);
  expect(saltLiftNext(1,false)).toBe(0);
  expect(saltLiftNext(1,true)).toBe(2);
  expect(saltLiftNext(2,true)).toBe(0);
});

test('the live d414/d415 pair is symmetric and keeps native ability/legacy recovery', () => {
  const room = makeFannSaltLift(false);
  for (const seams of [previewOpenings(fannBucket,room,0,-1),previewOpenings(room,fannBucket,2,10)]) {
    expect(seams).toHaveLength(3);
    expect(seams.every(s => s.gates.includes(FANN_SIPHON_GATE))).toBe(true);
  }
  const old = {flags:{'sogd_public:open':1,fann_echo_addressed:1},bosses:['dark'],abilities:['swim','double']};
  expect(saltLiftCheckpoint(old)).toBe('k_lift');
  expect(saltLiftCheckpoint({...old,abilities:['swim']})).toBe('k_fann_drain');
  expect(saltLiftCheckpoint({...old,bosses:[]})).not.toBe('k_lift');
});

test('nine false contour cells become unowned without changing raw tiles or entities in any authored stage',()=>{
  // SHA256 of official a207e5e4, in the scale/oiler/clay boolean loop order.
  const rows=[
    'f5df281c67481cec32fa47e74a798b69589d0a85adbad03643f970acb4eba09c',
    '2415ffac877b814fd525f61672c3fc6bdb2b6d5139d5ca1ca679ed4abf79fcac',
    '94a8bf1b65145e864d854d61b724e814b2c088024c99a64151bf90145d812a01',
    'c8bbd3d83a92d2d0a81ac7868e1634a7cc80a2583509eb14149eef102766c2d1',
    '4ec9acdfd48dd84629ca42fec80f4391012f423336dbf3f602992ec18bdeb2f0',
    'bd8d67c66f7f6a7a64f80b4f6a1e1147917741ef6a28ac0a7b8b0e3b2f78ed34',
    '3d61168ce6ba529cb018cc4cae2ad8c26a41ba2b35c6d9cc7fd3d725e96626de',
    '8f774729c19712aa8d853dcd5ca8bc14684f8f48627620cb6cb7db14a39473f2',
  ];
  const ents=[
    '0abb47097cae5b58926b11ae83b4f428456500f5b288c8e622b1b92508b72b31',
    '7f3bb00766a8c4ab4b26326d64d7ec49ace36be0d9c793aeded1bc80a3af507c',
    '65c1ea42987c0290a08b39493619ebf9d5f1faf32f0be8b21262c851e685c0b0',
    '3ced20dacce1bc55d6dc8c595c9dab9e6e4b6107d31c3fdc4f36b73628244b95',
    '6667a00c04b2310a2b28e3e1719fb5e63a8a5cf35d77e6f166d99bdb664b614c',
    'f820f887841b90a138da483cbfb6dfa5a324a53585bfb699c16099bc984d1432',
    '44ae86835004ac4ccd7635d20def123e6d22cfff14d56159fe8ebd333bef448f',
    '3a68ac29ad757007ecb000b8aabe346e3846ccc81aa52c314557c535b1e8f957',
  ];
  const sha=(s:string)=>createHash('sha256').update(s).digest('hex');
  let n=0;
  for(const scale of [false,true])for(const oiler of [false,true])for(const clay of [false,true]){
    const r=makeFannSaltLift(scale,oiler,clay);
    const legacy={...r,footprint:[...FANN_SALT_LIFT_LEGACY_MASK]};
    expect(r.footprint).toEqual(FANN_SALT_LIFT_MASK);
    expect(sha(r.rows.join('\n'))).toBe(rows[n]);
    expect(sha(JSON.stringify(r.ents))).toBe(ents[n++]);
    expect([r.x,r.y,r.w,r.h]).toEqual([-36,8,6,10]);
    expect(checkRoomShape(r)).toEqual([]);
    expect(parseRoom(r).map.data).toEqual(parseRoom(legacy).map.data);
    expect([isAuthoredFannSaltLift(legacy),isAuthoredFannSaltLift(r),isTrimmedFannSaltLift(r),isTrimmedFannSaltLift(legacy)]).toEqual([true,true,true,false]);
    expect(isTrimmedFannSaltLift({...r,x:r.x+1})).toBe(false);
    expect(isAuthoredFannSaltLift({...r,footprint:r.footprint!.map((v,j)=>j===4?'010100':v)})).toBe(false);
    const removed=[];
    for(let j=0;j<r.h;j++)for(let i=0;i<r.w;i++){
      if(ownsCell(legacy,i,j)&&!ownsCell(r,i,j)){
        removed.push([i,j]);
        for(let y=j*17;y<(j+1)*17;y++)expect(r.rows[y]!.slice(i*30,(i+1)*30)).toBe('#'.repeat(30));
      }
    }
    expect(removed).toEqual([[0,2],[0,3],[0,4],[0,5],[0,6],[0,7],[0,8],[0,9],[1,9]]);
    expect(mapAnchor(r)).toEqual(mapAnchor(legacy));
    expect(r.ents!.every(e=>ownsCell(r,Math.floor(e.x/30),Math.floor(e.y/17)))).toBe(true);
  }
});
