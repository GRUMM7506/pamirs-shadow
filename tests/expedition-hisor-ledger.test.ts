import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import type { Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Play } from '../src/game/play';
import type { DialogModal as LedgerDialog } from '../src/ui/dialog';
import { Player } from '../src/game/player';
import { deserialize,newSave,serialize } from '../src/game/save';
import {
  HISOR_OPEN_LEDGER_LAYOUT as a,HISOR_OPEN_LEDGER_MASK,HISOR_OPEN_LEDGER_TOWER_GATE as WATCH,
  makeHisorOpenLedger,
} from '../src/world/expedition-hisor-ledger';
import { HISOR_LEDGER as H } from '../src/world/hisor-ledger';
import { PAMIR_RETURN } from '../src/world/pamir-return';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { mask,TestHost } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

function archive(link=true){
  const def=makeHisorOpenLedger(link),{map}=parseRoom(def),player=new Player(),host=new TestHost(map);
  const tick=(frames:number,...keys:Action[])=>{
    for(let i=0;i<frames;i++){host.input.feed(mask(...keys));player.update(host);}
  };
  const x=()=>player.cx/TILE,f=()=>player.bottom/TILE;
  const walk=(to:number,tol=.22)=>{
    for(let i=0;i<120;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(65,Math.floor((Math.abs(d)-tol)*7))),d>0?'right':'left');tick(8);
    }
    throw Error('walk '+to+' from '+x()+' / '+f());
  };
  const stand=(feet:number)=>expect([f(),player.onGround,player.inWater],`x=${x()}`).toEqual([feet,true,false]);
  const place=(px:number,feet:number)=>{player.place(px*TILE-player.body.w/2,feet*TILE-player.body.h);tick(8);};
  const up=()=>{tick(33,'jump');tick(16);};
  const drop=()=>{tick(1,'down','jump');tick(28);};
  return {def,map,player,host,tick,x,f,walk,place,stand,up,drop};
}

test('087 exact footprint, separate historical archive entities and no exits other than the paired Tower hatch',()=>{
  for(const linked of [false,true]){
    const def=makeHisorOpenLedger(linked),{map,ents}=parseRoom(def);
    expect([def.id,def.x,def.y,def.w,def.h,def.footprint]).toEqual(['h_open_ledger',-15,8,5,2,HISOR_OPEN_LEDGER_MASK]);
    expect(checkRoomShape(def)).toEqual([]);
    const holes=[];
    for(const b of boundaries(def))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      if(map.get(x,y)!==T.SOLID)holes.push([x,y]);
    }
    expect(holes).toEqual(linked?[43,44,45,46].map(x=>[x,0]):[]);
    expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w,e.flag])).toEqual(linked?[[43,0,4,WATCH]]:[]);
    expect(ents.filter(e=>e.type==='hisorLedger').map(e=>[e.part,e.x,e.y]))
      .toEqual([['duty',...a.duty],['receipt',...a.receipt],['desk',...a.desk]]);
    expect(ents.filter(e=>e.type==='anchor').map(e=>[e.x,e.y])).toEqual(a.anchors);
    expect(ents.every(e=>['start','sign','gate','anchor','hisorLedger'].includes(e.type))).toBe(true);
    for(const e of ents.filter(e=>e.type!=='gate')){
      expect(map.get(e.x,e.y-1),JSON.stringify(e)).toBe(T.EMPTY);
      expect(map.get(e.x,e.y),JSON.stringify(e)).toBe(T.EMPTY);
      if(e.type!=='anchor')expect([T.ONEWAY,T.SOLID]).toContain(map.get(e.x,e.y+1));
    }
    for(const d of def.decorations!){
      expect(map.get(d.x,d.y-1)).toBe(T.EMPTY);expect(map.get(d.x,d.y)).toBe(T.SOLID);
    }
  }
});

