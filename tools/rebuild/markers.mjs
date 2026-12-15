import '../world4/runtime.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const {allRooms}=await import('../../src/world/world.ts')
const {parseRoom}=await import('../../src/world/room.ts')
const {roomInfos,travelStops}=await import('../../src/ui/worldmap.ts')
const {FOES}=await import('../../src/game/rushrules.ts')
const {ABILITY_INFO}=await import('../../src/story/abilities.ts')
const {QUESTS}=await import('../../src/game/quests.ts')
const {FRESCO_IDS,SONG}=await import('../../src/game/lore.ts')
const data=JSON.parse(fs.readFileSync(new URL('../../docs/WORLD_4_REBUILD.json',import.meta.url)))
const html=fs.readFileSync(new URL('../../docs/WORLD_4_REBUILD_ATLAS.html',import.meta.url),'utf8')
const b=JSON.parse(html.split('const D=')[1].split(';\nconst $=')[0])
assert.deepEqual(b,data)
const live=allRooms()
const map=new Map(b.rooms.map(r=>[r.id,r]))
let gates=0,ports=0,ents=0
for (let r of live){
 const m=map.get(r.id),defs=JSON.parse(JSON.stringify(parseRoom(r).ents)),info=roomInfos().get(r.id)
 for(const k of ['id','name','zone','x','y','w','h','rows','footprint'])assert.deepEqual(m[k],r[k])
 assert.deepEqual(m.ents,defs)
 assert.equal(m.save,info.save)
 gates+=defs.filter(e=>e.type==='gate').length
 ents+=defs.length
 const markers=b.edges.filter(e=>e.a===r.id&&e.source==='roomInfos')
 assert.equal(markers.length,info.hidden.length+info.doors.length)
 for(let d of [...info.hidden,...info.doors]){
  const [x,y]='lr'.includes(d.side)?[d.edge,d.pos*r.h]:[d.pos*r.w,d.edge]
  assert(markers.some(e=>e.b===d.to&&e.side===d.side&&Math.abs(x-e.at[0])<.00001&&Math.abs(y-e.at[1])<.00001))
  ports++
 }
}
assert.deepEqual(b.travel.stops.sort(),travelStops(live.map(r=>r.id)).map(r=>r.id).sort())
for(let e of FOES)assert.equal(b.arenas[e.id].room,e.room)
assert.deepEqual(Object.keys(b.skills),Object.keys(ABILITY_INFO))
assert.deepEqual(QUESTS.map(q=>q.id),b.quests.filter(q=>!q.project).map(q=>q.id))
assert.deepEqual(FRESCO_IDS.sort(),b.rooms.flatMap(r=>r.fresco||[]).sort())
assert.deepEqual(b.song.map(({rooms,...s})=>s),SONG)
console.log({rooms:live.length,ents,gates,ports,bosses:FOES.length,abilities:Object.keys(ABILITY_INFO).length,quests:QUESTS.length,frescoes:FRESCO_IDS.length,song:SONG.length})
