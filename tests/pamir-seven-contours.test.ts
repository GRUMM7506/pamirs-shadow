import {createHash} from 'node:crypto';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import type {SaveData} from '../src/game/save';
import {makePamirObservatory,isAuthoredObservatory,observatoryCheckpoint} from '../src/world/expedition-observatory';
import {makeObservatoryBeacon,observatoryBeaconCheckpoint} from '../src/world/expedition-observatory-beacon';
import {isAuthoredObservatoryBeacon,observatoryBackReady} from '../src/world/observatory-beacon-route';
import {makeObservatoryShutter,observatoryShutterCheckpoint} from '../src/world/expedition-observatory-shutter';
import {isAuthoredObservatoryShutter,observatoryBeaconLinked} from '../src/world/observatory-shutter-route';
import {makePamirReturnVane,isAuthoredReturnVane,returnVaneCheckpoint,returnVaneHasClearPull,RETURN_VANE_LAYOUT} from '../src/world/expedition-return-vane';
import {makeReliefLedge,isAuthoredReliefLedge,reliefLedgeCheckpoint} from '../src/world/expedition-relief-ledge';
import {makeReliefShelter,isAuthoredReliefShelter,reliefShelterCheckpoint} from '../src/world/expedition-relief-shelter';
import {makePamirPeak,isAuthoredPamirPeak,pamirPeakCheckpoint,pamirLeopardWon,pamirPeakWake} from '../src/world/expedition-pamir-peak';
import {makePamirCopper} from '../src/world/expedition-pamir-copper';
import {makeWatchRear} from '../src/world/expedition-watch-rear';
import {makeOpticsShaft} from '../src/world/expedition-optics-shaft';
import {LENS_GATE} from '../src/world/lens-route';
import {PAMIR_COPPER_ENTRY_GATE,PAMIR_COPPER_EXIT_GATE} from '../src/world/copper-route';
import {pamirChasmPeakUnlocked} from '../src/world/expedition-pamir-chasm';
import {copperLinked,copperGateProof,copperCheckpoint} from '../src/story/expedition-copper-route';
import {opticsShaftLinked,opticsShaftGateProof} from '../src/story/expedition-optics-shaft-checkpoint';
import {expeditionObservatoryArchitecture} from '../src/gfx/expedition-observatory';
import {opticsShaftArchitecture} from '../src/gfx/expedition-optics-shaft';
import {expeditionObservatoryBeaconArchitecture,expeditionWatchBeaconBraces} from '../src/gfx/expedition-observatory-beacon';
import {expeditionObservatoryShutterArchitecture} from '../src/gfx/expedition-observatory-shutter';
import {expeditionPamirPeakArchitecture} from '../src/gfx/expedition-pamir-peak';
import {expeditionReliefShelterArchitecture,expeditionReturnVaneArchitecture,pamirArchitecture} from '../src/gfx/pamir-architecture';
import {pamirCopperArchitecture} from '../src/gfx/expedition-pamir-copper';
import {checkRoomShape,ownsCell,mapAnchor,parseRoom,CELL_H,CELL_W,type RoomDef} from '../src/world/room';
import {mask,run,TestHost} from './helpers';

