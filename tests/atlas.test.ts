import { expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { neonEndLinked } from '../src/story/expedition-neon-end-route';
import { checkAtlas } from '../src/world/check-atlas';
import { buildAtlas } from '../src/world/atlas';
import { EXPEDITION } from '../src/world/expedition';
import { CAMP_LEDGE_SEAL_FLAG } from '../src/world/pamir-camp-route';
import { TUGAI_CITY_RETURN_KEYS, tugaiCityLinked } from '../src/world/tugai-city-return';
import { boundaries, CELL_H, CELL_W, checkRoomShape, ownsCell, type EntDef, type RoomDef } from '../src/world/room';
import plan from '../src/world/atlas-plan.json';

test('Atlas removes only the verified neon viewing seam from its copy, never a story gate or another room', () => {
  const road = EXPEDITION.find(r => r.id === 'rim_neon_road')!;
  const end = EXPEDITION.find(r => r.id === 'rim_neon_end')!;
  const before = structuredClone([road,end]);
  const gate = {type:'gate',x:59,y:40,w:1,h:5,flag:'design:rim_neon_approach',style:'bars'};
  expect(neonEndLinked(end,road)).toBe(true);
  expect(road.ents?.filter(e=>e.flag===gate.flag)).toEqual([gate]);
  expect(road.ents?.filter(e=>e.type==='gate' && e.flag==='rim_neon_cache:shutter')).toHaveLength(1);
  const model = buildAtlas(EXPEDITION);
  const shown = model.find(r=>r.id===road.id)!;
  expect(shown.ents).toEqual(road.ents!.filter(e=>!(e.type==='gate' && e.flag===gate.flag)));
  expect(shown.rows).toEqual(road.rows);
  expect(model.find(r=>r.id===end.id)).toEqual(end);
  expect([road,end]).toEqual(before);
  expect(neonEndLinked(end,road)).toBe(true);
  // A renamed/wider gate on a noncanonical seam must not be stripped on sight.
  const altered = {...road,ents:road.ents!.map(e=>e.type==='gate' && e.flag===gate.flag ? {...e,w:2} : e)};
  expect(neonEndLinked(end,altered)).toBe(false);
  const malformed = buildAtlas(EXPEDITION.map(r=>r===road ? altered : r)).find(r=>r.id===road.id)!;
  expect(malformed.ents).toEqual(altered.ents);
});

test('the atlas covers the full plan without editing the story world', () => {
  const source = JSON.parse(readFileSync('docs/WORLD_4_EXPEDITION.json','utf8'));
  const before = structuredClone(EXPEDITION);
  const atlas = buildAtlas(EXPEDITION);
  expect(EXPEDITION).toEqual(before);
  expect(atlas).toHaveLength(292);
  expect(new Set(atlas.map(r => r.id)).size).toBe(292);
  expect(new Set(atlas.map(r => r.zone)).size).toBe(10);
  const cells = new Map<string, typeof atlas[number]>();
  for (const r of atlas) {
    const original = source.rooms.find((p: {id:string}) => p.id === r.id);
    expect([r.zone,r.x,r.y,r.w,r.h,r.footprint],r.id).toEqual([original.zone,original.x,original.y,original.w,original.h,original.shape]);
    expect(checkRoomShape(r)).toEqual([]);
    for (let j=0;j<r.h;j++) for (let i=0;i<r.w;i++) if (ownsCell(r,i,j)) {
      const key = [r.x+i,r.y+j].join();
      if (cells.has(key)) throw Error(key+' overlaps '+r.id);
      cells.set(key,r);
    }
  }
  expect(cells.size).toBe(1524);
  const adjacency = new Map<string,Set<string>>();
  const errors:string[]=[];
  for (const r of atlas) {
    const neighbors = new Set<string>();
    adjacency.set(r.id,neighbors);
    for (const b of boundaries(r)) for(let k=0;k<b.length;k++) {
      const x = b.x + (b.dx ? 0 : k), y = b.y + (b.dy ? 0 : k);
      if (r.rows[y][x]==='#') continue;
      const dest = cells.get([r.x+b.i+b.dx,r.y+b.j+b.dy].join());
      if (!dest || dest.rows[y+b.dy+(r.y-dest.y)*CELL_H][x+b.dx+(r.x-dest.x)*CELL_W]==='#') {
        errors.push(r.id+' '+x+','+y+' → '+dest?.id);
      } else neighbors.add(dest.id);
    }
  }
  expect(errors.slice(0,15)).toEqual([]);
  // Explicitly deferred authored pairs from the Expedition structural contract.
  // Provisional neighbors still use the planned scaffold, even on these edges.
  const sealedFuture = new Set(['e689','e690','e679','e680','e869','e870','e867','e868','e645','e646','e653','e654','d186','d347','e681','e682','d297','d299']);
  const authored = new Set(EXPEDITION.map(r=>r.id));
  const deferred = new Set<string>(source.edges.filter((e:{id:string;a:string;b:string})=>
    sealedFuture.has(e.id) && authored.has(e.a) && authored.has(e.b)).map((e:{a:string;b:string})=>e.a+'|'+e.b));
  // The late city return is now a real reciprocal seam, not a deferred edge.
  const city = EXPEDITION.find(r => r.id === 'c_underpass')!;
  const edge = EXPEDITION.find(r => r.id === 't_edge')!;
  expect(tugaiCityLinked(city,edge)).toBe(true);
  for (const [id,a,b,reverse] of [['d027','c_underpass','t_edge','d360'],['d360','t_edge','c_underpass','d027']]) {
    expect(source.edges.find((e:{id:string})=>e.id===id)).toMatchObject({a,b,reverse,need:[...TUGAI_CITY_RETURN_KEYS]});
    expect(deferred.has(a+'|'+b)).toBe(false);
  }
  // These two authored flooded-home routes also replaced deferred pairs.
  const homeStairs=EXPEDITION.find(r=>r.id==='l_home_stairs')!;
  const lakeDoor=EXPEDITION.find(r=>r.id==='l_door')!;
  const closet=EXPEDITION.find(r=>r.id==='a_closet')!;
  for(const [id,a,b,reverse,need] of [
    ['d458','l_door','l_home_stairs','d459',['design:room','design:west']],
    ['d459','l_home_stairs','l_door','d458',['design:room','design:west']],
    ['e699','l_home_stairs','a_closet','e700',['l_home_kitchen_seen','ab:light']],
    ['e700','a_closet','l_home_stairs','e699',['l_home_kitchen_seen','ab:light']],
  ] as const){
    expect(source.edges.find((e:{id:string})=>e.id===id)).toMatchObject({a,b,reverse,need});
    expect(deferred.has(a+'|'+b)).toBe(false);
  }
  expect(homeStairs.ents).toContainEqual({type:'gate',x:0,y:6,w:1,h:5,flag:'all:design:room,design:west',style:'shutter'});
  expect(lakeDoor.ents).toContainEqual({type:'gate',x:59,y:23,w:1,h:5,flag:'all:design:room,design:west',style:'shutter'});
  expect(homeStairs.ents).toContainEqual({type:'gate',x:13,y:0,w:4,h:1,flag:'all:l_home_kitchen_seen,ab:light',style:'stone'});
  expect(closet.ents).toContainEqual({type:'gate',x:43,y:33,w:4,h:1,flag:'all:l_home_kitchen_seen,ab:light',style:'stone'});
  for (const p of plan) {
    const original = source.rooms.find((r: {id:string}) => r.id === p.id);
    expect(original.doors.map((d:{side:string;at:number[];to:string})=>[d.side,...d.at,d.to])).toEqual(p.doors);
    const expected = p.doors.map(d=>String(d[3])).filter(to=>!deferred.has(p.id+'|'+to));
    expect([...adjacency.get(p.id)!].sort(),p.id+' reciprocal expected neighbors').toEqual([...new Set(expected)].sort());
    for(const d of p.doors) {
      const to=String(d[3]);
      expect(deferred.has(p.id+'|'+to),p.id+' reciprocal sealed contract').toBe(deferred.has(to+'|'+p.id));
    }
  }
  const seen = new Set(['c_roof']);
  for (const id of seen) for (const n of adjacency.get(id)!) seen.add(n);
  expect(seen.size).toBe(292);
  expect(checkAtlas(atlas, 'c_roof')).toMatchObject({reachableRooms:292, errors:[]});
  const terminal = atlas.find(r=>r.id==='rim_neon_end')!;
  terminal.rows=terminal.rows.map(row=>'#'+row.slice(1));
  const broken=checkAtlas(atlas,'c_roof');
  expect(broken.reachableRooms).toBeLessThan(292);
  expect(broken.errors.join(' ')).toContain('rim_neon_end');
});

test('retired Drop-Frame pair absent and three late return witnesses use existing Hall gates',()=>{
  const source=JSON.parse(readFileSync('docs/WORLD_4_EXPEDITION.json','utf8'));
  const retired=(id:string)=>id==='e685'||id==='e686';
  expect(source.edges.some((e:{id:string;reverse:string})=>retired(e.id)||retired(e.reverse))).toBe(false);
  expect(source.cuts.some((c:{from:string;to:string})=>c.from==='x_drop'&&c.to==='x_frame')).toBe(false);
  const drop=source.rooms.find((r:{id:string})=>r.id==='x_drop'),frame=source.rooms.find((r:{id:string})=>r.id==='x_frame');
  expect(drop.exitIds).toEqual(['d394','d395']);
  expect(drop.condition).toEqual(['d273','d396']);
  expect(frame.exitIds).toEqual(['d621','d622','d633','e718']);
  expect(frame.condition).toEqual(['d620','d623','d632','e717']);
  expect(plan.find(r=>r.id==='x_drop')?.doors.map(d=>d[3])).toEqual(['x_hall','k_root']);
  const edge=(id:string)=>source.edges.find((e:{id:string})=>e.id===id);
  expect(edge('d621')).toMatchObject({a:'x_frame',b:'x_hall',need:['ab:double']});
  expect(edge('d396')).toMatchObject({a:'x_hall',b:'x_drop',need:[]});
  for(const id of ['rim_echo_road','rim_echo_cache','rim_echo_end']){
    const witness=source.validation.returnAtFirstReach[id],i=witness.indexOf('x_frame');
    expect(witness.slice(i,i+3)).toEqual(['x_frame','x_hall','x_drop']);
  }
});

test('atlas has its own draft, slot and world registry', async () => {
  const written = new Map<string,string>();
  vi.stubGlobal('localStorage',{setItem:(k:string,v:string)=>written.set(k,v)});
  vi.stubEnv('PAMIR_WORLD','atlas');
  vi.resetModules();
  try {
    const {allRooms}=await import('../src/world/world');
    const {DRAFT_KEY}=await import('../src/mod/keys');
    const {storeSet}=await import('../src/game/save');
    expect(allRooms().length).toBe(292);
    expect(DRAFT_KEY).toBe('atlas4:pamir_shadow_draft');
    storeSet('test','ok');
    expect(written.get('atlas4:test')).toBe('ok');
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.resetModules();
  }
});


function isolate(rooms:readonly RoomDef[]):RoomDef[]{
  return rooms.map(d=>{
    const rows=d.rows.map(r=>r.split(''));
    for(const b of boundaries(d)){
      const x=d.x+b.i+b.dx,y=d.y+b.j+b.dy;
      if(rooms.some(n=>ownsCell(n,x-n.x,y-n.y)))continue;
      for(let i=0;i<b.length;i++)rows[b.y+(b.dx?i:0)]![b.x+(b.dy?i:0)]='#';
    }
    return {...d,rows:rows.map(r=>r.join(''))};
  });
}
function tile(room:RoomDef,x:number,y:number,value:string):RoomDef{
  return {...room,rows:room.rows.map((r,i)=>i===y?r.slice(0,x)+value+r.slice(x+1):r)};
}
function edit(room:RoomDef,select:(e:EntDef)=>boolean,patch:Partial<EntDef>):RoomDef{
  return {...room,ents:room.ents?.map(e=>select(e)?{...e,...patch}:e)};
}
const gate=(e:EntDef)=>e.type==='gate'&&e.flag===CAMP_LEDGE_SEAL_FLAG;
const seal=(e:EntDef)=>e.type==='seal';
const ledge=EXPEDITION.find(r=>r.id==='v_ledge')!,camp=EXPEDITION.find(r=>r.id==='p_camp')!;
const malformed='v_ledge → p_camp: не совпадают обе стороны скрытой печати';

test('the exact authored Camp seal connects the Atlas structurally from both sides',()=>{
  const rooms=isolate([ledge,camp]);
  for(const start of ['v_ledge','p_camp'])expect(checkAtlas(rooms,start)).toMatchObject({reachableRooms:2,errors:[]});
});

test.each([
  ['one sealed western tile',tile(ledge,89,7,'#'),camp],
  ['one missing eastern break tile',ledge,tile(camp,0,42,'.')],
  ['upper bypass',tile(ledge,89,5,'?'),tile(camp,0,39,'%')],
  ['wrong proof',edit(ledge,gate,{flag:'a_different_flag'}),camp],
  ['simulation-only proof override',edit(ledge,gate,{need:'ab:hook'}),camp],
  ['missing actual gate', {...ledge,ents:ledge.ents?.filter(e=>!gate(e))},camp],
  ['duplicate gate', {...ledge,ents:[...ledge.ents!,ledge.ents!.find(gate)!]},camp],
  ['nonconcealed gate',edit(ledge,gate,{concealedCampSeal:false}),camp],
  ['short gate',edit(ledge,gate,{h:4}),camp],
  ['inverted seal',ledge,edit(camp,seal,{side:'left'})],
  ['no Wings requirement',ledge,edit(camp,seal,{need:undefined})],
  ['no directional seal',ledge,{...camp,ents:camp.ents?.filter(e=>!seal(e))}],
] satisfies [string, RoomDef, RoomDef][])('Atlas also rejects a corrupt Camp passage: %s',(_name,left,right)=>{
  expect(checkAtlas(isolate([left,right]),'v_ledge').errors).toContain(malformed);
});

test('an ordinary Glacier passage with a BREAK tile is not a structural Atlas link',()=>{
  const glacier=EXPEDITION.find(r=>r.id==='p_glacier')!;
  expect(checkAtlas(isolate([glacier,camp]),'p_camp').errors).toEqual([]);
  expect(checkAtlas(isolate([tile(glacier,13,0,'%'),camp]),'p_camp').errors).toContain('p_camp → p_glacier — разрыв в 13,50');
});
