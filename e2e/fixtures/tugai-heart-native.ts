/** Real 131 input on the saved Expedition route. All game probes are read-only. */
import {expect,type Page} from '@playwright/test';
import {TILE} from '../../src/config';
import {BIT} from '../../src/engine/input';
import {T} from '../../src/engine/tilemap';
import type {Albasty} from '../../src/game/entities/bosses2';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {Lang} from '../../src/game/settings';
import {coins as oxbowCoins,dryDrop,oxbow,oxbowBoot,vessel as oxbowVessel} from './oxbow-native';
import {groveLowerBank,poplars,reeds,reedsDownToGroveMouth,reedsIntoGrove} from './poplars-native';
import {D,J,L,R,type WellNative} from './well-native';

export const heart='t_heart',flag='boss:albasty',purse='coins:t_heart:54,14',vessel='vessel:t_heart:56,14';
export const rewards=[purse,vessel] as const;
export const dry={hp:5,ground:true,wet:false,headWet:false,air:600,deaths:0};
type W=Window&{__game:Game;__dripSaveWrites:number};
type Entity=Play['ents'][number]&{key:string;revealed?:(p:Play)=>boolean;poolRevealed?:(p:Play)=>boolean};
type BootOpts=Parameters<typeof oxbowBoot>[1];

export const storedHeart=(page:Page)=>page.evaluate(()=>JSON.parse(localStorage.getItem('expedition4:pamir_shadow_slot_0')??'{}'));
export const readHeart=(page:Page)=>page.evaluate(({hero,flag,rewards,oxbow,willow,stone,water,tile})=>{
  const w=window as unknown as W,p=w.__game.scene as Play,z=p.player;
  const boss=p.ents.find(e=>!e.dead&&'bossId'in e&&e.bossId==='albasty') as Albasty|undefined;
  const displayed=(e:Entity)=>{
    const ctx=new OffscreenCanvas(128,96).getContext('2d');
    if(!ctx)throw Error('Expected disposable browser canvas');
    e.render(ctx as unknown as CanvasRenderingContext2D,p,64,48);
    return ctx.getImageData(0,0,128,96).data.some((n,i)=>i%4===3&&n>0);
  };
  const loot=rewards.map(key=>{
    const e=p.ents.find(e=>!e.dead&&'key'in e&&e.key===key) as Entity|undefined;
    if(!e)return null;
    let glow=0;
    e.lights(new Proxy(p,{get:(target,k)=>k==='lightLayer'?{add:()=>{glow++;}}:Reflect.get(target,k,target)}));
    const visible=e.revealed?.(p)??e.poolRevealed?.(p)??true;
    return {key,x:e.cx/tile,visible,drawn:displayed(e),glow};
  });
  const gates=p.ents.flatMap(e=>{
    if(!('flag'in e)||!('solid'in e)||!('open'in e))return [];
    const box=e.solid as {x:number;y:number;h:number;w:number;active:boolean};
    return [{flag:e.flag,x:box.x/tile,y:box.y/tile,h:box.h/tile,w:box.w/tile,active:box.active}];
  });
  const preview=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null;
  return {room:p.def.id,x:z.cx/tile,y:z.cy/tile,feet:z.bottom/tile,ground:z.onGround,wet:z.inWater,
    headWet:p.map.at(z.cx,z.body.y+2)===water,air:z.air,locked:p.lockedDoors,preview,
    willowClosed:p.def.id===oxbow&&willow.every(x=>p.map.get(x,50)!==stone)&&
      gates.some(g=>g.flag==='ab:double'&&g.x===103&&g.y===50&&g.w===4&&g.h===1&&g.active),
    armor:p.save.difficulty,abilities:p.save.abilities,hp:p.hp,hits:p.hitsTaken,deaths:p.save.deaths,checkpoint:p.save.saveId,
    coins:p.save.coins,light:p.light,lightMax:p.save.lightMax,lighting:p.lighting,sense:p.save.equipped.includes('sense'),
    cover:p.fakeAlpha,collected:p.save.collected,bosses:p.save.bosses,visits:p.save.visited,writes:w.__dripSaveWrites,
    victory:p.save.flags[flag]??0,gates,loot,rewards:rewards.filter(key=>p.save.collected.includes(key)),
    boss:boss?{x:boss.cx/tile,y:boss.cy/tile,hp:boss.hp,max:boss.maxHp,awake:boss.awake,phase:boss.phase,
      intro:boss.introT,dying:boss.dyingT,move:boss.state,t:boss.stateT,tell:boss.windup,sunk:boss.sunk,
      retort:boss.retortT,visible:boss.cx>=p.cam.x&&boss.cx<=p.cam.x+p.cam.viewW}:null,
    knownHeart:p.save.visited.includes(hero)};
},{hero:heart,flag,rewards,oxbow,willow:[103,104,105,106],stone:T.SOLID,water:T.WATER,tile:TILE});

