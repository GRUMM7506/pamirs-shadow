import {expect,test} from 'vitest';
import {makeRimCloudRoad} from '../src/world/expedition-rim-cloud-road';
import {makeRimCloudEnd} from '../src/world/expedition-rim-cloud-end';
import {RIM_CLOUD_ROAD_RECEIPT} from '../src/world/cloud-rim-road-route';
import {RIM_CLOUD_END_LAYOUT as L,RIM_CLOUD_END_RECEIPT} from '../src/world/cloud-rim-end-route';
import {cloudEndLinked,cloudEndCrossing,cloudEndSaveMounted,cloudEndLocalPaid} from '../src/story/expedition-cloud-end-route';
import {replayCloudEnd,replayCloudEndEntrance,replayCloudEndReturn,replayCloudEndBlocked,replayCloudEndTeaToStart} from '../src/world/cloud-end-replay';
import {newSave} from '../src/game/save';
import {parseRoom,type RoomDef} from '../src/world/room';
function change(d:RoomDef,x:number,y:number,ch:string){d.rows[y]=d.rows[y]!.slice(0,x)+ch+d.rows[y]!.slice(x+1);}
test('true old roof, both facing variants; dry ascent to actual samovar and no-kit reverse gallery',()=>{
 const road=makeRimCloudRoad(true,true),end=makeRimCloudEnd(true);
 expect(cloudEndLinked(end,road)).toBe(true);expect(cloudEndSaveMounted(end)).toBe(true);
 expect(replayCloudEndEntrance(road,end)).toBe(true);expect(replayCloudEndEntrance(road,end,true)).toBe(true);
 expect(replayCloudEnd(end,parseRoom(end).map,road)).toBe(true);
 expect(replayCloudEnd(end,parseRoom(end).map,road,false)).toBe(true);
 expect(replayCloudEndTeaToStart(end,parseRoom(end).map,road)).toBe(true);expect(replayCloudEndReturn(end,road)).toBe(true);
});
test('strict approach proof: physical cold gate and true denied rest, reciprocal no kit',()=>{
 const road=makeRimCloudRoad(true,true),end=makeRimCloudEnd(true),s=newSave();
 s.visited=[road.id,end.id];
 for(const v of [undefined,false,true,0,-1,2,'1',NaN,Infinity]){
  if(v===undefined)Reflect.deleteProperty(s.flags,RIM_CLOUD_ROAD_RECEIPT);else s.flags[RIM_CLOUD_ROAD_RECEIPT]=v as number;
  expect(cloudEndCrossing(road,end,s,'u',74,-1)).toBe(false);
  expect(cloudEndCrossing(end,road,s,'d',74,34)).toBe(true);
  expect(replayCloudEndBlocked(road,end,v)).toBe(true);
  expect(replayCloudEnd(end,parseRoom(end).map,road,false,v)).toBe(true);
 }
 s.flags[RIM_CLOUD_ROAD_RECEIPT]=1;expect(cloudEndCrossing(road,end,s,'u',74,-1)).toBe(true);
 expect(cloudEndCrossing(road,end,s,'u',77,-1)).toBe(false);
 expect(cloudEndCrossing(road,end,s,'d',74,-1)).toBe(false);
 s.flags[RIM_CLOUD_END_RECEIPT]=true as unknown as number;expect(cloudEndLocalPaid(s)).toBe(false);
 s.flags[RIM_CLOUD_END_RECEIPT]=1;expect(cloudEndLocalPaid(s)).toBe(true);
});
test('mutation: damaged reciprocal collar or samovar cannot unlock/earn; old read geometry untouched',()=>{
 const old=makeRimCloudRoad(true),road=makeRimCloudRoad(true,true),end=makeRimCloudEnd(true);
 for(let y=0;y<old.rows.length;y++)for(let x=0;x<old.rows[y]!.length;x++)if(x<L.road[0]||x>L.road[1]||y>8)expect(road.rows[y]![x]).toBe(old.rows[y]![x]);
 const bad=structuredClone(road);change(bad,74,1,'#');expect(cloudEndLinked(end,bad)).toBe(false);expect(replayCloudEndEntrance(bad,end)).toBe(false);
 const broken=structuredClone(end);change(broken,L.samovar[0],L.samovar[1]+1,'.');expect(cloudEndSaveMounted(broken)).toBe(false);expect(replayCloudEnd(broken,parseRoom(broken).map,road)).toBe(false);
});

test('panorama journal compact labels fit six and seven tabs in every locale',async()=>{
 const {cloudEndJournalTabs}=await import('../src/ui/cloud-end-journal');
 const {textWidth}=await import('../src/gfx/font');
 const optional={en:['Finds','Views'],ru:['Находки','Виды'],tg:['Ёдгориҳо','Манзара']} as const;
 for(const lang of ['en','ru','tg'] as const)for(const bird of [false,true]){
  const labels=[...cloudEndJournalTabs(lang),...(bird?[optional[lang][0]]:[]),optional[lang][1]],step=440/labels.length;
  const bounds=labels.map((label,index)=>{const center=Math.round(20+step*(index+.5)),width=textWidth(label);return {left:center-width/2,right:center+width/2};});
  for(const b of bounds){expect(b.left).toBeGreaterThanOrEqual(20);expect(b.right).toBeLessThanOrEqual(460);expect(b.left-15).toBeGreaterThanOrEqual(14);expect(b.right+15).toBeLessThanOrEqual(466);}
  for(let i=1;i<bounds.length;i++)expect(bounds[i]!.left-bounds[i-1]!.right).toBeGreaterThanOrEqual(4);
 }
});