vi.mock('../src/audio/sound',()=>({sound:{sfx:vi.fn()}}));
const sha=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
type Case={fn:(...v:boolean[])=>RoomDef;auth:(r:RoomDef)=>boolean;n:number;old:string;now:string;retired:[number,number][];pin:[number,number];hash:string};
const cases:Case[]=[
  {fn:makePamirObservatory,auth:isAuthoredObservatory,n:3,old:'0010/1111/0110/0110',now:'0000/0110/0110/0110',retired:[[2,0],[0,1],[3,1]],pin:[1.5,1.5],hash:'d14ed47938e08c23c90b781a89d8c27210a3a2f1f4548d5865e8d657527621ab'},
  {fn:makeObservatoryBeacon,auth:isAuthoredObservatoryBeacon,n:2,old:'11/01/01',now:'11/01/00',retired:[[1,2]],pin:[1.5,1.5],hash:'9dc1754d4f6d6417afe56c1ccca5cfed908d8d03026c6d71031d7b51f64ab85a'},
  {fn:makeObservatoryShutter,auth:isAuthoredObservatoryShutter,n:2,old:'011/110/010',now:'011/110/000',retired:[[1,2]],pin:[1.5,1.5],hash:'5dfb4a1f30b3f3e757a6d88c10e30958304589b2b0596f65a677c8a618e26745'},
  {fn:makePamirReturnVane,auth:isAuthoredReturnVane,n:3,old:'1111/0001',now:'1111/0000',retired:[[3,1]],pin:[1.5,.5],hash:'919f0d52b2ae1f064a6c50eea3419fc40139d428e4db0e639ba0b2e3bf026e27'},
  {fn:makeReliefLedge,auth:isAuthoredReliefLedge,n:2,old:'001/111/001',now:'001/111/000',retired:[[2,2]],pin:[1.5,1.5],hash:'102f5cfc384f35568afb89f605fa3f2275334f7ab69737256cf5bda12deee6e9'},
  {fn:makeReliefShelter,auth:isAuthoredReliefShelter,n:2,old:'11/01/01',now:'11/01/00',retired:[[1,2]],pin:[1.5,1.5],hash:'31cfaa4f720340cd3789202d030a36604c9d37700d4bf9f28f8c8cd1de7865b8'},
  {fn:makePamirPeak,auth:isAuthoredPamirPeak,n:3,old:'1111111/0100010',now:'0111111/0100010',retired:[[0,0]],pin:[3.5,.5],hash:'04f75a7a37c30844402d227ac273f7e37f1b49cb9eccca75066cad8242ffb6fa'},
];

test('all forty official builder variants retain exact raw collision, entity and decoration bytes; nine false map cells are no longer owned',()=>{
  for(const c of cases){
    const variants=[];
    for(let i=0;i<1<<c.n;i++){
      const r=c.fn(...Array.from({length:c.n},(_,j)=>!!(i&(1<<j)))),{map}=parseRoom(r);
      variants.push([r.rows,r.ents,r.decorations]);
      expect(r.footprint?.join('/')).toBe(c.now);
      expect(mapAnchor(r)).toEqual(c.pin);expect(checkRoomShape(r)).toEqual([]);
      expect(c.auth(r)).toBe(true);
      expect(c.auth({...r,id:'other'})).toBe(false);
      expect(c.auth({...r,footprint:c.old.split('/')})).toBe(false);
      for(const [cx,cy] of c.retired){
        expect(ownsCell(r,cx,cy)).toBe(false);
        for(let y=cy*CELL_H;y<(cy+1)*CELL_H;y++)for(let x=cx*CELL_W;x<(cx+1)*CELL_W;x++){
          expect(r.rows[y]?.[x]).toBe('#');expect(map.get(x,y)).toBe(T.SOLID);
        }
      }
    }
    expect(sha(variants),c.now).toBe(c.hash);
  }
});

