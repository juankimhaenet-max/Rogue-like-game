import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:1280,height:720}})
const errors=[];p.on('pageerror',e=>errors.push(e.message))
await p.goto(process.argv[2]||'http://localhost:5173/')
await p.waitForFunction(()=>window.Game)
const report=await p.evaluate(()=>{
let g=new Game([0,0],()=>{}),events=[],max=0,alive=true,at=0
g.auto=true
for(let i=0;i<60*1900&&!g.won;i++){
 g.tick(1/60,Math.cos(g.t*.6),Math.sin(g.t*.6))
 if(g.hp<=0){alive=false;at=g.t;g.god=true;g.hp=100}
 if(g.event>events.length)events.push(Math.round(g.t))
 max=Math.max(max,g.enemies.length)
}
let a=new Game([0,0],()=>{});a.levels[0]=5;a.levels[6]=1;a.auto=true;a.reward(5);let blocked=!a.evolved;a.reward(10)
return {events,max,alive,at,t:g.t,won:g.won,kills:g.kills,hp:g.hp,lv:g.lv,levels:g.levels,evolved:g.evolved,blocked,valid:a.evolved}
})
console.log(report);assert(report.valid&&report.blocked&&report.won)

const click=async s=>p.getByRole('button',{name:s,exact:false}).first().click({timeout:3000})
const key=s=>p.keyboard.press(s)
await p.screenshot({path:'menu.png'})
await click('출격 준비');await click('전투 시작');await p.waitForTimeout(500)
await key('Escape');await click('정산 후 종료');await click('메인 화면')
await key('F2');await click('출격 준비');await click('테스트 시작')
await click('무적');await click('무기 MAX');await click('증폭 회로');await click('진화 상자')
await p.waitForFunction(()=>document.body.innerText.includes('태양'))
await click('자동 선택');await click('적 500');await key('F2');await p.waitForTimeout(700);await p.screenshot({path:'battle.png'})
await key('F2');await click('05:00');await click('×30')
await p.getByText('발전소 재가동 성공').waitFor({timeout:15000}).catch(async e=>{console.log(await p.locator('body').innerText());throw e})
await click('메인 화면');await click('영구 강화');await click('공격력')
console.log(await p.evaluate(()=>[localStorage.ag1,localStorage.agTest]))
assert.deepEqual(errors,[])
}finally{await b.close()}



