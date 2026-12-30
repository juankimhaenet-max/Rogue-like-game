import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const require=createRequire(import.meta.url)
const {build}=createRequire(require.resolve('vite'))('esbuild')
const code=await build({stdin:{contents:"export * from './src/meta';export * from './src/game';export * from './src/domain/campaign'",resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports,s=m.initial()
for(let i=0;i<m.allStages;i++){
 s.run.difficulty=Math.floor(i/300);s.run.cleared=i%300
 const g=new m.Game(s.up,()=>{},i%3,0,s)
 assert.equal(g.mission.n,i%300+1)
 assert.equal(g.mission.chapter,Math.floor(i%300/30))
 assert.equal(g.mission.difficulty.name,m.difficulties[s.run.difficulty].name)
 assert(g.arena&&g.threat>=1)
}
// The continuous hold mechanic is specific to the power district.
const g=new m.Game(s.up,()=>{},0,0,m.initial())
g.hp=50
for(const t of [45,135,225]){
 g.t=t;g.updateRelay(.1)
 assert(g.relay);g.x=g.relay.x;g.y=g.relay.y
 g.updateRelay(.5);g.x+=90;g.updateRelay(.5)
 assert.equal(g.relay.held,0)
 g.x-=90;g.updateRelay(1)
 assert(!g.relay)
}
assert.equal(g.gold,105);assert.equal(g.relayCount,3);assert(g.hp>50)
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 p.setDefaultTimeout(4000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
 for(let i=0;i<10;i++){
  const pilot=i%3,cleared=i*30+6
  await p.evaluate(({pilot,cleared})=>localStorage.ag1=JSON.stringify({characters:['민수','지우','소미'],run:{difficulty:1,cleared,best:300+cleared,pilot}}),{pilot,cleared})
  await p.reload()
  await p.locator('.launch').tap()
  const label=p.locator('.hud-zone')
  await label.waitFor()
  assert.equal(await label.getAttribute('data-hero'),String(pilot))
  assert((await label.innerText()).includes('노말 '+(i+1)+'-7 · '+m.rules.chapters[i][0]))
  assert.equal(await p.locator('#heroes,#maps').count(),0)
  if(i===4){await p.waitForTimeout(850);await p.screenshot({path:'reports/sortie-chip.png'})}
 }
 await p.evaluate(()=>localStorage.agTest=JSON.stringify({run:{cleared:277,best:277}}))
 await p.reload()
 await p.locator('.launch').waitFor()
 await p.keyboard.press('F2')
 await p.locator('.launch').tap()
 const tap=name=>p.getByRole('button',{name,exact:true}).tap()
 await tap('05:00')
 await p.locator('.hud-boss').waitFor()
 assert((await p.locator('.hud-boss').innerText()).includes('제로 데이'))
 await p.keyboard.press('F2')
 await p.waitForTimeout(1100)
 await p.screenshot({path:'reports/sortie-boss.png'})
 await p.locator('.pauseBtn').tap()
 await tap('정산 후 종료')
 await tap('다시 전투')
 await p.locator('.hud-zone[data-chapter="9"]').waitFor()
 assert.deepEqual(errors,[])
 console.log('1500 route mappings, relay, 10 direct launches, final boss, retry passed',p.url())
}finally{await b.close()}
