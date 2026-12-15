import '../world4/runtime.mjs';
const {roomInfos}=await import('../../src/ui/worldmap.ts')
const {parseRoom}=await import('../../src/world/room.ts')
const {BOSS_NAMES}=await import('../../src/story/bosses.ts')
const {ZONES}=await import('../../src/world/zones.ts')
const {challenge}=await import('../../src/world/difficulty.ts')
const {NPCS,SONG,FRESCOES}=await import("../../src/game/lore.ts")
const {QUESTS}=await import("../../src/game/quests.ts")
const {ABILITY_INFO}=await import("../../src/story/abilities.ts")
const rooms=[...roomInfos().values()].map(({def, ...m})=>{
const {rows,legend,decorations,...r}=def
return {...r,rows,...m,...challenge(def),ents:parseRoom(def).ents,water:rows.some(x=>/[~w]/.test(x))}
})
console.log(JSON.stringify({rooms,abilities:ABILITY_INFO,song:SONG,quests:QUESTS,npcs:Object.fromEntries(Object.entries(NPCS).map(([id,n])=>[id,n.name])),frescoes:Object.fromEntries(Object.entries(FRESCOES).map(([id,f])=>[id,f.title])),bosses:BOSS_NAMES,zones:Object.fromEntries(Object.values(ZONES).map(z=>[z.id,z.name]))}))
