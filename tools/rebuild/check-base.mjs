import '../world4/runtime.mjs';
const {validateWorld}=await import('../../src/world/validator.ts')
const {allRooms}=await import('../../src/world/world.ts')
let first={}
const rep=validateWorld(allRooms(),{start:'c_roof',final:'h_throne',onReach:(keys,stand)=>{for(let [id,s] of stand)if(s.size&&!(id in first))first[id]=[...keys].filter(k=>k.startsWith('ab:')||k.startsWith('flag:boss:'))}})
console.log(JSON.stringify({first,...rep}))
