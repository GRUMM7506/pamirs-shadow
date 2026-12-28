import assert from 'node:assert/strict';
import {test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Player} from '../src/game/player';
import {Play} from '../src/game/play';
import {ShadeCoins} from '../src/game/entities/items';
import {deserialize,newSave,serialize} from '../src/game/save';
import {drawWorldMap} from '../src/ui/mapview';
import {icon} from '../src/ui/icons';
import {drawRooms,droppedCoinsMapCell} from '../src/ui/worldmap';
import {CELL_H,CELL_W,mapAnchor,ownsCell,parseRoom,type RoomDef} from '../src/world/room';
import {allRooms,getRoom,putRoom} from '../src/world/world';
import {run,TestHost} from './helpers';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>mode);
vi.hoisted(()=>{
  class Canvas {
    width=1;height=1;
    constructor(w=1,h=1){this.width=w;this.height=h;}
    getContext(){
      return new Proxy({
        createImageData:(w:number,h:number)=>({data:new Uint8ClampedArray(w*h*4)}),
        createRadialGradient:()=>({addColorStop(){}}),
      },{get(t,k){return Reflect.get(t,k)??(()=>{});}});
    }
  }
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=Canvas;
  (globalThis as {document?:unknown}).document??={createElement:()=>new Canvas()};
  (globalThis as {ImageData?:unknown}).ImageData??=class{
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});
const pw=CELL_W*TILE,ph=CELL_H*TILE;
const oldMask=['000111','000100','000111','111101','000001','000001','000011'];
const trimmedMask=['000000','000000','000000','000000','000000','000000','000011'];
function host(def:RoomDef,x=130.5,f=113){
  const map=parseRoom(def).map,player=new Player(),s=newSave();
  player.place(x*TILE-player.body.w/2,f*TILE-player.body.h);
  run(player,new TestHost(map),8,()=>0);
  s.room=def.id;s.visited=[def.id];s.coins=41;
  const p={def,map,player,save:s,ents:[],rush:false,rules:{keepCoins:false},permadeath:false,slot:-1,
    toastMsg(){},parts:{burst(){}}} as unknown as Play;
  return p;
}
function checkRender(p:Play,expected:[number,number]|null,large=36){
  const before=serialize(p.save),rect={x:0,y:0,w:600,h:400},cam={cx:p.def.x+3,cy:p.def.y+3,z:1};
  const cw=large,ch=20,ox=rect.w/2-cam.cx*cw,oy=rect.h/2-cam.cy*ch;
  const pixels:number[][]=[],sprites:number[][]=[],coin=icon('coins');
  const c=new Proxy({
    fillStyle:'',
    fillRect(x:number,y:number,w:number,h:number){if(this.fillStyle==='#c8a0ff'&&w===3&&h===2)pixels.push([x,y,w,h]);},
    drawImage(image:unknown,...args:number[]){if(image===coin)sprites.push(args);},
  },{get(t,k){return Reflect.get(t,k)??(()=>{});}}) as unknown as CanvasRenderingContext2D;
  assert.deepEqual(droppedCoinsMapCell(p),expected);
  drawRooms(c,p,ox,oy,cw,ch,0,true);
  if(expected){
    const x=ox+expected[0]*cw,y=oy+expected[1]*ch;
    assert.deepEqual(pixels,[[Math.round(x)-1,Math.round(y),3,2]]);
  }else assert.deepEqual(pixels,[]);
  const normal=mode.expedition&&!mode.atlas&&!p.rush?expected:expected&&[expected[0],expected[1]+.02] as [number,number];
  drawWorldMap(c,p,rect,cw,ch,cam,0,false);
  assert.deepEqual(sprites,normal?[[Math.round(ox+normal[0]*cw-coin.width/2),Math.round(oy+normal[1]*ch-coin.height/2)]]:[]);
  assert.equal(serialize(p.save),before,'map paint does not touch the purse/save');
}
test('safe-body death receipt and both map renderers stay exact before/after the 14 solid Snow Bowl cells retire',()=>{
  const current=getRoom('p_bowl')!;
  try{
    for(const footprint of [oldMask,trimmedMask]){
      const def={...current,footprint};putRoom(def);
      const p=host(def);
      assert.equal(p.player.onGround,true);assert.equal(p.player.bottom,113*TILE);
      assert.equal(p.map.solidRect(p.player.x,p.player.y,p.player.body.w,p.player.body.h),false);
      Play.prototype.die.call(p);
      const dr=p.save.dropped!;
      assert.deepEqual(dr,{room:'p_bowl',x:2083,y:1788,amount:20});
      assert.equal(p.save.coins,21);
      const projected:[number,number]=[def.x+p.player.cx/p.map.pw*def.w,def.y+p.player.cy/p.map.ph*def.h];
      checkRender(p,projected);
      const shade=new ShadeCoins(dr.x,dr.y,dr.amount);
      shade.onTouch(p);shade.onTouch(p);
      assert.equal(p.save.coins,41);assert.equal(p.save.dropped,null);
      checkRender(p,null);
      const [ax,ay]=mapAnchor(def);
      assert.equal(ownsCell(def,Math.floor(ax),Math.floor(ay)),true);
      const anchor:[number,number]=[def.x+ax,def.y+ay];
      for(const broken of [
        {room:def.id,amount:20},
        {...dr,x:NaN},{...dr,y:Infinity},{...dr,x:'2083'},
        {...dr,x:pw*6},{...dr,y:-20},{...dr,x:28,y:28},
      ]){
        p.save.dropped=deserialize(JSON.stringify({...p.save,dropped:broken})).dropped;
        checkRender(p,anchor);
      }
      // A previously owned solid northern cell can be dropped by an imported legacy record.
      p.save.dropped={...dr,x:3.5*pw-p.player.body.w/2,y:.5*ph-p.player.body.h/2};
      checkRender(p,footprint===oldMask?[def.x+3.5,def.y+.5]:anchor);
    }
    const p=host(getRoom('p_bowl')!);
    p.save.dropped={room:'p_bowl',x:2083,y:1788,amount:20};
    p.save.visited=[];p.save.flags['map:pamir']=1;
    checkRender(p,null);
    p.save.dropped.room='no-such-room';checkRender(p,null);
    p.save.dropped.room='rim_neon_cache';p.save.visited=['rim_neon_cache'];checkRender(p,null);
  }finally{putRoom(current);}
});
test('existing full rectangle and legal negative half-body seam; old map modes retain their precise distinct marker positions',()=>{
  const def=allRooms().find(r=>r.w>1&&(!r.footprint||r.footprint.every(row=>/^1+$/.test(row))))!;
  assert.ok(def);
  const p=host(def,2,2);
  p.save.dropped={room:def.id,x:-p.player.body.w/2,y:0,amount:20};
  checkRender(p,[def.x,def.y+p.player.body.h/2/ph]);
  const [ax,ay]=mapAnchor(def);
  p.save.dropped.x=-100;
  checkRender(p,[def.x+ax,def.y+ay]);
  const bowl=getRoom('p_bowl')!;
  p.save.dropped.room=bowl.id;
  p.save.visited=[];
  try{
    mode.expedition=false;checkRender(p,[bowl.x+.5,bowl.y+.7]);
    mode.expedition=true;mode.atlas=true;checkRender(p,[bowl.x+.5,bowl.y+.7]);
    mode.atlas=false;Object.assign(p,{rush:{}});checkRender(p,[bowl.x+.5,bowl.y+.7]);
  }finally{mode.expedition=true;mode.atlas=false;}
});