export async function approachHeart(source:WellNative,deaths=0){
  const j:WellNative=deaths===0?source:{...source,stand:async(room,bottom)=>{
    const s=await source.state();
    expect(s).toMatchObject({room,bottom,grounded:true,hp:5,wet:false,air:600,deaths});
    return s;
  },through:(keys,to,frames=180)=>crossMeasured(source,keys,to,frames,deaths)};
  if(deaths===0)await reedsIntoGrove(j);
  else{
    await reedsDownToGroveMouth(j);
    await j.through([D,J],poplars,85);await j.drive([],24);await j.stand(poplars,2);
  }
  await groveLowerBank(j);
  await j.walk(37.5,.23);await j.drive([],20);await j.stand(poplars,28);
  for(const f of [31,34,37,40,43])await dryDrop(j,poplars,f);
  await j.walk(44.5,.24);
  for(const f of [46,49])await dryDrop(j,poplars,f);
  await j.through([D,J],oxbow,85);await j.drive([],24);await j.stand(oxbow,2);
  await j.walk(14.5,.24);
  for(const f of [5,8,11,14,17,20,23,26])await dryDrop(j,oxbow,f);
  for(const [x,f] of [[60.5,26],[68.5,28],[80.5,30]] as const){
    await j.walk(x,.24);await j.drive([],22);await j.stand(oxbow,f);
  }
  await j.walk(88.5,.21);await j.stand(oxbow,30);
  await j.hop(R,5,26,24);
  await j.stand(oxbow,28);await j.walk(114.5,.25);
}

export async function atHeart(page:Page,opts:BootOpts={},lang:Lang='ru'){
  const j=await oxbowBoot(page,opts,lang,reeds);
  await j.boot();await approachHeart(j);return j;
}
async function crossMeasured(j:WellNative,keys:string[],to:string,frames:number,deaths:number){
  const air=await j.drive(keys,frames,to),s=await j.state();
  expect(s,JSON.stringify(s)).toMatchObject({room:to,deaths});
  expect(air).toBeGreaterThan(0);
  return s;
}
export async function crossHeart(j:WellNative,direction:'in'|'out',dashing=false){
  const expected=direction==='in'?heart:oxbow;
  const keys=[direction==='in'?R:L],before=await j.state();
  await crossMeasured(j,dashing?[...keys,'KeyC']:keys,expected,direction==='in'?170:450,before.deaths);
  await j.drive([],24);
  const s=await j.state();
  expect(s).toMatchObject({room:expected,grounded:true,wet:false,air:600,bottom:direction==='in'?11:28});
  return s;
}
export async function heartUntil(page:Page,j:WellNative,keys:string[],label:string,
  ok:(s:Awaited<ReturnType<typeof readHeart>>)=>boolean,limit=420,batch=4){
  for(let f=0;f<=limit;f+=batch){
    const s=await readHeart(page);
    if(ok(s))return s;
    await j.drive(keys,batch);
  }
  throw Error(label+': '+JSON.stringify(await readHeart(page)));
}

export async function wakeHeart(page:Page,j:WellNative){
  const live=await heartUntil(page,j,[R],'walk until the arena really wakes',s=>s.boss?.awake===true,520,2);
  expect(live).toMatchObject({room:heart,locked:true,victory:0,deaths:0,hp:5});
  return heartUntil(page,j,[],'wait for the combat grille to close',s=>s.gates.some(g=>g.flag===flag&&g.active),60,2);
}

/** Observe game state to steer; feed only genuine native controller bits. No entity or save changes. */
export async function winHeart(page:Page){
  return page.evaluate(({m,flag})=>{
    const game=(window as unknown as W).__game,p=game.scene as Play,b=p.bossActive as Albasty;
    if(!b||b.bossId!=='albasty')throw Error('No live Albasty encounter');
    const oldPlayback=game.input.playback,oldIndex=game.input.playIndex;
    const phases=new Set<number>(),states=new Set<number>(),loss:Array<[number,number,number,number]>=[];
    const beginDeath=p.save.deaths;
    let hp=p.hp,n=0,hits=0,lastBoss=b.hp;
    try{
      for(;n<26000&&game.scene===p&&p.save.deaths===beginDeath&&p.hp>0&&!(p.save.flags[flag]??0);n++){
        const z=p.player,x=z.cx/16,feet=z.bottom/16,dx=(b.cx-z.cx)/16,dist=Math.abs(dx);
        let keys=0;const go=(target:number)=>{if(Math.abs(target-x)>.27)keys|=(target>x?m.right:m.left);};
        if(b.introT>0||b.dyingT>0){/* remain still while the scene introduces or finalizes */}
        else if(b.state===6&&b.retortT===0){
          if(dist>1.45||dist>.75&&Math.sign(dx)!==z.facing)go(b.cx/16);
          if(dist<2.2&&feet>=14.9&&n%9===0)keys|=m.attack;
        }else{
          // The red arc starts and ends inside these banks. Wait out the real attack and the retaliation.
          go(x<77?57.5:95);
        }
        game.input.playback=[keys];game.input.playIndex=0;game.update();
        phases.add(b.phase);states.add(b.state);
        if(b.hp<lastBoss){lastBoss=b.hp;hits++;}
        if(p.hp<hp)loss.push([n,p.hp,b.state,x]);
        hp=p.hp;
      }
    }finally{game.input.playback=oldPlayback;game.input.playIndex=oldIndex;}
    return {n,hits,deaths:p.save.deaths,hp:p.hp,bossHp:b.hp,won:p.save.flags[flag]??0,phases:[...phases],states:[...states],loss};
  },{m:BIT,flag});
}

export async function checkpointDeath(page:Page){
  return page.evaluate(id=>{
    const g=(window as unknown as W).__game,old=g.input.playback,index=g.input.playIndex;
    const start=g.scene as Play,initial=start.save.deaths,losses:number[]=[];
    let hp=start.hp;
    try{
      for(let i=0;i<6500;i++){
        g.input.playback=[0];g.input.playIndex=0;g.update();
        const p=g.scene as Play;
        if(p.hp<hp)losses.push(p.hp);
        hp=p.hp;
        if(p.save.deaths===initial+1&&p.def.id!==id&&hp===5)break;
      }
    }finally{g.input.playback=old;g.input.playIndex=index;}
    return losses;
  },heart);
}

export const offRouteRewards=[oxbowCoins,oxbowVessel] as const;
