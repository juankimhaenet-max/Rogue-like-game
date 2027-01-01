// Diagnostic ONLY. Integer powers of decimal inputs retain cents even when
// a hypothetical hourly award would overflow the live safe-integer wallet.
import assert from 'node:assert/strict'
const unit=1000000n
const fixed=n=>BigInt(Math.round(n*Number(unit)))
function product(base,pairs,scale=1n){
 let a=fixed(base)*scale,b=unit
 for(const [rate,exponent] of pairs){
  a*=fixed(rate)**BigInt(exponent)
  b*=unit**BigInt(exponent)
 }
 return (a+b/2n)/b
}
export function projectedRate(m,cleared){
 const i=m.income
 const bonus=product(i.start,[[i.zone,cleared],[i.gate,Math.floor(cleared/5)],[i.chapter,Math.floor(cleared/30)]],1000n)
 return bonus+fixed(i.floorIncrement)*BigInt(cleared)/1000n
}
export function projections(m){
 const {income:i,walls:w,allStages}=m
 for(let n=0;n<=allStages;n++){
  assert.equal(projectedRate(m,n),BigInt(m.milliMinute(n)))
 }
 const last=m.sector({...m.fresh(),difficulty:m.difficulties.length-1,cleared:m.endStage-1})
 return [5000,10000].map(stage=>{
  assert(stage>allStages)
  const rate=projectedRate(m,stage)
  const hourly=rate*60n*fixed(i.awayRate)/(unit*1000n)
  const duration=Math.round(i.awayRate*i.awayCapHours*3600)
  const capped=rate*BigInt(duration)/60000n
  const scale=stage-allStages
  const hp=product(m.bossMaxHp(last),[[w.projectionHpRate,scale]])
  const hit=product((10+last.chapter+Math.floor(last.part/10))*last.bossDamage,[[w.projectionHitRate,scale]])
  const gold=rate/1000n+'.'+String(rate%1000n).padStart(3,'0')
  assert(Number.isFinite(m.rawMinute(stage)))
  assert(Math.abs(Number(gold)/m.rawMinute(stage)-1)<1e-10)
  const safe=[rate,hourly,capped].every(n=>n<=BigInt(m.economy.limits.maxWallet))
  if(!safe)assert.throws(()=>m.timeGold(m.milliMinute(stage),duration))
  else assert.equal(m.timeGold(Number(rate),duration),Number(capped))
  const drift=safe?String(BigInt(m.timeGold(m.milliMinute(stage),duration))-capped):null
  return {stage,hp:String(hp),hit:String(hit),gold,hourly:String(hourly),capped:String(capped),safe,drift}
 })
}
