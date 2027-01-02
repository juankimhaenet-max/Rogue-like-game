import economy from '../data/economy.json'
export {economy}
export const {income,walls,training:statRules,gear:gearRules}=economy
export const whole=(v:number)=>Number.isSafeInteger(v)&&v>=0
export function sumSafe(...values:number[]){
 let total=0
 for(const n of values){
  if(!whole(n)||n>Number.MAX_SAFE_INTEGER-total)throw Error('보유 수량을 확인해 주세요.')
  total+=n
 }
 return total
}
export function interpolate(points:number[][],n:number,log=false){
 let [p,y]=points[0]
 if(n<=p)return y
 for(let j=1;j<points.length;j++){
  const [q,z]=points[j]
  if(n<=q){
   const x=(n-p)/(q-p)
   return log&&y>0?y*(z/y)**x:y+(z-y)*x
  }
  p=q;y=z
 }
 return y
}
// n is the highest completed zone, never an unverified entry or current replay.
// The first column is the base curve, with a small extra step at each gate.
export function rawMinute(n:number){
 const best=Math.max(0,Math.min(economy.limits.maxStage,Math.floor(n)))
 return best*income.floorIncrement+income.start*income.zone**best*income.gate**Math.floor(best/5)*income.chapter**Math.floor(best/30)
}
export function milliMinute(best:number,factor=1){
 if(!whole(best)||!Number.isFinite(factor)||factor<0)throw Error('수입 기준 오류')
 return sumSafe(Math.round(rawMinute(best)*factor*1000))
}
export function timeGold(rate:number,seconds:number){
 if(!whole(rate)||!whole(seconds))throw Error('보상 시간 오류')
 const value=rate*seconds
 if(Number.isSafeInteger(value))return Math.floor(value/60000)
 return sumSafe(Number(BigInt(rate)*BigInt(seconds)/60000n))
}
export const minuteRate=(best:number,factor=1)=>milliMinute(best,factor)/1000
export const recommendedLevel=(best:number)=>Math.floor(interpolate(gearRules.recommendedLevels,best))
export const gradeTarget=(best:number)=>Math.max(0,gearRules.recommendedRanks.filter(n=>best>=n).length-1)
export const rateAt=(best:number)=>minuteRate(best)/income.start
export function encounterGrowth(stage:number,boss:boolean){
 const block=Math.floor((stage-1)/5)%walls.beats.length
 const rest=stage>30&&stage%30>0&&stage%30<=3
 // Boss damage bonuses and ordinary damage grow at different speeds.
 // Apply only the curve for this encounter, never the two together.
 const health=interpolate(boss?economy.lobby.bossHealth:economy.lobby.mobHealth,stage)
 return {
  hp:interpolate(walls.hp,stage,true)*(rest?walls.recovery:1)*health,
  boss:boss?interpolate(walls.boss,stage,true)*walls.beats[block]:1,
  hit:interpolate(walls.hit,stage,true)*(rest?walls.recovery:1),
  rating:Math.round(interpolate(walls.ratings,stage-1,true)*(boss?walls.bossPremium*walls.beats[block]**.4:1)*(rest?.94:1))
 }
}
export const upgradeBracket=(lv:number,caps:number[])=>caps.findIndex(c=>lv<=c)
// Interpolate entire distributions, not a sampled grade. Manual boxes tilt
// toward the upper tail among the ranks unlocked at this frontier.
export function dropWeights(best:number,field=false){
 const bands=gearRules.bands
 const i=bands.findIndex(row=>row[0]>=best)
 const hi=i<0?bands.length-1:i,lo=Math.max(0,hi-1)
 const a=bands[lo],b=bands[hi],t=lo===hi?0:Math.min(1,(best-a[0])/(b[0]-a[0]))
 const weights=a.slice(1).map((v,k)=>(v+(b[k+1]-v)*t)*(field?1+gearRules.fieldBoost*k:1))
 const sum=weights.reduce((v,k)=>v+k,0)
 return weights.map(v=>v/sum)
}
export function rollGrade(best:number,field:boolean,roll:number){
 const weights=dropWeights(best,field)
 for(let i=0;i<weights.length;i++)if((roll-=weights[i])<0)return i
 return weights.length-1-weights.reverse().findIndex(n=>n>0)
}
export const fusionFee=(rank:number)=>gearRules.fusionGold[rank]??0
export const fieldGoldFactor=(completed:number)=>Math.max(1,(minuteRate(completed)/income.field.goldBase)**income.field.goldExponent)
export function boostCredit(t:number,cuts:number,won:boolean){
 const r=income.rush
 return t<r.minSeconds?0:Math.floor(t*r.perSecond+cuts*r.perCut+Number(won)*r.win)
}
