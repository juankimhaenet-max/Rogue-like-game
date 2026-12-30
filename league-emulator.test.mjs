// Local Firestore emulator only. All users, replay inputs and signing keys here
// are disposable fixtures. Never run this against a production database.
import assert from 'node:assert/strict'
import {randomBytes,randomUUID,createHash} from 'node:crypto'
import {competition} from './server/competition.mjs'
import {leagueGame,leagueTick,weekOf,replay} from './server/replay.bundle.mjs'
function pilot(week,mode=0){
 const g=leagueGame(week)
 let phase=0
 while(g.hp>0&&!g.timedOut){
  const r=g.relay,trace=g.trace.mark
  let x=Math.cos(.67*g.t+phase),y=Math.sin(.67*g.t+phase)
  if(mode===2)x=y=0
  else if(r&&g.t>=r.start-1.2){
   x=r.escape?200:r.x-g.x;y=r.escape?0:r.y-g.y
   if(x*x+y*y<144)x=y=0
  }else if(mode!==1&&trace&&!trace.resolved&&g.t-trace.born>.3){
   x=g.x-trace.x;y=g.y-trace.y
   phase=Math.atan2(y,x)-.67*g.t
  }
  leagueTick(g,x,y)
 }
 return {inputs:g.weekly.inputs,card:g.weekly.card(g)}
}

const origin='http://127.0.0.1:9097',project='demo-neon-ranking'
const root=origin+'/v1/projects/'+project+'/databases/(default)/documents'
const a='fixture-'+randomUUID(),b='fixture-'+randomUUID()
const card=id=>createHash('sha256').update('neonrush.ranks.v1/'+id).digest('hex')
// Emulated user identities follow Firestore's mockUserToken fixture format.
function identity(uid,provider='google.com'){
 const part=v=>Buffer.from(JSON.stringify(v)).toString('base64url')
 const iat=Math.floor(Date.now()/1000)
 const payload={sub:uid,user_id:uid,iss:'https://securetoken.google.com/'+project,aud:project,
  iat,auth_time:iat,exp:iat+3600,firebase:{sign_in_provider:provider,identities:{}}}
 return 'Bearer '+part({alg:'none',typ:'JWT'})+'.'+part(payload)+'.'
}
const secret=randomBytes(32).toString('hex')
let now=Date.now()
const handler=competition({secret,origin,project,now:()=>now})
async function doc(path,uid,fields){
 const result=await fetch(root+'/'+path,{method:fields?'PATCH':'GET',headers:{
  Authorization:identity(uid),'Content-Type':'application/json'
 },body:fields?JSON.stringify({fields}):undefined})
 return result.status
}
const row=id=>'neonRushLeague/'+card(id)
const set=(mark,seal='c'.repeat(64))=>({mark:{integerValue:String(mark)},seal:{stringValue:seal}})
const run=(uid,action,extra={})=>handler({uid,action,...extra},identity(uid))
for(const id of [a,b])assert.equal(await doc('neonRushProgress/'+id,id,{revision:{integerValue:'1'},payload:{stringValue:'{}'}}),200)
assert.equal((await handler({action:'start',uid:a},identity(b))).status,403)
assert.equal((await handler({action:'start',uid:a},identity(a,'anonymous'))).status,403)
assert.equal((await handler({action:'start',uid:a},'')).status,401)
const base=weekOf(now)*20000
assert.equal(await doc(row(b),a,set(base+3140)),403)
for(const d of [set(0),set(base+10001),set(base+38,'xyz'),{...set(base+72),email:{stringValue:'x'}}, {mark:{integerValue:String(base+4500)}}]){
 assert.equal(await doc(row(a),a,d),403)
}
const start=await run(a,'start')
assert.equal(start.status,200)
const weak=pilot(start.week,1),strong=pilot(start.week)
assert(strong.card.points>weak.card.points&&strong.card.cleared&&weak.card.cleared)
const receipt={ticket:start.ticket,inputs:strong.inputs}
assert.equal((await run(a,'finish',receipt)).error,'early')
now+=91000
assert.equal((await run(b,'finish',receipt)).error,'ticket')
assert.equal((await run(a,'finish',{...receipt,inputs:'.'.repeat(5400)})).error,'incomplete')
assert.equal((await run(a,'finish',{...receipt,inputs:'x'})).error,'request')
assert.equal((await run(a,'finish',{...receipt,inputs:'!'.repeat(5400)})).error,'incomplete')
const second=await run(a,'start'),third=await run(b,'start')
now+=91000
const low=await run(a,'finish',{ticket:second.ticket,inputs:weak.inputs,points:9999})
assert.equal(low.points,weak.card.points)
const replies=await Promise.all([run(a,'finish',receipt),run(a,'finish',receipt)])
assert.equal(replies.filter(r=>r.updated).length,1)
assert(replies.every(r=>r.best===strong.card.points))
assert.equal((await run(a,'finish',{ticket:second.ticket,inputs:weak.inputs})).best,strong.card.points)
// An unsigned, well-shaped legacy value never appears on the verified board.
assert.equal(await doc(row(b),b,set(base+10000)),200)
let ranks=await run(a,'board')
assert.equal(ranks.status,200)
assert(!ranks.rows.some(x=>x.id===card(b)))
assert.equal(ranks.self.points,strong.card.points)
const write=await run(b,'finish',{...receipt,ticket:third.ticket})
assert.equal(write.best,strong.card.points)
ranks=await run(a,'board')
assert.equal(ranks.rows.find(x=>x.id===card(b)).place,ranks.self.place)
assert.deepEqual(Object.keys(ranks.rows[0]).sort(),['id','place','points'])
assert.equal(await doc(row(a),b,set(base+8888)),403)
now+=7*86400000
assert.equal((await run(a,'finish',receipt)).error,'rollover')
assert.equal((await run(a,'board')).rows.length,0)
console.log('Verified competition',weak.card.points,strong.card.points,'identity, ownership, score recomputation, retry race, ties, expiry and rollover passed')
