/** 134 Кош: start from an authentic Continue and act only through real inputs. */
import {expect,type Page} from '@playwright/test';
import {TILE} from '../../src/config';
import {T} from '../../src/engine/tilemap';
import {LAMB_IDS} from '../../src/game/lore';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import type {DialogModal} from '../../src/ui/dialog';
import {ASHT_WATER as water} from '../../src/world/asht-water';
import {healthy,pasture,trail,trailBoot} from './asht-trail-native';
import {byInput,lambFooting,pastureBoot,pastureRead,returnAllWayToPier,stepWestOnTrail,type PastureNative} from './asht-pasture-native';
import {hopToward} from './road-native';
import {D,L,R,U,J,type WellNative} from './well-native';

export const camp='a_camp',salt='a_salt',first='talk:u1',lambPrize='lambs:reward';
export const carriedLambs=Object.fromEntries(LAMB_IDS.map(id=>['lamb:'+id,1]));
type W=Window&{__game:Game};
type Pen={n:number;watering:number};
type Trough={opened:number};
export const campRead=(page:Page,render=false)=>page.evaluate(({tile,rock,camp,salt,water,first,lambPrize,render})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,z=p.player;
  if(render)g.render(1);
  const feet=(e:{y:number;h:number})=>(e.y+e.h)/tile;
  const live=p.ents.filter(e=>!e.dead);
  const samovars=live.filter(e=>'saveId'in e&&e.saveId===camp).map(e=>({x:e.cx/tile,f:feet(e),sitting:'sitting'in e&&e.sitting===true}));
  const talks=live.filter(e=>'id'in e&&e.id==='umed').map(e=>({x:e.cx/tile,f:feet(e)}));
  const pens=live.filter(e=>'watering'in e&&'n'in e).map(e=>({x:e.x/tile,w:e.w/tile,f:feet(e),
    rescued:(e as unknown as Pen).n,water:(e as unknown as Pen).watering}));
  const troughs=live.filter(e=>'part'in e&&e.part==='trough').map(e=>({x:e.x/tile,y:e.y/tile,flowing:(e as unknown as Trough).opened}));
  const preview=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null;
  const dialogue=(p.modal as DialogModal|null)?.script?(p.modal as DialogModal):null;
  const flags=Object.fromEntries([first,lambPrize,water.quest,water.pin,water.flowing,'talk:u3','fixture:unrelated'].map(k=>[k,p.save.flags[k]??0]));
  return {room:p.def.id,lang:p.game.settings.lang,hp:p.hp,ground:z.onGround,wet:z.inWater,air:z.air,x:z.cx/tile,feet:z.bottom/tile,
    coins:p.save.coins,shards:p.save.heartShards,maxHp:p.save.maxHp,abilities:p.save.abilities,player:z.state,teaMenu:!!p.modal&&'sp'in p.modal,
    boosts:p.hitsTaken,deaths:p.save.deaths,deathT:p.deathT,visited:p.save.visited,checkpoint:p.save.saveId,saveRoom:p.save.room,
    hidden:p.def.secret===true,preview,futureSolid:p.def.id===camp&&[6,7,8,9,10].every(y=>p.map.get(0,y)===rock),
    saltVisited:p.save.visited.includes(salt),
    lighting:p.lighting,sense:p.save.equipped.includes('sense'),
    senseGlints:p.parts.life.reduce((n,life,i)=>n+(life>0&&p.parts.colors[p.parts.col[i]!]==='#7dffb0'?1:0),0),
    ghostLoot:live.filter(e=>'revealed'in e&&'key'in e).map(e=>String(e.key)),
    enemies:live.filter(e=>e.enemy).length,samovars,pens,troughs,talks,
    dialogue:dialogue&&{i:dialogue.i,shown:dialogue.shown,full:dialogue.lines[dialogue.i]?.join(' ').length??0,
      lines:dialogue.script.map(l=>l.text)},flags,
    toast:p.toast?.raw??p.toast?.text??null};
},{tile:TILE,rock:T.SOLID,camp,salt,water,first,lambPrize,render});
export const oldCampBoot=(page:Page,data:Partial<SaveData>,lang:Lang='ru')=>trailBoot(page,{room:camp,saveId:camp,
  visited:[camp,pasture,trail],...data},lang);

const safe=(s:Awaited<ReturnType<typeof campRead>>,room:string,f:number,hp=5)=>expect(s,JSON.stringify(s)).toMatchObject({room,...healthy,hp,feet:f});
async function tread(j:PastureNative,room:string,from:number,to:number,f:number){
  await j.walk(from,.24);return hopToward(j.page,j,room,to,f);
}