test('real Copper, Beacon and Lens links retain independent proof, old return and Leopard checkpoint policies',()=>{
  const star=makePamirObservatory(true,true,true),beacon=makeObservatoryBeacon(true,true),sh=makeObservatoryShutter(true,true),vane=makePamirReturnVane(true,true,true),copper=makePamirCopper(true,true),lens=makeOpticsShaft(true,true);
  expect(observatoryBeaconLinked(sh,beacon)).toBe(true);
  expect(copperLinked(copper,sh,'shutter')).toBe(true);expect(copperLinked(copper,vane,'vane')).toBe(true);
  expect(opticsShaftLinked(lens,star,'star')).toBe(true);
  const proof:Pick<SaveData,'flags'|'bosses'|'abilities'|'visited'|'saveId'>={flags:{p_watch_route_ready:1,pamir_rope_set:1,pamir_relief_done:1,p_return_report_sent:1,p_observatory_shutter:1,[LENS_GATE]:1},bosses:['dark','leopard'],abilities:['hook'],visited:['p_star','p_star_shutter','p_return_vane','p_copper'],saveId:'c_roof'};
  expect(observatoryCheckpoint(proof)).toBe('p_star');
  expect(observatoryShutterCheckpoint(proof)).toBe('p_star_shutter');
  expect(observatoryBeaconCheckpoint(proof)).toBe('p_star_beacon');
  expect(reliefLedgeCheckpoint(proof)).toBe('p_relief_ledge');
  expect(returnVaneCheckpoint(proof)).toBe('p_return_vane');
  expect(reliefShelterCheckpoint(proof)).toBe('p_relief_shelter');
  expect(pamirPeakCheckpoint(proof)).toBe('p_peak');
  expect(pamirChasmPeakUnlocked(proof)).toBe(true);
  expect(pamirLeopardWon(proof)).toBe(true);
  expect(observatoryBackReady(proof)).toBe(true);
  expect(copperGateProof(sh,PAMIR_COPPER_ENTRY_GATE,proof,[13,33],copper,sh,vane)).toBe(true);
  expect(copperGateProof(vane,PAMIR_COPPER_EXIT_GATE,proof,[43,0],copper,sh,vane)).toBe(false);
  expect(copperGateProof(vane,PAMIR_COPPER_EXIT_GATE,{...proof,flags:{...proof.flags,[PAMIR_COPPER_EXIT_GATE]:1}},[43,0],copper,sh,vane)).toBe(true);
  expect(copperGateProof(vane,PAMIR_COPPER_EXIT_GATE,{...proof,flags:{...proof.flags,[PAMIR_COPPER_EXIT_GATE]:2}},[43,0],copper,sh,vane)).toBe(false);
  expect(copperCheckpoint(proof,{copper,shutter:sh,vane})).toBe('p_copper');
  expect(opticsShaftGateProof(star,LENS_GATE,proof)).toBe(true);
  const noWin={...proof,bosses:['dark']};
  expect(observatoryCheckpoint(noWin)).toBe('p_peak');
  expect(observatoryBackReady(noWin)).toBe(false);
  expect(copperGateProof(sh,PAMIR_COPPER_ENTRY_GATE,noWin,[13,33],copper,sh,vane)).toBe(false);
  expect(opticsShaftGateProof(star,LENS_GATE,noWin)).toBe(false);
  const noRescue={...proof,flags:{...proof.flags,pamir_relief_done:0}};
  expect(pamirChasmPeakUnlocked(noRescue)).toBe(false);
  expect(returnVaneCheckpoint(noRescue)).toBe('p_relief_winch');
  const noHook:typeof proof={...proof,abilities:[]};
  expect(pamirChasmPeakUnlocked(noHook)).toBe(false);expect(reliefLedgeCheckpoint(noHook)).toBe('p_shrine');
  const notYet={...proof,bosses:['dark']};
  expect(pamirPeakWake({cx:152*TILE,bottom:14*TILE,onGround:true},notYet)).toBe(true);
  expect(pamirPeakWake({cx:152*TILE,bottom:14*TILE,onGround:false},notYet)).toBe(false);
  expect(pamirPeakWake({cx:152*TILE,bottom:14*TILE,onGround:true},proof)).toBe(false);
});

function fixture(r:RoomDef,x0:number,f0:number){
  const p=new Player(),h=new TestHost(parseRoom(r).map,[]);
  const tick=(n:number,...keys:Parameters<typeof mask>)=>run(p,h,n,()=>mask(...keys));
  const x=()=>p.cx/TILE,f=()=>p.bottom/TILE;
  const stand=(floor:number)=>expect([f(),p.onGround,p.inWater],`x=${x()}`).toEqual([floor,true,false]);
  const walk=(to:number,tol=.24)=>{
    for(let i=0;i<65;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(62,Math.floor((Math.abs(d)-tol)*6))),d>0?'right':'left');tick(7);
    }
    throw Error('walk '+to+' from '+x()+' / '+f());
  };
  p.place(x0*TILE-p.body.w/2,f0*TILE-p.body.h);tick(5);
  return {p,h,tick,stand,walk,x,f};
}

