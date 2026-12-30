import type {Profile,Gear} from '../meta'

export const cloudLimit=850000
export const byteSize=(payload:string)=>new TextEncoder().encode(payload).length
export const capacityHint=(bytes:number)=>bytes>cloudLimit?'기기 전용 저장 중 · 가방을 정리해 동기화하세요.':
 bytes>=cloudLimit*.7?'저장 용량 '+Math.floor(bytes*100/cloudLimit)+'% · 여분 장비를 합성하거나 분해하세요.':''

// Large bags share a dictionary of (item, grade, level, protections). The stream
// encodes the exact original order. A zero token marks a non-sequential UID.
type Dictionary={formats:number[][],count:number,stream:string}
function compress(bag:Gear[]):Dictionary{
 const codes=new Map<string,number>(),formats:number[][]=[],buf:number[]=[]
 const put=(n:number)=>{
  if(!Number.isSafeInteger(n)||n<0)throw Error('장비 번호 오류')
  while(n>=128){buf.push(128+n%128);n=Math.floor(n/128)}
  buf.push(n)
 }
 let previous=0
 for(const g of bag){
  const flags=Number(!!g.lock)+2*Number(!!g.fresh)
  const key=g.id+'/'+g.rank+'/'+g.lv+'/'+flags
  let code=codes.get(key)
  if(!code){code=formats.push([g.id,g.rank,g.lv,flags]);codes.set(key,code)}
  if(g.uid!==previous+1){put(0);put(g.uid)}
  put(code)
  previous=g.uid
 }
 let binary=''
 for(let i=0;i<buf.length;i+=8192)binary+=String.fromCharCode(...buf.slice(i,i+8192))
 return {formats,count:bag.length,stream:btoa(binary)}
}
function gear(uid:number,tuple:unknown):Gear{
 if(!Array.isArray(tuple)||tuple.length!==4||!tuple.every(Number.isSafeInteger))throw Error('장비 데이터 손상')
 const [id,rank,lv,flags]=tuple
 if(flags<0||flags>3)throw Error('장비 표시 정보 손상')
 return {uid,id,rank,lv,lock:!!(flags&1),fresh:!!(flags&2)}
}
function expand(data:Dictionary){
 if(!data||!Array.isArray(data.formats)||!Number.isSafeInteger(data.count)||data.count<0||
    typeof data.stream!=='string'||data.count>data.stream.length)throw Error('장비 목록 손상')
 const binary=atob(data.stream),rows:Gear[]=[]
 let i=0,uid=0
 function get(){
  let n=0
  for(let scale=1;scale<=2**49&&i<binary.length;scale*=128){
   const c=binary.charCodeAt(i++)
   n+=scale*(c&127)
   if(c<128&&Number.isSafeInteger(n))return n
  }
  throw Error('장비 참조 손상')
 }
 while(i<binary.length){
  let code=get()
  if(!code){uid=get();code=get()}else uid++
  rows.push(gear(uid,data.formats[code-1]))
 }
 if(rows.length!==data.count)throw Error('장비 수량 손상')
 return rows
}
export function encode(profile:Profile){
 if(profile.bag.length<200)return JSON.stringify(profile)
 return JSON.stringify({...profile,version:4,bag:compress(profile.bag),packed:'dictionary-1'})
}
export function unpack(raw:unknown):Gear[]{
 // The original v4 saves used one five-integer array per item.
 if(!Array.isArray(raw))return expand(raw as Dictionary)
 return raw.map(row=>{
  if(!Array.isArray(row)||row.length!==5||!Number.isSafeInteger(row[0]))throw Error('장비 데이터 손상')
  return gear(row[0],row.slice(1))
 })
}
