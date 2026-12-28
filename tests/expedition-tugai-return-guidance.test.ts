import {afterEach,expect,test,vi} from 'vitest';
import {TILE,UI_W} from '../src/config';
import type {Play} from '../src/game/play';
import {newSave,type SaveData} from '../src/game/save';
import {hasGlyph,textWidth,wrapText} from '../src/gfx/font';
import {expeditionWestGoal} from '../src/story/expedition-west-route';
import {tugaiReturnLeg} from '../src/story/expedition-tugai-return-guidance';
import {setLang} from '../src/ui/i18n';
import {hasAuthoredRouteGuidance,requestedRouteGuidance,routeGuidanceRegion} from '../src/ui/route-guidance';
import {whereNext} from '../src/ui/wherenext';
import {TUGAI_CITY_RETURN_KEYS,tugaiCityGateProof} from '../src/world/tugai-city-return';
import {SURVEY} from '../src/world/tugai-survey';
import type {RoomDef} from '../src/world/room';
import {getRoom} from '../src/world/world';

const env=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>({get expedition(){return env.expedition;},get atlas(){return env.atlas;}}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});
afterEach(()=>{setLang('ru');env.expedition=true;env.atlas=false;});

function legal():SaveData{
  const s=newSave();
  s.room='t_camp';s.saveId='t_camp';s.abilities=['dash','pogo','wall','swim','light','double','hook'];
  s.bosses=['serpent','dev','nahang','bronze','dark','leopard'];
  s.visited=['c_roof','c_underpass','p_return_vane','p_scree','t_basket','t_survey_lookout','t_camp'];
  s.flags={c_dispatch_done:1,c_caller_met:1,p_return_report_sent:1,'design:post':1,
    'sogd_public:open':1,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1,fann_echo_addressed:1,
    'design:lift':1,'design:west':1,'design:net':1,'design:rear':1,
    p_watch_route_clear:1,p_watch_route_call:1,p_watch_route_ready:1,pamir_rope_set:1,pamir_relief_done:1,p_return_vane_raised:1};
  return s;
}
const legs=[['t_camp','t_reeds',[11,28]],['t_reeds','t_edge',[28,43]],['t_edge','c_underpass',[11,15]]] as const;
function host(s:SaveData,def:RoomDef,f:number,lang:'ru'|'tg'|'en'='ru',rush=false):Play{
  return {save:s,def,player:{bottom:f*TILE},game:{settings:{lang}},has:(a:string)=>s.abilities.some(x=>x===a),rush} as unknown as Play;
}
const noSurvey=(s:SaveData)=>[SURVEY.quest,SURVEY.bridge,SURVEY.reeds,SURVEY.route].every(k=>s.flags[k]===undefined);

test('earned before Hisor goes Camp→Reeds→Edge→Underpass without Arzu; after Hisor the optional survey remains',()=>{
  const s=legal();
  expect(noSurvey(s)).toBe(true);
  for(const [at,next] of legs){
    expect(tugaiReturnLeg(s,at,getRoom)?.next.id).toBe(next);
    expect(whereNext(s,at).room).toBe(next);
  }
  // This local story option still belongs to Arzu, not the return route and
  // must neither be completed nor removed by asking for city guidance.
  expect(expeditionWestGoal(s,'t_camp',getRoom)).toMatchObject({room:'t_camp',text:expect.stringContaining('Арзу')});
  s.visited.push('h_gate');
  expect(whereNext(s,'t_camp').room).toBe('t_camp');
  expect(noSurvey(s)).toBe(true);
  expect(tugaiReturnLeg(s,'t_camp',getRoom)?.next.id).toBe('t_reeds');
});

test('requested Hints differ from Help at actual upper/lower positions, Explore silent; no save mutations or truncated RU/TG/EN',()=>{
  for(const afterHisor of [false,true]){
    const s=legal();if(afterHisor)s.visited.push('h_gate');
    for(const [room,,floors] of legs)for(const lang of ['ru','tg','en'] as const){
      setLang(lang);
      if(!afterHisor){const goal=whereNext(s,room);
        expect(wrapText(goal.text,180).length).toBeLessThanOrEqual(4);}
      for(const f of floors){
        const p=host(s,getRoom(room)!,f,lang),texts:string[]=[];
        s.routeGuidance='explore';expect(requestedRouteGuidance(p)).toBeNull();expect(routeGuidanceRegion(p)).toBeNull();
        for(const mode of ['hints','help'] as const){
          s.routeGuidance=mode;const before=JSON.stringify(s);
          expect(hasAuthoredRouteGuidance(p)).toBe(true);expect(routeGuidanceRegion(p)).toBeNull();
          const text=requestedRouteGuidance(p)!;expect(text).toBeTruthy();texts.push(text);
          const lines=wrapText(text,UI_W-162);expect(lines.length,lang+': '+text).toBeLessThanOrEqual(3);
          expect(lines.every(l=>textWidth(l)<=UI_W-162)).toBe(true);
          expect([...text].every(hasGlyph)).toBe(true);
          expect(JSON.stringify(s)).toBe(before);
          expect(noSurvey(s)).toBe(true);
        }
        expect(texts[0]).not.toBe(texts[1]);
      }
    }
  }
  const s=legal();s.routeGuidance='help';
  expect(requestedRouteGuidance(host(s,getRoom('t_camp')!,28))).toMatch(/поднимись/);
  expect(requestedRouteGuidance(host(s,getRoom('t_camp')!,11))).toMatch(/Камышовое море.*Карта Арзу не нужна/);
  expect(requestedRouteGuidance(host(s,getRoom('t_reeds')!,43))).toMatch(/поднимись/);
  expect(requestedRouteGuidance(host(s,getRoom('t_edge')!,15))).toMatch(/Подземный переход Душанбе/);
});