test('actual no-kit Player input still visits the dome, old concealed lookout and safe return without a gift',()=>{
  const j=fixture(makePamirObservatory(true,true,true),31.5,45);
  j.walk(44.5);j.stand(45);j.tick(36,'jump');j.tick(12);j.stand(43);
  j.walk(47.6);j.tick(6,'jump');j.tick(21,'right','jump');j.tick(35);j.stand(42);
  j.walk(66.5);j.stand(42);
  j.walk(47.5);j.tick(20);j.stand(43);j.walk(42.5);j.tick(20);j.stand(45);
  j.walk(44.5);j.tick(25,'down');j.tick(10);j.stand(48);
  for(const f of [51,54]){j.tick(2,'down','jump');j.tick(24);j.stand(f);}
  j.walk(51.5);j.stand(54);j.walk(68.5);j.stand(54);
  expect(j.h.map.at(j.p.cx,j.p.cy)).toBe(T.FAKE);
  j.walk(44.5);for(const f of [51,48,45]){j.tick(36,'jump');j.tick(12);j.stand(f);}
  j.walk(31.5);j.stand(45);expect(j.h.events).not.toContain('hazard');
});

test('real quiet shelter remains optional, with all original drop and ascent treads and no-kit return',()=>{
  const j=fixture(makeReliefShelter(true,true),55.5,11);
  j.walk(2.5);j.stand(11);j.walk(37.5);j.stand(11);
  j.tick(25,'down');j.tick(8);j.stand(14);
  for(const f of [17,20,23,26]){j.tick(2,'down','jump');j.tick(24);j.stand(f);}
  j.walk(45.5);j.stand(26);j.walk(37.5);
  for(const f of [23,20,17,14,11]){j.tick(36,'jump');j.tick(12);j.stand(f);}
  j.walk(55.5);j.stand(11);expect(j.h.events).not.toContain('hazard');
});

test('real ledge and vane intentional misses retain their dry recovery from both sides and the old signal direction',()=>{
  const l=fixture(makeReliefLedge(true,true),50.5,32);
  l.tick(10,'jump');l.tick(13,'left','jump');l.tick(35);l.stand(30);
  l.walk(48.3);l.tick(8,'jump');l.tick(15,'left','jump');l.tick(35);l.stand(28);l.walk(2.5);l.stand(28);
  const r=fixture(makeReliefLedge(true,true),50.5,32);
  r.tick(10,'jump');r.tick(15,'right','jump');r.tick(35);r.stand(30);
  r.walk(54.1);r.tick(6,'jump');r.tick(17,'right','jump');r.tick(35);r.stand(27);
  const v=fixture(makePamirReturnVane(true,true,true),4.5,11);
  v.walk(17.5);v.stand(11);v.walk(21.5);v.tick(15);v.stand(15);
  v.walk(19.5);v.tick(36,'jump');v.tick(12);v.stand(13);
  v.tick(7,'jump');v.tick(27,'left','jump');v.tick(33);v.stand(11);
  v.walk(RETURN_VANE_LAYOUT.launch[0]);
  const [tx,ty]=RETURN_VANE_LAYOUT.ring;
  expect(returnVaneHasClearPull(v.h.map,v.p.cx,v.p.cy,(tx+.5)*TILE,(ty+.5)*TILE)).toBe(true);
  v.walk(2.5);v.stand(11);
  for(const j of [l,r,v])expect(j.h.events).not.toContain('hazard');
});

test('real Peak lower tread ascent and backward escape preserve the original encounter floor',()=>{
  const j=fixture(makePamirPeak(true,true,true),164.5,29);
  j.stand(29);
  for(const f of [26,23,20,17,14]){j.tick(34,'jump');j.tick(10);j.stand(f);}
  j.walk(174);j.stand(14);j.walk(157.8);j.stand(14);j.walk(164.5);
  for(const f of [17,20,23,26,29,31]){j.tick(2,'down','jump');j.tick(25);j.stand(f);}
  j.tick(2,'down','jump');j.tick(25);expect(j.p.y).toBeGreaterThan(33*TILE);
  expect(j.h.events).not.toContain('hazard');
});

