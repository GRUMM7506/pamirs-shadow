import type {SaveData} from '../game/save';

type Progress=Pick<SaveData,'flags'>;

/**
 * New errand fields have discrete writers. Imports may retain arbitrary values.
 * An unrecognised stage is inert, not a fresh offer: a damaged completion
 * record must never make the errand pay twice. Do not rewrite unrelated flags.
 */
export function errandState(s:Progress,key:string):0|1|2|null{
  const v:unknown=s.flags[key];
  if(v===undefined||v===0)return 0;
  return v===1||v===2?v:null;
}

/** Every new observation writer emits exactly one numeric 1. */
export function errandProof(s:Progress,key:string):boolean{
  return s.flags[key]===1;
}

/** Existing story receipts can legitimately be booleans in older saves. */
export function legacyStoryReceipt(v:unknown):boolean{
  return v===true||typeof v==='number'&&Number.isFinite(v)&&v>0;
}

/** A true new acceptance cannot inherit receipts unrelated to any accepted errand. */
export function clearErrandProof(s:Progress,...keys:string[]):void{
  for(const key of keys)Reflect.deleteProperty(s.flags,key);
}
