import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(5000)
 const click=async name=>page.getByRole('button',{name}).first().click()
 await page.goto(process.env.URL||'http://localhost:5173/')
 await page.getByRole('button',{name:'게스트로 시작',exact:true}).click()
 await page.waitForFunction(()=>window.Game)
 let status=await page.evaluate(()=>{
 const g=new Game([0,0],()=>{})
 g.seek(30);g.hp=1;for(let i=0;i<60*180&&g.hp>0;i++){g.tick(1/60,0,0);if(g.choices.length)g.choose(g.choices[0])}
 const t=new Game([0,0],()=>{})
 // The first level must offer the signature upgrade and two active skills.
 t.xp=t.need-5;t.wave=()=>{}
 for(let i=0;i<60*15;i++)t.tick(1/60,0,0)
 if(t.lv!==1||t.choices.length||t.xp!==t.need-5)throw Error('Timer triggered a draft')
 t.drops.push({x:t.x,y:t.y,chest:-1,value:5})
 t.tick(1/60,0,0)
 if(t.xp!==0)throw Error('The last gem must pay for the level immediately')
 const count=t.choices.length
 if(t.lv!==2||t.choices[0]!==0||t.choices.some(id=>id===1||id===2))throw Error('Invalid first weapon choice')
 const prev=t.t;t.tick(1/60,1,0)
 return {hp:g.hp,time:g.t,count,frozen:t.t===prev}
 })
 console.log(status);assert(status.hp<=0&&status.frozen&&status.count===3)
 await page.keyboard.press('F2');await page.locator('.launch').click()
 await click('레벨업')
 await page.getByText('무기 강화').waitFor()
 await page.keyboard.press('1')
 await click('무적');await click('자동 선택');await click('자동 이동');await click('×30')
 const start=Date.now()
 await page.getByText('서버 방어망 파괴 성공').waitFor({timeout:140000})
 console.log('30x seconds',(Date.now()-start)/1000)
 await click('로비');await page.locator('.training-row[data-stat="0"] button[data-count="1"]').click()
 await page.reload();await click('설정');await click('테스트 모드')
 
 await page.locator('.training-row[data-stat="0"][data-level="1"]').waitFor()
 const state=await page.evaluate(()=>[localStorage.getItem('ag1'),JSON.parse(localStorage.agTest)])
 console.log(state);assert(!state[0]||JSON.parse(state[0]).up[0]===0);assert.equal(state[1].up[0],1);assert.deepEqual(errors,[])
}finally{await browser.close()}




