import {expect,test,vi} from 'vitest';
import type {Play} from '../src/game/play';
import {AMULETS,SHOPS,QUIET_WATER_ID,WARM_CLAY_ID,amuletCatalog,amuletOn,ownedAmuletCount,usedSlots,expeditionAmuletMode} from '../src/game/amulets';
import {RUSH_AMULETS} from '../src/game/rushrules';
import {newSave} from '../src/game/save';
import {hasGlyph,textWidth,wrapText} from '../src/gfx/font';
import {setLang,t} from '../src/ui/i18n';
const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>({get expedition(){return mode.expedition;},get atlas(){return mode.atlas;}}));
test('actual mode gates restrict equipment and paid catalog; old shops and Rush remain legacy',()=>{
 const save=newSave();save.amulets=[...AMULETS.map(a=>a.id),QUIET_WATER_ID,'unknown'];save.equipped=[QUIET_WATER_ID];const p={save,rush:null} as unknown as Play;
 for(const [e,a,rush,expectOn] of [[true,false,false,true],[false,false,false,false],[true,true,false,false],[true,false,true,false]] as const){
  mode.expedition=e;mode.atlas=a;Object.assign(p,{rush:rush?{}:null});expect(expeditionAmuletMode(p)).toBe(expectOn);expect(amuletOn(p,QUIET_WATER_ID)).toBe(expectOn);expect(ownedAmuletCount(save,expeditionAmuletMode(p))).toBe(expectOn?15:14);expect(amuletCatalog(expeditionAmuletMode(p))).toHaveLength(expectOn?17:14);expect(usedSlots(save.equipped,expeditionAmuletMode(p))).toBe(expectOn?1:0);
 }
 save.amulets.push(WARM_CLAY_ID);save.equipped.push(WARM_CLAY_ID);for(const [e,a,rush,on] of [[true,false,false,true],[false,false,false,false],[true,true,false,false],[true,false,true,false]] as const){mode.expedition=e;mode.atlas=a;Object.assign(p,{rush:rush?{}:null});expect(amuletOn(p,WARM_CLAY_ID)).toBe(on);expect(ownedAmuletCount(save,expeditionAmuletMode(p))).toBe(on?16:14);expect(usedSlots(save.equipped,expeditionAmuletMode(p))).toBe(on?2:0);}
 expect(AMULETS).toHaveLength(14);expect(RUSH_AMULETS.some(a=>a.id===QUIET_WATER_ID||a.id===WARM_CLAY_ID)).toBe(false);expect(Object.values(SHOPS).flatMap(s=>s.stock)).not.toContain(QUIET_WATER_ID);expect(Object.values(SHOPS).flatMap(s=>s.stock)).not.toContain(WARM_CLAY_ID);
 mode.expedition=true;mode.atlas=false;Object.assign(p,{rush:null});save.amulets=[];expect(amuletOn(p,QUIET_WATER_ID)).toBe(false);
});
test('localized Still Water fits the actual equipment label and three description lines',()=>{
 for(const lang of ['ru','tg','en'] as const){setLang(lang);const a=amuletCatalog(true).find(a=>a.id===QUIET_WATER_ID)!;const name=t(a.name),desc=t(a.desc);for(const c of name+desc)expect(hasGlyph(c),lang+' '+c).toBe(true);expect(textWidth(name)).toBeLessThan(150);expect(wrapText(desc,160).length).toBeLessThanOrEqual(3);}
 setLang('ru');
});