test('the actual eleven named painter paths, including both secret Copper collars, retain pre-change pixel and primitive hashes',()=>{
  class Canvas {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
    getContext(){return {createImageData:(w:number,h:number)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:(img:{data:Uint8ClampedArray})=>{this.data.set(img.data);}};}
  }
  vi.stubGlobal('OffscreenCanvas',Canvas);
  const raster=(paint:((ctx:CanvasRenderingContext2D,g:never[])=>void)|undefined)=>{
    const marks:unknown[]=[],glows:never[]=[];
    const ctx={fillStyle:'',strokeStyle:'',lineWidth:0,a:undefined as [number,number]|undefined,b:undefined as [number,number]|undefined,
      save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push(['fill',x,y,w,h,this.fillStyle]);},
      drawImage(c:Canvas,x:number,y:number){marks.push(['image',x,y,c.width,c.height,createHash('sha256').update(c.data).digest('hex')]);},
      beginPath(){},moveTo(x:number,y:number){this.a=[x,y];},lineTo(x:number,y:number){this.b=[x,y];},stroke(){marks.push(['stroke',this.a,this.b,this.lineWidth,this.strokeStyle]);}};
    expect(paint).toBeDefined();paint!(ctx as unknown as CanvasRenderingContext2D,glows);return sha([marks,glows]);
  };
  try{
    const star=makePamirObservatory(true,true,true),beacon=makeObservatoryBeacon(true,true),sh=makeObservatoryShutter(true,true),vane=makePamirReturnVane(true,true,true),shelter=makeReliefShelter(true,true),peak=makePamirPeak(true,true,true),back=makeWatchRear(true,true,true,true,true),copper=makePamirCopper(true,true);
    expect(raster(expeditionObservatoryArchitecture(star))).toBe('c97d09723ae397283c7293373d054f43b2410ddc111753d8f6d68c1b5647059d');
    expect(raster(opticsShaftArchitecture(star))).toBe('ad55e2b9d92ef06a6395db69f05749159eb88d4d67201782a4dd4f88a6562a36');
    expect(raster(expeditionObservatoryBeaconArchitecture(beacon))).toBe('c50a9b26f86e1891de5808e2c1f21858899ecb4ea0e55562f6be1ca12a375db4');
    expect(raster(expeditionWatchBeaconBraces(back,beacon))).toBe('31557167b4f83d5d1cae85f2210ac03e011f54011a328b8277a2dcce29fb3bd9');
    expect(raster(expeditionObservatoryShutterArchitecture(sh))).toBe('d258d0d3cdf2b1c86da86dc26e7b609601da4ecf89b64a47d948aa97c26422f2');
    expect(raster(expeditionReturnVaneArchitecture(vane))).toBe('cccaa7bbc635a0204744828ca171d47c1e280f51ac9045c685490f9eb1bb6b54');
    expect(raster(expeditionReliefShelterArchitecture(shelter))).toBe('683fde0e895c110b326d2ab1b3afed1fd425cd1bf3e738af73ace3922a2d5427');
    expect(raster(pamirArchitecture('p_relief_ledge',true))).toBe('b35283d09a23da9fce2156a74fa9dddc388d46685773bd06efcb3b6e9e4774f2');
    expect(raster(expeditionPamirPeakArchitecture(peak))).toBe('8f2e0e453af5e90b8450b7e21d79cb9c110c06ad27cb667010578afcdfeaa0fe');
    expect(raster(pamirCopperArchitecture(sh,copper,sh,vane))).toBe('5779fbd3e17e5afae217e6315f23d22b679e38cca789ed51f50b0774add69a80');
    expect(raster(pamirCopperArchitecture(vane,copper,sh,vane))).toBe('6c8a4119247c28d70aa97f18f1b9fbb31485b0abf335de6c8c0c1bf78172bfb6');
  }finally{vi.unstubAllGlobals();}
});
