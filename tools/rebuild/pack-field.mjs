// Optional size optimization after expedition.mjs. No network or dependencies.
import fs from 'node:fs'
import { paper } from './expedition-paper.mjs'
await import('./field-print.mjs')
const home=new URL('../../docs/',import.meta.url)
const json=fs.readFileSync(new URL('WORLD_4_EXPEDITION.json',home),'utf8')
const html=fs.readFileSync(new URL('./expedition.html',import.meta.url),'utf8')
function pack(s){let out=[],dict=new Map;
for(let i=0;i<s.length;){let key=s.slice(i,i+4),a=dict.get(key),n=0;
 if(a!=null)for(let t of a){if(i-t>65535)continue;let j=0;while(j<130&&i+j<s.length&&s[i+j]==s[t+j])j++;if(j>n){n=j;var d=i-t}}
 let end=i+Math.max(1,n);
 if(n>=4)out.push(n+124,d>>8,d&255);else{end=i+1;let v=s.charCodeAt(i);if(v<128)out.push(v);else out.push(255,v>>8,v&255)}
 for(;i<end;i++){let k=s.slice(i,i+4),a=dict.get(k);if(!a){dict.set(k,[i])}else{a.unshift(i);if(a.length>12)a.pop()}}
}return Buffer.from(out).toString('base64')}
function readPlan(b){let a=atob(b),s=[];for(let i=0;i<a.length;){let v=a.charCodeAt(i++);if(v<128)s.push(a[i-1]);else{let x=a.charCodeAt(i++)*256+a.charCodeAt(i++);if(v===255)s.push(String.fromCharCode(x));else for(let k=0;k<v-124;k++)s.push(s[s.length-x])}}return JSON.parse(s.join(''))}
const data=pack(json)
if(JSON.stringify(readPlan(data))!==json)throw Error('Non-canonical data or compression error')
fs.writeFileSync(new URL('WORLD_4_EXPEDITION.html',home),html.replace('<!--PAPER-->',()=>paper(JSON.parse(json),home)).replace('/*ATLAS*/',()=> '('+readPlan.toString()+")('"+data+"')"))
