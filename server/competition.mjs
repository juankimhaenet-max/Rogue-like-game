import {createHash,createHmac,timingSafeEqual} from 'node:crypto'
import {replay,weekOf} from './replay.bundle.mjs'

const collection='neonRushLeague',step=20000,pageSize=100
const signature=/^[0-9a-f]{64}$/
class Failure extends Error{
 constructor(status,reason){super(reason);this.status=status}
}
function requireState(ok,status,reason){
 if(!ok)throw new Failure(status,reason)
}
function same(a,b){
 return typeof a==='string'&&signature.test(a)&&timingSafeEqual(Buffer.from(a),Buffer.from(b))
}

// Firestore verifies the Firebase ID token against the Google-only owner rule.
// The verifier cannot read another account. It requests only the revision.
export function competition({secret,origin,project,now=Date.now,request=fetch}){
 const root='projects/'+project+'/databases/(default)/documents'
 const documents=origin+'/v1/'+root
 const mac=(...args)=>createHmac('sha256',secret).update(JSON.stringify(['neon-rush-v1',...args])).digest('hex')
 return async function handle(body,authorization){
  try{
   const {action,uid}=body||{}
   requireState(typeof secret==='string'&&secret.length>=40,503,'setup')
   requireState(typeof uid==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(uid)&&
      typeof authorization==='string'&&/^Bearer [\w.-]{20,8192}$/.test(authorization),401,'login')
   requireState(['board','start','finish'].includes(action),400,'request')
   const id=createHash('sha256').update('neonrush.ranks.v1/'+uid).digest('hex')
   const time=now(),week=weekOf(time),base=week*step
   const path='/'+collection+'/'+id
   async function firestore(url,method='GET',data,missing=false){
    const resp=await request(documents+url,{method,redirect:'error',signal:AbortSignal.timeout(7500),
     headers:{Authorization:authorization,'Content-Type':'application/json'},
     body:data?JSON.stringify(data):undefined})
    if(missing&&resp.status===404)return
    if([401,403,404].includes(resp.status))throw new Failure(403,'login')
    if([409,412].includes(resp.status)||resp.status===400&&
       (await resp.json())?.error?.status==='FAILED_PRECONDITION')throw new Failure(409,'retry')
    requireState(resp.ok,503,'database')
    return resp.json()
   }
   await firestore('/neonRushProgress/'+uid+'?mask.fieldPaths=revision')
   if(action==='start'){
    requireState(weekOf(time+92000)===week,409,'rollover')
    const ticket=[week,time,mac('start',id,week,time)].join('.')
    return {status:200,ticket,week}
   }
   const parse=doc=>{
    const key=doc?.name?.split('/').pop(),mark=Number(doc?.fields?.mark?.integerValue)
    if(!key||!signature.test(key)||!Number.isInteger(mark)||mark<=base||mark>base+10000)return
    if(!same(doc.fields.seal?.stringValue,mac('result',key,mark)))return
    return {id:key,points:mark-base}
   }
   if(action==='board'){
    const rows=[]
    const field={fieldPath:'mark'}
    const query={
     from:[{collectionId:collection}],
     where:{compositeFilter:{op:'AND',filters:[
      {fieldFilter:{field,op:'GREATER_THAN',value:{integerValue:String(base)}}},
      {fieldFilter:{field,op:'LESS_THAN_OR_EQUAL',value:{integerValue:String(base+10000)}}}
     ]}},
     orderBy:[{field,direction:'DESCENDING'},{field:{fieldPath:'__name__'},direction:'DESCENDING'}],
     limit:pageSize
    }
    // Paginate past invalid receipts, never give an unverified row a rank.
    const seen=new Set()
    let place=0,finished=false
    for(let page=0;page<10&&!finished;page++){
     const result=await firestore(':runQuery','POST',{structuredQuery:query})
     const docs=result.flatMap(v=>v.document?[v.document]:[])
     for(const doc of docs){
      const card=parse(doc)
      if(!card||seen.has(card.id))continue
      seen.add(card.id)
      if(card.points!==rows.at(-1)?.points)place=rows.length+1
      rows.push({...card,place})
      if(rows.length===pageSize)break
     }
     if(rows.length===pageSize||docs.length<pageSize){finished=true;break}
     const last=docs.at(-1)
     query.startAt={before:false,values:[last.fields.mark,{referenceValue:last.name}]}
    }
    requireState(finished,503,'database')
    const self=rows.find(x=>x.id===id)??parse(await firestore(path,'GET',null,true))
    return {status:200,week,rows,self}
   }
   const {ticket,inputs}=body
   requireState(typeof ticket==='string'&&ticket.length<120&&typeof inputs==='string'&&inputs.length===5400,400,'request')
   const parts=ticket.split('.'),start=Number(parts[1])
   requireState(+parts[0]===week&&weekOf(start)===week,409,'rollover')
   requireState(parts.length===3&&Number.isSafeInteger(start)&&same(parts[2],mac('start',id,week,start)),403,'ticket')
   requireState(time>=start+88000,409,'early')
   requireState(time<=start+86400000,409,'expired')
   // No client-provided points, character stats, times or completion flags.
   const card=replay(week,inputs)
   requireState(card&&card.points>0&&card.points<=10000,422,'incomplete')
   for(let attempt=0;attempt<3;attempt++){
    const prior=await firestore(path,'GET',null,true)
    const best=parse(prior)?.points||0
    if(best>=card.points)return {status:200,points:card.points,best,updated:false}
    const mark=base+card.points
    const currentDocument=prior?{updateTime:prior.updateTime}:{exists:false}
    try{
     await firestore(':commit','POST',{writes:[{currentDocument,update:{
      name:root+path,fields:{mark:{integerValue:String(mark)},seal:{stringValue:mac('result',id,mark)}}
     }}]})
     return {status:200,points:card.points,best:card.points,updated:true}
    }catch(e){if(e.status!==409)throw e}
   }
   throw new Failure(409,'retry')
  }catch(e){
   return e instanceof Failure?{status:e.status,error:e.message}:{status:503,error:'unavailable'}
  }
 }
}
