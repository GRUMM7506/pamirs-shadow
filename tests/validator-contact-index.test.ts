import { expect,test } from 'vitest';
import { build } from '../src/world/expedition-build';
import { validateWorld } from '../src/world/validator';

test('sparse graph contacts still distinguish nearby and sealed keys, lamps and rewards',()=>{
  const room=build('contact','Contact',0,0,['1'],{
    piers:[],sealBoundaries:true,openings:[],blocks:[[1,12,28,15],[14,1,14,11]],
  },[
    {type:'start',x:4,y:11},
    {type:'shrine',x:5,y:11,ability:'light'},
    {type:'lever',x:7,y:11,flag:'reachable-lever'},
    {type:'lamp',x:10,y:10,flag:'reachable-lamp',need:1},
    {type:'coins',x:12,y:11,amount:5},
    {type:'lever',x:20,y:11,flag:'sealed-lever'},
    {type:'lamp',x:23,y:10,flag:'sealed-lamp',need:1},
    {type:'coins',x:25,y:11,amount:5},
  ],{zone:'varzob'});
  const report=validateWorld([room],{start:'contact'});
  expect(report.order).toEqual(expect.arrayContaining([
    'ab:light (contact)','flag:reachable-lever (contact)','flag:reachable-lamp:open (contact)',
  ]));
  expect(report.errors).toEqual(expect.arrayContaining([
    expect.stringContaining('flag:sealed-lever'),
    expect.stringContaining('flag:sealed-lamp:open'),
  ]));
  expect(report.warnings).toEqual([expect.stringContaining('(25,11)')]);
});
