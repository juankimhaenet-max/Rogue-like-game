import type {Game} from '../game'
import type {PowerRelay} from './powerGrid'
import {layout,score,weeklyRules as rules} from './weekly'

// Independent streams keep every wave in the same place relative to the player,
// regardless of equipment, critical hits or how many effects were displayed.
function stream(seed:number){
 let n=seed>>>0
 return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
}
export class WeeklyCourse{
 readonly map
 readonly config
 readonly combat
 ranked=false
 inputs=''
 private nextWave=0
 private waveIndex=0
 private guardian=false
 quick=0
 settled=false
 constructor(readonly week:number,readonly tier:number){
  this.map=layout(week)
  this.config=rules.tiers[tier]
  this.combat=stream(week*137+41)
 }
 get label(){return (this.ranked?'검증전':this.config.name)+' · '+this.map.formation.name}
 wave(g:Game){
  if(!this.guardian&&g.t>=rules.guardian){
   this.guardian=true
   g.spawn(9,10,stream(this.week))
   const boss=g.enemies[g.enemies.length-1]
   boss.x=g.x+158;boss.y=g.y-179
   g.msg('경비대장 출현 · 끝까지 버티세요')
  }
  if(g.t+1e-7<this.nextWave)return
  const cfg=this.config,index=this.waveIndex++,elapsed=Math.floor(g.t/30)
  this.nextWave+=cfg.cadence*(1-.08*elapsed)
  const random=stream(Math.imul(this.week,733)+index*7283)
  const {formation,pattern}=this.map
  const direction=Math.PI*2*random(),n=cfg.crowd+elapsed
  for(let j=0;j<n&&g.enemies.length<cfg.limit;j++){
   const a=direction+(pattern===0?Math.PI*(j%2)+.36*Math.floor(j/2):pattern===1?j*.32:Math.PI*2*j/n)
   const d=290+random()*120
   const id=formation.types[Math.floor(random()*formation.types.length)]
   g.spawn(id,4+g.t*.15,random)
   const enemy=g.enemies[g.enemies.length-1]
   enemy.x=g.x+Math.cos(a)*d
   enemy.y=g.y+Math.sin(a)*d
   enemy.readyAt=g.inSight(enemy)?g.t+.4:Infinity
  }
 }
 cut(relay:PowerRelay,t:number){
  this.quick+=Math.floor(rules.points.quick*Math.max(0,Math.min(1,(relay.until-t)/(relay.until-relay.start))))
 }
 card(g:Game){
  const cleared=g.t>=rules.seconds&&g.hp>0
  return score({seconds:Math.floor(g.t),cuts:g.relayCount,quick:this.quick,avoided:g.trace.avoided,fired:g.trace.fired,
   health:g.hp>0?Math.max(1,Math.round(1000*Math.min(1,g.hp/g.max))):0,cleared})
 }
}
