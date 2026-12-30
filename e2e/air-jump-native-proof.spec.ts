import { expect, test } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import type { Loop } from '../src/engine/loop';
import { loudness, RECIPES, renderRecipe, type Surface } from '../src/audio/sfxlib';
import { renderSfx, SFX } from '../src/audio/synth';

interface BufferRead {
  rate:number; duration:number; peak:number; prefix:number[]; context:string;
}
type W = Window & {
  __game: Game; __loop: Loop; __sound: {ctx?:AudioContext};
  __readJumpAudio:BufferRead[]; __recordJumpAudio:boolean;
};

test.use({serviceWorkers:'block'});
test('real game input sends separate ground and wing PCM to running WebAudio',async({page})=>{
  await page.addInitScript(()=>{
    const w=window as unknown as W;
    const start=AudioBufferSourceNode.prototype.start;
    w.__recordJumpAudio=false;w.__readJumpAudio=[];
    AudioBufferSourceNode.prototype.start=function(...args: Parameters<AudioBufferSourceNode['start']>){
      if (w.__recordJumpAudio && this.buffer) {
        const b=this.buffer,d=b.getChannelData(0);
        w.__readJumpAudio.push({rate:b.sampleRate,duration:b.duration,peak:d.reduce((pk,n)=>Math.max(pk,Math.abs(n)),0),
          prefix:Array.from(d.slice(400,656)),context:this.context.state});
      }
      return start.apply(this,args);
    };
    let loop:Loop;
    Object.defineProperty(w,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
    localStorage.setItem('expedition4:pamir_shadow_last','0');
    localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({lang:'ru',music:0,sfx:.82}));
    localStorage.setItem('expedition4:pamir_shadow_slot_0',JSON.stringify({
      version:3,room:'c_roof',saveId:'c_roof',abilities:['double'],coins:0,visited:['c_roof'],flags:{},bosses:[],
      difficulty:'normal',amulets:[],equipped:[],skin:'courier',
    }));
  });
  await page.goto('/?world=expedition&hd=1');
  await page.waitForFunction(()=>!!(window as unknown as W).__loop);
  const tick=(n:number)=>page.evaluate(n=>{const g=(window as unknown as W).__game;for(let i=0;i<n;i++)g.update();},n);
  const press=async(key:string,n:number)=>{
    await page.keyboard.down(key);
    try{await tick(n);}finally{await page.keyboard.up(key);}
  };
  const read=()=>page.evaluate(()=>{
    const w=window as unknown as W,p=w.__game.scene as Play;
    return {room:p.def.id,ground:p.player.onGround,vy:p.player.body.vy,available:p.player.doubleAvail,owns:p.has('double')};
  });
  await tick(15);
  expect(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).mainItems()[0])).toBe('Продолжить');
  await press('Enter',3);await tick(3);
  if(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).page)==='news'){await press('Escape',2);await tick(2);}
  await press('Enter',2);await tick(75);
  await page.waitForFunction(()=>{
    const w=window as unknown as W;
    if(!(w.__game.scene as Play).def)w.__game.update();
    return !!(w.__game.scene as Play).def&&w.__sound.ctx?.state==='running';
  });
  await tick(12);
  expect(await read()).toMatchObject({room:'c_roof',ground:true,owns:true,available:true});
  await page.evaluate(()=>{(window as unknown as W).__recordJumpAudio=true;});
  await press('Space',12);
  const first=await read();
  expect(first).toMatchObject({room:'c_roof',ground:false,available:true});
  expect(first.vy).toBeLessThan(0);
  await tick(5);
  await press('Space',1);
  const second=await read();
  expect(second).toMatchObject({room:'c_roof',ground:false,available:false});
  expect(second.vy).toBeLessThan(-4);
  await tick(52);
  const readings=await page.evaluate(()=>{const w=window as unknown as W;w.__recordJumpAudio=false;return w.__readJumpAudio;});

  const match=(name:'jump'|'djump',b:BufferRead)=>{
    const {rate}=b;
    const target=loudness(renderSfx(SFX[name]!,rate),rate);
    const surfs:Surface[]=name==='jump'?['brick','rock','pebble','sandstone','crystal','snow','adobe']:['rock'];
    return surfs.some(s=>Array.from({length:RECIPES[name]!.variants},(_,i)=>renderRecipe(name,rate,i,s,target)!)
      .some(d=>Math.abs(d.length/rate-b.duration)<1e-7&&b.prefix.every((v,i)=>Math.abs(v-d[i+400]!)<2e-6)));
  };
  const ground=readings.filter(b=>match('jump',b)), air=readings.filter(b=>match('djump',b));
  expect(ground).toHaveLength(1);
  expect(air).toHaveLength(1);
  expect([ground[0]?.context,air[0]?.context]).toEqual(['running','running']);
  expect(ground[0]!.duration).toBeGreaterThan(air[0]!.duration);
  console.log(JSON.stringify({first,second,ground:{...ground[0],prefix:undefined},air:{...air[0],prefix:undefined}}));
});