/** First half still uses the already-published Pier→Trail→Pasture route. */
export async function stagePastureCamp(j:PastureNative,fromPier=true){
  if(fromPier){
    await stepWestOnTrail(j);await lambFooting(j,false);
    await tread(j,pasture,56.5,50.5,28);
    expect((await pastureRead(j.page)).lambFlags).toEqual({});
  }
  await tread(j,pasture,49.5,45.5,25);
  // Grounded west rise. Its lower floor is shared with the old sheep path,
  // but each higher ledge actually belongs to the new route.
  for(const [from,to,f] of [[45.5,43.5,22],[45.5,47.5,19],[47.5,44.5,16],[44.5,45.5,13],[45.5,40.5,11]] as const)await tread(j,pasture,from,to,f);
  await j.walk(2.2,.22);await j.drive([],15);
  safe(await campRead(j.page,true),pasture,11);
}
export async function enterCamp(j:PastureNative){
  await j.through([L],camp,165);await j.drive([],24);
  safe(await campRead(j.page,true),camp,11);
}
export async function returnPasture(j:PastureNative){
  await j.through([R],pasture,290);await j.drive([],20);
  safe(await campRead(j.page,true),pasture,11);
}
export async function downPasture(j:PastureNative){
  await j.walk(45.5,.22);await j.drive([],25);
  for(const f of [16,19,22,25]){
    await j.drive([D,J],2);await j.drive([],29);await j.stand(pasture,f);
  }
  await j.walk(51.5,.25);await j.drive([],25);
  safe(await campRead(j.page),pasture,28);
}
export async function escapePier(j:PastureNative,atMouth?:()=>Promise<unknown>){
  await returnPasture(j);if(atMouth)await atMouth();
  await downPasture(j);
  // Deliberately repeat the live reverse Ram warning on this same room visit.
  // The cast has freshly spawned: elevated approach, then route east after its charge.
  await tread(j,pasture,51.5,57.5,28);
  expect((await pastureRead(j.page)).lambFlags).toEqual({});
  await j.walk(75.5,.24);await j.drive([],16);
  await byInput(j.page,j,[R],s=>s.ram.some(r=>r.move===1&&r.face<0&&r.tell>10),
    'old ram must wind up facing us before the eastward escape',180,1);
  const planted=await byInput(j.page,j,[],s=>s.ground&&s.feet===31&&s.ram.some(r=>r.move===1&&r.tell>0),
    'land on the dry floor while the Ram is still warning',22,1);
  expect(planted).toMatchObject({room:pasture,...healthy,feet:31});
  await byInput(j.page,j,[],s=>s.ram.some(r=>r.move===1&&r.tell>0&&r.tell<=8),
    'time the east jump to the closing westward charge',38,1);
  await hopToward(j.page,j,pasture,planted.x+6.2,31);
  expect(await pastureRead(j.page)).toMatchObject({room:pasture,...healthy});
  await returnAllWayToPier(j);
}

export async function openUmed(page:Page,j:WellNative){
  const {talks}=await campRead(page);
  expect(talks).toHaveLength(1);
  await j.walk(talks[0]!.x,.2);await j.drive([],8);await j.drive([U],1);
  await expect.poll(async ()=>(await campRead(page)).dialogue,{timeout:4000}).not.toBeNull();
  return (await campRead(page)).dialogue!;
}

export async function finishUmed(page:Page,j:WellNative,stopAtLast=false){
  for(let n=0;n<50;n++){
    const s=(await campRead(page)).dialogue;
    if(!s){expect(stopAtLast,'last line must remain unconfirmed').toBe(false);return;}
    await j.drive([],10);
    const now=(await campRead(page)).dialogue;
    if(now&&stopAtLast&&now.i===now.lines.length-1&&now.shown>=now.full)return;
    await j.drive(['Enter'],1);
  }
  throw Error('Umed conversation has not reached the expected line');
}

export async function saveCamp(page:Page,j:WellNative){
  const {samovars}=await campRead(page);
  expect(samovars).toHaveLength(1);
  await j.walk(samovars[0]!.x,.2);await j.drive([],8);await j.drive([U],1);
  expect(await campRead(page)).toMatchObject({room:camp,checkpoint:camp,saveRoom:camp,player:'sit',
    ...healthy,samovars:[expect.objectContaining({sitting:true,f:11})]});
  await expect.poll(async()=>(await campRead(page)).teaMenu,{timeout:4000}).toBe(true);
  await j.drive([],12);await j.drive(['Escape'],1);await j.drive([],8);
  expect(await campRead(page)).toMatchObject({teaMenu:false,player:'normal'});
}

export async function inspectPen(j:PastureNative){
  const hp=(await campRead(j.page)).hp;
  await j.walk(23.5,.21);await j.drive([],23);safe(await campRead(j.page),camp,14,hp);
  for(const f of [17,20]){
    await j.drive([D,J],2);await j.drive([],29);safe(await campRead(j.page),camp,f,hp);
  }
  await j.walk(14.5,.2);await j.drive([],20);
  const s=await campRead(j.page,true);
  safe(s,camp,20,hp);expect(s.pens).toHaveLength(1);expect(s.troughs).toHaveLength(1);
  expect(s.pens[0]!.f).toBe(20);expect(s.troughs[0]!.y).toBe(19);
}
export async function upFromPen(j:PastureNative){
  for(const [from,to,f] of [[18.5,20.5,17],[23.5,24.5,14],[24.5,27.5,11]] as const)await tread(j,camp,from,to,f);
}

export async function fromPierToCamp(page:Page,save:Partial<SaveData>={},lang:Lang='ru'){
  const j=await pastureBoot(page,save,lang);
  await stagePastureCamp(j);await enterCamp(j);
  expect((await pastureRead(page)).room).toBe(camp);
  return j;
}
