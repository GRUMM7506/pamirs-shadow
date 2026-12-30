import {expect} from '@playwright/test';
import {arena,D,J,L,R,shrine,well,type WellCourse,type WellNative} from './fixtures/well-native';
import {registerWellTests} from './fixtures/well-scenarios';

async function dropTo(j:WellNative,room:string,floor:number){
  let current=await j.state();
  for(let i=0;i<18&&current.bottom<floor-.1;i++){
    await j.drive([D,J],2);
    await j.drive([],25);
    const next=await j.state();
    expect(next.bottom,JSON.stringify({current,next})).toBeGreaterThan(current.bottom);
    current=next;
  }
  return j.stand(room,floor);
}

async function climbTo(j:WellNative,room:string,floor:number){
  let current=await j.state();
  for(let i=0;i<18&&current.bottom>floor+.1;i++){
    await j.drive([J],20);
    await j.drive([],25);
    const next=await j.state();
    expect(next.bottom,JSON.stringify({current,next})).toBeLessThan(current.bottom);
    current=next;
  }
  return j.stand(room,floor);
}

async function shrineEast(j:WellNative){
  await j.walk(34.55,.27);
  await j.stand(shrine,14);
  await j.drive([D,J],2);
  await j.drive([],31);
  await j.stand(shrine,20);
  await j.walk(38.85,.28);
  await j.stand(shrine,23);
  return j.walk(47.2,.28);
}

async function shrineMouth(j:WellNative){
  await j.walk(47.5,.17);
  return dropTo(j,shrine,32);
}

async function bowlShadowed(j:WellNative){
  const here=await j.state();
  if(here.bottom<=30){
    await j.walk(15.10,.16);
    await dropTo(j,well,33);
  }
  await j.walk(42.0,.23);
  await j.drive([],10);
  return j.stand(well,44);
}

async function roughWalk(j:WellNative,target:number,room:string){
  const visit=await j.state();
  const direction=visit.x<target?R:L;
  const done=(x:number)=>direction===R?x>=target:x<=target;
  for(let i=0;i<260;i++){
    const before=await j.state();
    expect(before).toMatchObject({room,hp:5,deaths:0});
    if(done(before.x)){await j.drive([],8);return j.state();}
    await j.drive([direction],8);
    const after=await j.state();
    if(after.grounded&&before.grounded&&Math.abs(before.x-after.x)<.20&&!done(after.x)){
      await j.drive([direction,J],17);
      await j.drive([direction],8);
    }
  }
  throw Error('Native risers cannot reach '+target+': '+JSON.stringify(await j.state()));
}

async function basinToShaft(j:WellNative){
  await roughWalk(j,15.14,well);
  await j.walk(14.66,.16);
  return j.stand(well,33);
}

async function wellGateToShaft(j:WellNative){
  await j.walk(7.38,.18);
  await j.hop(R,7,22);
  await j.stand(well,27);
  await j.walk(15.08,.18);
  return j.stand(well,27);
}
async function gateFromBelowOrAbove(j:WellNative){
  const s=await j.state();
  if(s.x>24&&s.bottom>=33)await basinToShaft(j);
  await j.walk(15.08,.17);
  const state=await j.state();
  if(state.bottom<24)await dropTo(j,well,24);
  if(state.bottom>24)await climbTo(j,well,24);
  await j.walk(10.63,.21);
  await j.stand(well,27);
  await j.hop(L,7,23);
  await j.stand(well,28);
  return j.walk(4.90,.19);
}
const course:WellCourse={
  shrineStartToApproach:shrineEast,
  lightGiftFromShrineStart:async j=>{
    await shrineEast(j);
    await j.drive([J],34);
    await j.drive([],17);
    await j.stand(shrine,20);
    await j.walk(50.2,.23);
    await climbTo(j,shrine,14);
    return j.drive([R],72);
  },
  shrineGiftToApproach:async j=>{
    await j.walk(47.2,.25);
    return dropTo(j,shrine,23);
  },
  shrineApproachToMouth:shrineMouth,
  wellMouthToDry:async j=>{
    await j.drive([],21);
    await j.walk(14.66,.18);
    return j.stand(well,3);
  },
  wellReturnToMouth:async j=>{
    const s=await j.state();
    if(s.x>24&&s.bottom>=33)await basinToShaft(j);
    else if(s.x<9&&Math.abs(s.bottom-28)<.1)await wellGateToShaft(j);
    await j.walk(15.06,.15);
    return climbTo(j,well,3);
  },
  shrineArrivalToSafe:async j=>{
    await j.drive([],13);
    await j.stand(shrine,32);
    await j.walk(47.5,.17);
    return climbTo(j,shrine,23);
  },
  wellToBowlShadowed:bowlShadowed,
  wellShadowedToBowl:async j=>{
    await j.walk(47.22,.18);
    await j.drive([],10);
    return j.stand(well,46);
  },
  wellBowlToBronzeGate:gateFromBelowOrAbove,
  bronzeStartToWellGate:j=>roughWalk(j,234.4,arena),
  bronzeWellToArenaShoulder:async j=>{
    await roughWalk(j,154.25,arena);
    return j.drive([L],65);
  },
  bronzeShoulderToWellGate:j=>roughWalk(j,234.4,arena),
  wellToCacheEntry:async j=>{
    await j.walk(14.66,.19);
    await dropTo(j,well,12);
    await j.walk(19.2,.23);
    await j.hop(R,8,25);
    await j.stand(well,11);
    return j.walk(35.3,.20);
  },
  wellGetCache:async j=>{
    await j.axes('Hold Down on the deliberately unmarked upper gallery boards',well,[[D,'y','more',14.35,90]]);
    await j.drive([],8);
    await j.stand(well,15);
    await j.walk(29.45,.18);
    await j.drive([L],1);
    await j.drive(['KeyX'],1);
    return j.drive([],20);
  },
  wellCacheToBowl:async j=>{
    await j.walk(23.95,.22);
    await j.hop(L,9,27);
    const landing=await j.state();
    expect(landing).toMatchObject({room:well,grounded:true,hp:5,deaths:0});
    expect([12,15,18]).toContain(landing.bottom);
    expect(landing.x).toBeLessThan(20.5);
    return landing;
  },
  cacheAmount:0,
};

registerWellTests(course);