test('087 native unaided dry hatch arrival, both physical book stations and repeated ordinary return through actual WATCH gate',async()=>{
  const {Gate}=await import('../src/game/entities/mech');
  const j=archive(),save=newSave();
  save.flags[WATCH]=1;
  const gate=new Gate({def:j.def,map:j.map,save,player:j.player} as unknown as Play,43,0,1,WATCH,'shutter',4);
  expect(gate.solid.active).toBe(false);
  j.player.place(44.5*TILE-j.player.body.w/2,1);j.tick(22);j.stand(3);
  for(const feet of [6,9,12,15]){j.drop();j.stand(feet);}
  j.walk(39.7);j.up();j.stand(13);
  j.walk(38.5);j.tick(26,'jump','left');j.tick(28);j.stand(11);
  j.walk(a.duty[0]+.5);j.stand(11);
  j.walk(52.3);j.stand(15);
  for(const feet of [18,21,24,26]){j.drop();j.stand(feet);}
  j.walk(a.receipt[0]+.5);j.stand(26);
  j.walk(a.desk[0]+.5);j.stand(26);
  j.walk(52.3);
  for(const feet of [24,21,18,15]){j.up();j.stand(feet);}
  j.walk(44.5);
  for(const feet of [12,9,6,3]){j.up();j.stand(feet);}
  j.tick(23,'jump');
  expect(j.f()).toBeLessThan(0);
  expect(j.host.abilities).toEqual([]);
  expect(j.host.events).not.toContain('hazard');
  const locked=archive(),bad=newSave();
  const grating=new Gate({def:locked.def,map:locked.map,save:bad,player:locked.player} as unknown as Play,43,0,1,WATCH,'shutter',4);
  expect(grating.solid.active).toBe(true);
  locked.place(44.5,3);locked.tick(25,'jump');
  expect(locked.player.y).toBeGreaterThanOrEqual(TILE);
});

test('087 a miss left of the tall orders shelf has a dry return without Hook',()=>{
  const j=archive();
  j.place(15.5,15);
  j.walk(19.5);j.stand(15);
  j.up();j.stand(13);
  j.tick(24,'right','jump');j.tick(25);j.stand(11);
  j.walk(29.5);j.stand(11);
  expect(j.host.events).not.toContain('hazard');
});

test('087 both original rings are real optional Hook targets, not new permission to read the order',()=>{
  const j=archive();
  j.host.abilities=['hook'];
  j.host.anchors=()=>a.anchors.map(([x,y])=>({x:(x+.5)*TILE,y:(y+.5)*TILE,active:true}));
  j.place(40.5,15);
  j.tick(1,'up','left','dash');
  expect(j.player.hookTarget).toMatchObject({x:37.5*TILE,y:8.5*TILE});
  j.tick(55);j.stand(11);
  j.walk(30.5);
  j.tick(1,'up','left','dash');
  expect(j.player.hookTarget).toMatchObject({x:26.5*TILE,y:6.5*TILE});
  j.tick(55);j.stand(11);
});

async function ledger(flags:Record<string,number>={},authored=true){
  const {HisorLedger}=await import('../src/game/entities/hisor-ledger');
  const j=archive(),save=newSave();save.flags={...flags};save.coins=23;
  const autosave=vi.fn(),toastMsg=vi.fn();
  const stages={duty:new HisorLedger(...a.duty,'duty',authored),receipt:new HisorLedger(...a.receipt,'receipt',authored),
    desk:new HisorLedger(...a.desk,'desk',authored)};
  const p={def:j.def,player:j.player,save,light:0,slot:0,disposablePreview:false,modal:null,input:j.host.input,toastMsg,autosave} as unknown as Play;
  const act=(part:keyof typeof stages)=>{
    const [x,y]=a[part];j.place(x+.5,y+1);
    j.tick(1,'up');stages[part].update(p);j.tick(1);
  };
  return {...j,p,save,stages,autosave,toastMsg,act};
}

test('087 unlit ordinary readings are independent; missing WATCH blocks witness without blocking either book',async()=>{
  const j=await ledger();
  j.act('receipt');expect(j.save.flags).toEqual({[H.receipt]:1});
  expect(j.toastMsg.mock.lastCall?.[0]).toContain('нет подписи');
  j.act('receipt');expect(j.autosave).toHaveBeenCalledTimes(1);
  j.act('desk');expect(j.p.modal).toBeNull();
  expect(j.toastMsg.mock.lastCall?.[0]).toContain('обе книги');
  j.act('duty');expect(j.save.flags).toEqual({[H.receipt]:1,[H.duty]:1});
  j.act('desk');expect(j.p.modal).toBeNull();
  expect(j.toastMsg.mock.lastCall?.[0]).toContain('Сафар ещё не принял');
  expect(j.autosave).toHaveBeenCalledTimes(2);expect(j.save.ending).toBeNull();
  expect(j.p.light).toBe(0);
  const copy=await ledger({[PAMIR_RETURN.sent]:1});
  copy.act('duty');expect(copy.save.flags[H.receipt]).toBeUndefined();
  copy.act('receipt');expect(copy.toastMsg.mock.lastCall?.[0]).toContain('нет подписи');
  expect(copy.toastMsg.mock.lastCall?.[0]).toContain('Мадина');
  expect(copy.save.flags[H.done]).toBeUndefined();
});

