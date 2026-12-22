import {mkdir,writeFile} from 'node:fs/promises';
import {dirname} from 'node:path';
import {expect,test} from '@playwright/test';
import type {WebAudioSound} from '../src/audio/engine';
import type {Game} from '../src/game/game';
import type {Khurshed} from '../src/game/entities/bosses3';
import type {Play} from '../src/game/play';
import {oldCampBoot} from './fixtures/asht-camp-native';
import {fold,foldFromCamp,foldRead,foldUntil} from './fixtures/asht-fold-native';
import {L} from './fixtures/well-native';

test.use({serviceWorkers:'block'});

test('137 Fold • the off-camera first heavy tell still has sound and a real on-screen reaction window before damage',async({page},info)=>{
  const runner=await oldCampBoot(page,{bosses:[],flags:{'lamb:orchard':1,'q:asht_water':0},coins:41});
  const j={...runner,page};await foldFromCamp(j);
  await j.walk(94.5,.23);await j.drive([],12);
  await foldUntil(j,[L],s=>s.boss?.awake===true,'native voluntary floor crossing',70,1);
  await j.drive([],3);
  expect(await foldRead(page)).toMatchObject({room:fold,hp:5,locked:true,abilities:[]});
  await j.capture(info,'137-starting-position-for-first-attack-reaction');
  const measured=await page.evaluate(()=>{
    const {__game:g,__sound:sound}=window as unknown as {__game:Game;__sound:WebAudioSound};
    const p=g.scene as Play,b=p.bossActive as Khurshed,source=sound.ctx;
    if(!source)throw Error('Native keyboard should have started the WebAudio context');
    sound.setVolumes(0,.7);
    const original=sound.sfx,create=source.createBufferSource;
    let frame=0,warning:number|null=null,firstVisible:number|null=null,rollActive:number|null=null,hit:number|null=null,firstMove=-1;
    let drawn='';
    const events:number[]=[];
    let inCue=false,audioSources=0;
    source.createBufferSource=function(){
      if(inCue)audioSources++;
      return create.call(source);
    };
    sound.sfx=function(name,pitch,vol){
      inCue=name==='windup';
      if(inCue)events.push(frame);
      try{original.call(this,name,pitch,vol);}finally{inCue=false;}
    };
    try{
      const previous=b.state;
      for(frame=1;frame<=500;frame++){
        g.update();
        if(warning===null&&b.windup>0){warning=frame;firstMove=b.state;}
        if(warning!==null){
          const overlap=Math.min(p.cam.x+p.cam.viewW,b.x+b.w)-Math.max(p.cam.x,b.x);
          // At least half this 48px rolling body is actually within the
          // viewport; not merely one pixel behind a clipped edge.
          if(firstVisible===null&&overlap>=24&&b.cy>=p.cam.y&&b.cy<=p.cam.y+p.cam.viewH){
            firstVisible=frame;g.render(1);drawn=g.canvas.toDataURL('image/png');
          }
          if(rollActive===null&&b.state===4&&b.stateT>=36)rollActive=frame;
          if(p.hp<5){hit=frame;break;}
          if(b.state!==firstMove&&b.state!==previous)break;
        }
      }
    }finally{
      sound.sfx=original;
      source.createBufferSource=create;
      sound.setVolumes(g.settings.music,g.settings.sfx);
    }
    return {warning,firstVisible,rollActive,hit,firstMove,drawn,events,audioSources,audioState:source.state,input:'stand still after genuine crossing'};
  });
  const {drawn,...facts}=measured;
  console.log('137 first-attack reaction',JSON.stringify(facts));
  expect(facts).toMatchObject({firstMove:4,warning:expect.any(Number),firstVisible:expect.any(Number),hit:expect.any(Number),
    audioState:'running'});
  expect(facts.audioSources).toBeGreaterThanOrEqual(1);
  expect(facts.events).toContain(facts.warning);
  expect(facts.hit!-facts.firstVisible!).toBeGreaterThanOrEqual(22);
  expect(facts.hit!-facts.warning!).toBeGreaterThan(facts.hit!-facts.firstVisible!);
  const path=info.outputPath('137-first-rolling-body-actually-enters-view.png');
  await mkdir(dirname(path),{recursive:true});
  await writeFile(path,Buffer.from(drawn.split(',')[1]!,'base64'));
});
