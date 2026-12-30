/** Observations of the production page, not another game. Vite's production
 * preview intentionally never serves raw TypeScript. Give Playwright alone an
 * exact-source, read-only reference module for the pure observation functions.
 * The source bundle selects its world from the same document URL and verifies
 * its registry against the running game's own registry before use.
 */
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import type {Page,CDPSession} from '@playwright/test';


const root=fileURLToPath(new URL('../../',import.meta.url));
const purePath='/__pamir_e2e_pure_observers.js';
const tapsPath='/__pamir_e2e_live_taps.js';
let bundled:Promise<string>|undefined;
function pureBundle():Promise<string>{
  return bundled??=(async()=>{
    const result=await build({
      stdin:{resolveDir:root,sourcefile:'e2e-pure-observers.ts',contents:`
import {allRooms,getRoom} from './src/world/world';
import {worldProfile} from './src/world/world-selection';
import {known as sourceKnown,roomInfos as sourceRoomInfos,travelStops as sourceTravelStops} from './src/ui/worldmap';
export {getRoom};
import {gateOpen as sourceGateOpen} from './src/game/entities/mech';
import {courtEndOpticsClear as sourceOpticsClear,COURT_END_REFLECTION_ANGLE} from './src/game/entities/rim-court-end';
export {COURT_END_REFLECTION_ANGLE};
import {fillKeys as sourceFillKeys} from './src/engine/input';
import {setLang as setReferenceLang} from './src/ui/i18n';
export function fillKeys(text,input){
  setReferenceLang(window.__game.settings.lang);
  return sourceFillKeys(text,input);
}
export {wrapText} from './src/gfx/font';
// No second Game, Player, save writer or mutable room registry is exposed.
const live=window.__dev;
const ids=allRooms().map(r=>r.id).sort();
if(!live||JSON.stringify(ids)!==JSON.stringify(live.rooms().sort()))
  throw Error('Observer world differs from live registry: '+worldProfile);
const verified=new WeakSet();
function checkRoom(p=live.play()){
  const current=p?.def;
  if(current&&!verified.has(current)){
    if(JSON.stringify(getRoom(current.id))!==JSON.stringify(current))
      throw Error('Observer definition differs from live room: '+current.id);
    verified.add(current);
  }
}
checkRoom();
export function known(p,def){checkRoom(p);return sourceKnown(p,def);}
export function roomInfos(){checkRoom();return sourceRoomInfos();}
export function travelStops(...proof){checkRoom();return sourceTravelStops(...proof);}
export function gateOpen(p,...args){checkRoom(p);return sourceGateOpen(p,...args);}
export function courtEndOpticsClear(p,angle){checkRoom(p);return sourceOpticsClear(p,angle);}
`},
      bundle:true,write:false,format:'esm',platform:'browser',target:'es2022',treeShaking:true,
      loader:{'.json':'json'},define:{
        'import.meta.env':JSON.stringify({DEV:false,PROD:true,MODE:'production',BASE_URL:'./'}),
        '__VERSION__':JSON.stringify(JSON.parse(readFileSync(root+'package.json','utf8')).version),
      },
      logLevel:'silent',
    });
    if(result.outputFiles.length!==1||result.warnings.length)
      throw Error('Pure reference observer did not produce one warning-free bundle');
    return result.outputFiles[0]!.text;
  })();
}
const routed=new WeakSet<Page>();
export async function installPureObservers(page:Page):Promise<void>{
  if(routed.has(page))return;
  const body=await pureBundle();
  await page.route(url=>url.pathname===purePath,route=>route.fulfill({status:200,contentType:'text/javascript',body}));
  routed.add(page);
}

/** Stateful taps are different: the hit registry belongs to the live game.
 * Obtain the *actual* three functions closed over by TouchControls, via a
 * Chromium debugger call-frame, without rewriting/loading another game bundle.
 * Detect identifiers structurally from the running functions (the names are
 * minified in release builds); refuse to continue if the expected relationships
 * change. No guessed rectangles or copied tap state.
 */