test('087 jump on the interaction frame and airborne proximity do not read or write a book',async()=>{
  const j=await ledger({[WATCH]:1});
  j.place(a.duty[0]+.5,11);
  j.tick(1,'jump','up');
  expect(j.player.body.vy).toBeLessThan(0);
  j.stages.duty.update(j.p);
  expect(j.save.flags).toEqual({[WATCH]:1});
  j.tick(4);j.tick(1,'up');j.stages.duty.update(j.p);
  expect(j.save.flags).toEqual({[WATCH]:1});
  j.act('duty');expect(j.save.flags).toEqual({[WATCH]:1,[H.duty]:1});
  expect(j.autosave).toHaveBeenCalledTimes(1);
});

async function classify(j:Awaited<ReturnType<typeof ledger>>, key:Action){
  const {HisorLedgerEntry}=await import('../src/ui/hisor-ledger-entry');
  expect(j.p.modal).toBeInstanceOf(HisorLedgerEntry);
  const choice=j.p.modal!;
  j.host.input.feed(mask(key));choice.update(j.p);j.host.input.feed(mask());
  if (j.p.modal?.done) j.p.modal=null;
}
async function enterFinding(j:Awaited<ReturnType<typeof ledger>>){
  await classify(j,'down');await classify(j,'down');await classify(j,'confirm');
}
test('087 wrong entries and cancellation produce no record, money or autosave; old book receipts can retry here',async()=>{
  const f={[WATCH]:1,hisor_trace_read:1,[H.duty]:1,[H.receipt]:1};
  const j=await ledger(f);j.act('desk');
  const entry=()=>j.p.modal as unknown as {selected:number;feedback:string};
  const unchanged=()=>{expect(j.save.flags).toEqual(f);expect(j.autosave).not.toHaveBeenCalled();expect(j.save.coins).toBe(23);};
  await classify(j,'confirm');const first=entry().feedback;expect(first).toContain('Печать цела');
  await classify(j,'confirm');expect(entry().feedback).toBe(first);unchanged();
  await classify(j,'down');expect(entry()).toMatchObject({selected:1,feedback:''});unchanged();
  await classify(j,'confirm');expect(entry().feedback).toContain('нет подписи');unchanged();
  await classify(j,'down');expect(entry()).toMatchObject({selected:2,feedback:''});unchanged();
  await classify(j,'back');expect(j.p.modal).toBeNull();
  j.act('desk');await classify(j,'confirm');expect(entry().feedback).toContain('Печать цела');
  await classify(j,'down');await classify(j,'down');
  expect(entry()).toMatchObject({selected:2,feedback:''});unchanged();
  await classify(j,'confirm');
  expect(j.p.modal).toHaveProperty('script');unchanged();
});
test('087 signed and blank pages remain necessary, not just a correct guess from an imported slot',async()=>{
  const f={[WATCH]:1,hisor_trace_read:1,[H.duty]:1,[H.receipt]:1};
  for (const key of [WATCH,'hisor_trace_read',H.receipt,H.duty]){
    const j=await ledger({...f,[key]:0});j.act('desk');
    expect(j.p.modal).toBeNull();expect(j.autosave).not.toHaveBeenCalled();
  }
  const j=await ledger(f);j.act('desk');j.save.flags[WATCH]=0;await enterFinding(j);
  expect(j.p.modal).toBeNull();expect(j.autosave).not.toHaveBeenCalled();
});
test('087 the open ledger draws real documents, not unsolicited hints or Help; only an explicit wrong entry draws its own feedback',async()=>{
  const font=await import('../src/gfx/font');
  const {setLang,getLang}=await import('../src/ui/i18n');
  const {beginTapFrame,dropTaps}=await import('../src/ui/taps');
  const {HisorLedgerEntry}=await import('../src/ui/hisor-ledger-entry');
  const previous=getLang(),draw=vi.spyOn(font,'drawText');
  const canvas=new OffscreenCanvas(480,270),ctx=canvas.getContext('2d')! as unknown as CanvasRenderingContext2D;
  const evidence={
    ru:['Печать цела','Подпись','Какую запись подтверждают книги?'],
    tg:['Муҳр бутун аст','Имзо','Китобҳо кадом сабтро тасдиқ мекунанд?'],
    en:['Seal intact','Signature','Which entry do the records support?'],
  } as const;
  const wrong={ru:'Печать цела',tg:'Муҳр бутун аст',en:'The seal is intact'};
  try {
    for(const lang of ['ru','tg','en'] as const){
      setLang(lang);
      const j=await ledger({[WATCH]:1,hisor_trace_read:1,[H.duty]:1,[H.receipt]:1});
      j.act('desk');expect(j.p.modal).toBeInstanceOf(HisorLedgerEntry);
      const snapshot=serialize(j.save),record=()=>{
        dropTaps();beginTapFrame();draw.mockClear();
        j.p.modal!.render(ctx,j.p);
        const all=draw.mock.calls.map(call=>call[1]).join(' ');
        const feedback=draw.mock.calls.filter(call=>call[3]>=199&&call[3]<235).map(call=>call[1]).join(' ');
        return {all,feedback};
      };
      for(const mode of ['explore','hints','help'] as const){
        j.save.routeGuidance=mode;
        const visible=record();
        for(const snippet of evidence[lang])expect(visible.all).toContain(snippet);
        expect(visible.feedback).toBe('');
        expect(j.save.flags[H.done]).toBeUndefined();
        expect(j.autosave).not.toHaveBeenCalled();
      }
      await classify(j,'confirm');
      for(const mode of ['explore','hints','help'] as const){
        j.save.routeGuidance=mode;expect(record().feedback).toContain(wrong[lang]);
        expect(j.save.flags[H.done]).toBeUndefined();expect(j.autosave).not.toHaveBeenCalled();
      }
      await classify(j,'down');expect(record().feedback).toBe('');
      expect(j.p.modal).toBeInstanceOf(HisorLedgerEntry);
      const original=deserialize(snapshot);expect(j.save.flags).toEqual(original.flags);
      expect(j.save.coins).toBe(original.coins);
    }
  }finally{draw.mockRestore();setLang(previous);dropTaps();beginTapFrame();}
});