test('no report cannot advertise the city seam; every missing proof and invalid raw Double fail closed',()=>{
  const s=legal();delete s.flags.p_return_report_sent;s.routeGuidance='help';
  for(const lang of ['ru','tg','en'] as const){setLang(lang);
    for(const [id] of legs){
      const p=host(s,getRoom(id)!,11,lang);
      expect(hasAuthoredRouteGuidance(p)).toBe(false);
      expect(tugaiReturnLeg(s,id,getRoom)).toBeNull();
      expect(whereNext(s,id).room).toBe('c_roof');
      s.routeGuidance='help';const region=routeGuidanceRegion(p);
      expect(region).toBeTruthy();
      const text=requestedRouteGuidance(p);
      expect(text).toContain(region!);
      if(lang==='ru')expect(text).toBe('Область маршрута: Неоновый Душанбе.');
      s.routeGuidance='hints';expect(requestedRouteGuidance(p)).toBe(text);
      s.routeGuidance='explore';expect(requestedRouteGuidance(p)).toBeNull();
    }
  }
  for(const key of TUGAI_CITY_RETURN_KEYS){
    const save=legal();if(key.startsWith('boss:'))save.bosses=save.bosses.filter(b=>'boss:'+b!==key);
    Reflect.deleteProperty(save.flags,key);
    for(const [id] of legs)expect(tugaiReturnLeg(save,id,getRoom),key+'/'+id).toBeNull();
  }
  const cold=legal();cold.abilities=cold.abilities.filter(a=>a!=='double');cold.flags['ab:double']=1;
  expect(tugaiReturnLeg(cold,'t_camp',getRoom)).toBeNull();expect(tugaiReturnLeg(cold,'t_reeds',getRoom)).toBeNull();
  // The final already earned paired service seam legitimately needs no kit.
  expect(tugaiReturnLeg(cold,'t_edge',getRoom)?.next.id).toBe('c_underpass');
  const city=getRoom('c_underpass')!,edge=getRoom('t_edge')!;
  expect(tugaiCityGateProof(edge,city,cold,[0,11])).toBe(true);
  expect(tugaiCityGateProof(city,edge,cold,[59,11])).toBe(true);
  expect(tugaiCityGateProof(edge,city,s,[0,11])).toBe(false);
  expect(tugaiCityGateProof(city,edge,s,[59,11])).toBe(false);
});

function close(def:RoomDef,x:number,y:number):RoomDef{
  return {...def,rows:def.rows.map((r,i)=>i===y?r.slice(0,x)+'#'+r.slice(x+1):r)};
}
test('both reciprocal faces and actual Wings mount must exist for upstream guidance; edited local definition fails closed',()=>{
  const s=legal();s.routeGuidance='help';
  for(const [id,x,y,loses] of [
    ['t_camp',0,8,['t_camp']],['t_reeds',149,25,['t_camp']],
    ['t_reeds',0,25,['t_camp','t_reeds']],['t_edge',89,8,['t_camp','t_reeds']],
    ['t_edge',0,12,['t_camp','t_reeds','t_edge']],['c_underpass',59,12,['t_camp','t_reeds','t_edge']],
  ] as const){
    const edited=close(getRoom(id)!,x,y);
    for(const at of loses)expect(tugaiReturnLeg(s,at,key=>key===id?edited:getRoom(key)),id+'/'+at).toBeNull();
    if(id==='t_camp'||id==='t_reeds'&&x===0||id==='t_edge'&&x===0)
      expect(hasAuthoredRouteGuidance(host(s,edited,11))).toBe(false);
  }
  for(const id of ['t_reeds','t_edge']){
    const def=getRoom(id)!,gate=def.ents!.find(e=>e.type==='gate'&&e.flag==='ab:double')!;
    for(const ents of [def.ents!.filter(e=>e!==gate),[...def.ents!,gate],def.ents!.map(e=>e===gate?{...e,h:4}:e)]){
      const edited={...def,ents};
      for(const at of ['t_camp','t_reeds'])expect(tugaiReturnLeg(s,at,key=>key===id?edited:getRoom(key))).toBeNull();
    }
  }
  const p=host(s,getRoom('t_camp')!,11);
  expect(requestedRouteGuidance({...p,rush:true} as unknown as Play)).toBeNull();
  env.atlas=true;expect(requestedRouteGuidance(p)).toBeNull();
  env.atlas=false;env.expedition=false;expect(requestedRouteGuidance(p)).toBeNull();
});