const tapRouted=new WeakSet<Page>();
export async function installLiveTaps(page:Page):Promise<void>{
  if(!tapRouted.has(page)){
    await page.route(url=>url.pathname===tapsPath,route=>route.fulfill({
      status:200,contentType:'text/javascript',body:
        'export const {tapItems,hitTap,tapPlan}=window.__pamirE2ELiveTaps;',
    }));
    tapRouted.add(page);
  }
  if(await page.evaluate(()=>('__pamirE2ELiveTaps' in window)))return;
  const cdp=await page.context().newCDPSession(page);
  let breakpoint:string|undefined;
  try{
    await cdp.send('Debugger.enable');
    const names=await page.evaluate(()=>{
      const touch=(window as unknown as {__touch:{menuMode():boolean;attach():void}}).__touch;
      const menu=touch.menuMode.toString(),attach=touch.attach.toString();
      const ident='([A-Za-z_$][\\w$]*)';
      const items=menu.match(new RegExp('return\\s+'+ident+'\\(\\)\\.length\\s*>\\s*0'))?.[1];
      const hit=attach.match(new RegExp('this\\.menuMode\\(\\)\\s*\\?\\s*'+ident+'\\('));
      const plan=hit&&attach.slice(hit.index).match(new RegExp('\\bof\\s+'+ident+'\\('))?.[1];
      if(!items||!hit?.[1]||!plan||new Set([items,hit[1],plan]).size!==3)
        throw Error('Cannot identify the live touch bindings from TouchControls');
      return {items,hit:hit[1],plan};
    });
    const fn=await cdp.send('Runtime.evaluate',{expression:'window.__touch.menuMode',objectGroup:'pamir-e2e-taps'});
    if(!fn.result.objectId)throw Error('Live menuMode is not a debugger function');
    breakpoint=(await cdp.send('Debugger.setBreakpointOnFunctionCall',{objectId:fn.result.objectId})).breakpointId;
    const capturing=new Promise<void>((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(Error('Timed out observing the live tap registry')),8000);
      const onPause=async(ev:{hitBreakpoints?:string[];callFrames:{callFrameId:string}[]})=>{
        if(!ev.hitBreakpoints?.includes(breakpoint!)){
          await cdp.send('Debugger.resume');
          return;
        }
        cdp.off('Debugger.paused',onPause);
        clearTimeout(timeout);
        try{
          const expression='window.__pamirE2ELiveTaps={tapItems:'+names.items+',hitTap:'+names.hit+',tapPlan:'+names.plan+'};'+
            'Object.values(window.__pamirE2ELiveTaps).every(f=>typeof f==="function")';
          const observed=await cdp.send('Debugger.evaluateOnCallFrame',{callFrameId:ev.callFrames[0]!.callFrameId,expression,returnByValue:true});
          if(observed.exceptionDetails||observed.result.value!==true)throw Error('Live tap binding capture failed: '+JSON.stringify(observed.exceptionDetails));
          await cdp.send('Debugger.removeBreakpoint',{breakpointId:breakpoint!});
          breakpoint=undefined;
          await cdp.send('Debugger.resume');
          resolve();
        }catch(error){await cdp.send('Debugger.resume').catch(()=>{});reject(error);}
      };
      cdp.on('Debugger.paused',onPause);
    });
    await Promise.all([capturing,cdp.send('Runtime.evaluate',{expression:'window.__touch.menuMode()',returnByValue:true})]);
  }finally{
    await releaseDebugger(cdp,breakpoint);
  }
}
async function releaseDebugger(cdp:CDPSession,breakpoint?:string){
  if(breakpoint)await cdp.send('Debugger.removeBreakpoint',{breakpointId:breakpoint}).catch(()=>{});
  await cdp.send('Debugger.disable').catch(()=>{});
  await cdp.send('Runtime.releaseObjectGroup',{objectGroup:'pamir-e2e-taps'}).catch(()=>{});
  await cdp.detach().catch(()=>{});
}