test('087 every visible row has its full, non-overlapping touch target and produces one selection/confirmation',async()=>{
  const j=await ledger({[WATCH]:1,hisor_trace_read:1,[H.duty]:1,[H.receipt]:1});
  j.act('desk');
  const {beginTapFrame,hitTap,tapItems,tapPlan,dropTaps,setTapOffset}=await import('../src/ui/taps');
  const canvas=new OffscreenCanvas(480,270),ctx=canvas.getContext('2d')! as unknown as CanvasRenderingContext2D;
  dropTaps();beginTapFrame();setTapOffset(12,24);
  try {
    j.p.modal!.render(ctx,j.p);
    beginTapFrame();
    expect(tapItems()).toHaveLength(4);
    for(let i=0;i<4;i++){
      const y=108+22*i,tap=tapItems()[i]!;
      expect(tap).toMatchObject({x0:40,x1:436,y0:y-5,y1:y+17,ax:54,ay:y,dx:12,dy:24,sel:i===0,preciseY:true});
      for(const x of [40,240,436]){
        expect(hitTap(x+12,y+24)).toBe(tap);
        expect(hitTap(x+12,y-5+24)).toBe(tap);
        expect(hitTap(x+12,y+16+24)).toBe(tap);
      }
      expect(hitTap(240+12,y+17+24)).toBe(tapItems()[i+1]);
      expect(tapPlan(tap,240+12)).toEqual([...Array(i).fill('down'),'confirm']);
    }
  }finally{setTapOffset(0,0);dropTaps();beginTapFrame();}
});

test('087 only the actual last acknowledged line witnesses the Archive, and old witness remains read-only',async()=>{
  const {DialogModal}=await import('../src/ui/dialog');
  const j=await ledger({[WATCH]:1,hisor_trace_read:1});
  j.act('duty');j.act('receipt');j.act('desk');await enterFinding(j);
  expect(j.p.modal).toBeInstanceOf(DialogModal);
  const first=j.p.modal as LedgerDialog;
  const next=(modal:InstanceType<typeof DialogModal>,ctx:Awaited<ReturnType<typeof ledger>>)=>{
    const len=modal.lines[modal.i]!.join(' ').length;
    for(let i=0;i<600&&modal.shown<len;i++){ctx.host.input.feed(mask());modal.update(ctx.p);}
    expect(modal.shown).toBeGreaterThanOrEqual(len);
    ctx.host.input.feed(mask('confirm'));modal.update(ctx.p);ctx.host.input.feed(mask());
  };
  next(first,j);
  expect(j.save.flags[H.done]).toBeUndefined();
  const restored=await ledger(deserialize(serialize(j.save)).flags);
  expect(restored.p.modal).toBeNull();expect(restored.save.flags[H.done]).toBeUndefined();
  restored.act('desk');await enterFinding(restored);
  const dialog=restored.p.modal as LedgerDialog;
  expect(dialog.script.map(row=>row.who)).toEqual(['guard','hero','guard','guard']);
  expect(dialog.script[2]!.text).toContain('записка Сафара');
  for(let i=0;i<dialog.script.length-1;i++)next(dialog,restored);
  expect(dialog.done).toBe(false);expect(restored.autosave).not.toHaveBeenCalled();
  expect(restored.save.flags[H.done]).toBeUndefined();
  next(dialog,restored);
  expect(dialog.done).toBe(true);expect(restored.save.flags[H.done]).toBe(1);
  expect(restored.save.ending).toBeNull();expect(restored.save.coins).toBe(23);expect(restored.p.light).toBe(0);
  expect(restored.autosave).toHaveBeenCalledTimes(1);
  const old=await ledger({[H.done]:7});old.act('desk');
  expect(old.p.modal).toBeNull();expect(old.save.flags).toEqual({[H.done]:7});expect(old.autosave).not.toHaveBeenCalled();
});

