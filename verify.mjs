import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(5000)
 const click=async name=>page.getByRole('button',{name}).first().click()
 await page.goto('http://localhost:5173/')
 await page.waitForFunction(()=>window.Game)
 let status=await page.evaluate(()=>{
 const g=new Game([0,0],()=>{})
 g.seek(30);g.hp=1;for(let i=0;i<60*180&&g.hp>0;i++){g.tick(1/60,0,0);if(g.choices.length)g.choose(g.choices[0])}
 const t=new Game([0,0],()=>{})
 t.xp=t.need;t.tick(1/60,0,0)
 const count=t.choices.length
 const prev=t.t;t.tick(1/60,1,0)
 return {hp:g.hp,time:g.t,count,frozen:t.t===prev}
 })
 console.log(status);assert(status.hp<=0&&status.frozen&&[3,4].includes(status.count))
 await page.keyboard.press('F2');await click('출격 준비');await click('테스트 시작')
 await click('레벨업')
 await page.getByText('장비 선택').waitFor()
 await page.keyboard.press('1')
 await click('무적');await click('자동 선택');await click('자동 이동');await click('×30')
 const start=Date.now()
 await page.getByText('발전소 재가동 성공').waitFor({timeout:140000})
 console.log('30x seconds',(Date.now()-start)/1000)
 await click('메인 화면');await click('영구 강화');await click('공격력')
 await page.reload();await click('테스트 모드')
 await click('영구 강화')
 await page.getByText(/공격력.*Lv.1/).waitFor()
 const state=await page.evaluate(()=>[localStorage.getItem('ag1'),JSON.parse(localStorage.agTest)])
 console.log(state);assert.equal(state[0],null);assert.equal(state[1].up[0],1);assert.deepEqual(errors,[])
}finally{await browser.close()}




