import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:1280,height:720}})
const errors=[];p.on('pageerror',e=>errors.push(e.message))
await p.addInitScript(()=>{let seed=128;Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)})
await p.goto(process.argv[2]||process.env.URL||'http://localhost:5173/')
await p.getByRole('button',{name:'게스트로 시작',exact:true}).click()
await p.waitForFunction(()=>window.Game)
const report=await p.evaluate(()=>{
let g=new Game([0,0],()=>{}),events=[],max=0,alive=true,at=0
g.auto=true
for(let i=0;i<60*900&&!g.timedOut&&!g.won;i++){
 // No longer assume that circling the boss without playing its objectives wins.
 const goal=g.power.finish??g.duel?.task?.marker
 const dx=goal?goal.x-g.x:Math.cos(g.t*.6),dy=goal?goal.y-g.y:Math.sin(g.t*.6)
 if(goal&&dx*dx+dy*dy<64)g.tick(1/60,0,0)
 else g.tick(1/60,dx,dy)
 if(g.hp<=0){alive=false;at=g.t;g.god=true;g.hp=100}
 if(g.event>events.length)events.push(Math.round(g.t))
 max=Math.max(max,g.enemies.length)
}
let a=new Game([0,0],()=>{});a.levels[0]=3;a.levels[6]=1;a.auto=true;a.reward(5);let blocked=!a.evolved;a.reward(10)
return {events,max,alive,at,t:g.t,won:g.won,kills:g.kills,hp:g.hp,lv:g.lv,levels:g.levels,evolved:g.evolved,blocked,valid:a.evolved}
})
console.log(report);assert(report.valid&&report.blocked&&report.won)

const click=async s=>p.getByRole('button',{name:s,exact:false}).first().click({timeout:3000})
const key=s=>p.keyboard.press(s)
await p.screenshot({path:'reports/menu.png'})
await p.locator('.launch').click();await p.waitForTimeout(500)
await key('Escape');await click('정산 후 종료');await click('로비')
await key('F2');await p.locator('.launch').click()
await click('무적');await click('무기 MAX');await click('출력 코어');await click('진화 상자')
await p.waitForFunction(()=>document.body.innerText.includes('시스템 리셋'))
await click('자동 선택');await click('적 500');await key('F2');await p.waitForTimeout(700);await p.screenshot({path:'reports/battle.png'})
await key('F2');await click('05:00');await click('패시브 MAX');await click('×30')
await p.getByText('서버 방어망 파괴 성공').waitFor({timeout:15000}).catch(async e=>{console.log(await p.locator('body').innerText());throw e})
await click('로비');await p.locator('.training-row[data-stat="0"] button[data-count="1"]').click()
assert.equal(await p.evaluate(()=>JSON.parse(localStorage.agTest).up[0]),1)
assert.deepEqual(errors,[])
}finally{await b.close()}