test('087 Classic retains its existing Pamir receipt and desk dialogue',async()=>{
  const j=await ledger({[PAMIR_RETURN.sent]:1,[WATCH]:1,[H.duty]:1},false);
  j.act('receipt');expect(j.toastMsg.mock.lastCall?.[0]).toContain('Копия Мадины');
  j.act('desk');
  const {DialogModal}=await import('../src/ui/dialog');
  expect(j.p.modal).toBeInstanceOf(DialogModal);
  expect((j.p.modal as LedgerDialog).script.map(row=>row.who)).toContain('bobo');
});

test('087 both previews use only authored positive WATCH; registered Crystal remains sealed in both directions',async()=>{
  const [{getRoom},{previewOpenings},{gateOpen}]=await Promise.all([
    import('../src/world/world'),import('../src/world/preview-passages'),import('../src/game/entities/mech'),
  ]);
  const archive=getRoom('h_open_ledger')!,tower=getRoom('h_tower')!,crystal=getRoom('k_crystal')!;
  const down=previewOpenings(tower,archive,0,4),up=previewOpenings(archive,tower,1,-1);
  expect(down).toHaveLength(3);expect(up).toHaveLength(3);
  for(const [def,openings] of [[archive,up],[tower,down]] as const){
    const save=newSave(),p={def,save} as Play;
    for(const v of [-1,0,1,9]){
      save.flags[WATCH]=v;
      expect(openings.every(o=>o.verticalTravel&&o.gates.join('|')===WATCH)).toBe(true);
      expect(openings.every(o=>o.gates.every(k=>gateOpen(p,k)))).toBe(v>0);
    }
  }
  expect(previewOpenings(archive,crystal,1,2)).toEqual([]);
  expect(previewOpenings(crystal,archive,archive.x+1-crystal.x,archive.y+1-crystal.y)).toEqual([]);
});

test('087 room-local graph keeps both books and grounded desk serial after real READ and WATCH',async()=>{
  const [{makeHisorGate},{makeHisorSealTrial},{makeHisorWatchChange},{makeHisorWall},{makeHisorTower},{validateWorld}]=await Promise.all([
    import('../src/world/expedition-hisor-gate'),import('../src/world/expedition-hisor-seal-test'),
    import('../src/world/expedition-hisor-watch-change'),import('../src/world/expedition-hisor-wall'),
    import('../src/world/expedition-hisor-tower'),import('../src/world/validator'),
  ]);
  const gate=makeHisorGate(false,true),trial=makeHisorSealTrial(true,true),watch=makeHisorWatchChange(true,true);
  const wall=makeHisorWall(true,true),tower=makeHisorTower(true,true),room=makeHisorOpenLedger(true);
  const source={...gate,ents:[...gate.ents!.filter(e=>e.type!=='start'),{type:'shrine',x:33,y:14,ability:'light'}]};
  for(const variant of ['both','missing-receipt','airborne-desk'] as const){
    const def=variant==='both'?room:{...room,ents:room.ents!
      .filter(e=>variant!=='missing-receipt'||e.type!=='hisorLedger'||e.part!=='receipt')
      .map(e=>variant==='airborne-desk'&&e.type==='hisorLedger'&&e.part==='desk'?{...e,y:22}:e)};
    const result=validateWorld([source,trial,watch,wall,tower,def],{start:gate.id,final:def.id});
    expect(result.reachableRooms,variant).toBe(6);
    expect(result.order).toContain('flag:hisor_trace_read (h_seal_test)');
    expect(result.order).toContain('flag:'+WATCH+' (h_watch_change)');
    expect(result.order).toContain('flag:'+H.duty+' (h_open_ledger)');
    expect(result.order.includes('flag:'+H.done+' (h_open_ledger)'),variant).toBe(variant==='both');
    if(variant==='both')expect(result.errors).toEqual([]);
  }
});
