import {expect,test} from 'vitest';
import {makeAshtCamp} from '../src/world/expedition-asht-camp';
import {makeAshtSalt} from '../src/world/expedition-asht-salt';
import {validateWorld} from '../src/world/validator';

test.each([
  {name:'no abilities',kit:[]},
  {name:'Dash, Wall and Pogo',kit:['dash','wall','pogo']},
])('a visitor with $name but no Swim can retreat from every Salt landing',({kit})=>{
  const camp=makeAshtCamp(false,true),salt=makeAshtSalt(true);
  // Isolate the real Camp/Salt geometry from the longer story. The non-Swim
  // states are a blank kit and the physical abilities at full-world step 15.
  camp.ents=[...camp.ents!.filter(e=>e.type!=='npc'),...kit.map(ability=>({type:'shrine',x:40,y:10,ability}))];
  salt.ents=salt.ents!.filter(e=>e.type!=='ashtWater');
  const report=validateWorld([camp,salt],{start:'a_camp',final:'a_salt'});
  expect(report.reachableRooms).toBe(2);
  expect(report.errors).toEqual([]);
  kit.forEach(a=>expect(report.order).toContain('ab:'+a+' (a_camp)'));
});
