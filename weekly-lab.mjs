// Compare fixed movement policies, not human win rates. No player save is read here.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const code=await build({stdin:{contents:['game','meta','domain/weekly','domain/gearCatalog','application/weekly'].map(f=>"export * from './src/"+f+"'").join(';'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports
const weeks=Number(process.env.WEEKS||10),start=m.weekOf(Date.parse('2026-12-28T00:00Z'))
const choose=(name,fallback)=>process.env[name]?.split(',')||fallback
const totals=[]
const families=choose('FAMILY',['-1']).map(Number)
for(const family of families)
for(const equipment of choose('GEAR',['first','max']))for(const strategy of choose('MOVE',['circle','react']))for(const tier of choose('TIER',['0','1','2']).map(Number)){
 for(let h=0;h<3;h++){
  const results=[]
  for(let i=0;i<weeks;i++){
   const s=m.initial()
   s.characters=m.heroes.map(h=>h.name)
   s.crew[h]={lv:20,star:4,awake:1}
   const full=equipment==='max',mixed=equipment==='mixed',set=equipment==='set'
   for(let j=0;j<8;j++){
    const piece=m.give(s,family>=0?m.regular[family][j]:j*6+(j+1)%6,full||set||j===0||mixed&&j<4?8:mixed?7:5)
    piece.lv=full?45:set?40:mixed?32:j===0?15:20
    s.load[j]=piece.uid
   }
   s.weekly.access=2
   const g=m.enterWeekly(s,h,tier,()=>{},m.nextMonday(start+i)-1000)
   let hits=0,angle=0
   while(g.hp>0&&!g.timedOut){
    const r=g.relay,trace=g.trace.mark
    let x=Math.cos(.67*g.t+angle),y=Math.sin(.67*g.t+angle)
    if(strategy==='still')x=y=0
    else if(strategy!=='circle'&&r&&g.t>=r.start-1.2){
     x=r.escape?200:r.x-g.x;y=r.escape?0:r.y-g.y
     if(x*x+y*y<144)x=y=0
    }else if((strategy==='react'||strategy==='partial'&&g.trace.fired%3!==2)&&trace&&!trace.resolved&&g.t-trace.born>(strategy==='partial'?.58:.3)){
     x=g.x-trace.x;y=g.y-trace.y
     angle=Math.atan2(y,x)-.67*g.t
    }
    const hp=g.hp
    g.tick(1/60,x,y)
    if(hp>g.hp)hits++
    assert(!g.choices.length)
   }
   const card=g.weekly.card(g)
   if(card.cleared)assert.equal(card.fired,6)
   results.push({...card,hits,qualified:m.qualifies(card),kills:g.kills,max:g.max})
  }
  const sum=k=>results.reduce((a,c)=>a+Number(c[k]),0)
  const avg=k=>+(sum(k)/weeks).toFixed(1)
  totals.push({family,equipment,strategy,tier,h,tries:weeks,alive:sum('cleared'),qualified:sum('qualified'),seconds:avg('seconds'),cuts:avg('cuts'),avoided:avg('avoided'),hp:avg('health'),hits:avg('hits'),kills:avg('kills'),points:avg('points'),plus:results.filter(c=>m.stamp(c)==='S+').length,S:results.filter(c=>c.points>=8600&&c.cleared).length})
 }
}
console.log(JSON.stringify(totals))
