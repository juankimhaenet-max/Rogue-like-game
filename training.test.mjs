import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
const stats=JSON.parse(readFileSync(new URL('./src/data/autoTraining.json',import.meta.url)))
const price=stats.reduce((n,s)=>n+5*s.price+10*s.step,0)
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true})
 p.setDefaultTimeout(12000)
 const now=new Date('2026-12-30T03:00:00Z')
 await p.clock.install({time:now});await p.clock.pauseAt(new Date(+now+1000))
 await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
 await p.getByRole('button',{name:'게스트로 시작',exact:true}).click()
 const rows=p.locator('.training-row button')
 await rows.first().waitFor()
 assert.equal(await rows.count(),6)
 assert(await rows.first().isDisabled())
 await p.evaluate(gold=>localStorage.ag1=JSON.stringify({gold,up:[0,0,0,0,0,0]}),price)
 await p.reload()
 for(let i=0;i<6;i++){
  const btn=rows.nth(i)
  for(let j=1;j<=5;j++){
   assert.equal(await btn.locator('div').innerText(),String(stats[i].price+stats[i].step*(j-1)))
   await btn.tap()
  }
  assert.equal(await btn.locator('div').innerText(),String(stats[i].price+5*stats[i].step))
 }
 const state=await p.evaluate(()=>JSON.parse(localStorage.ag1))
 assert.deepEqual(state.up,[5,5,5,5,5,5])
 assert.equal(state.gold,0)
 await p.reload()
 await rows.first().waitFor()
 assert.equal(await p.locator('.training-row button:disabled').count(),6)
 await p.evaluate(()=>localStorage.ag1=JSON.stringify({gold:10000000,up:Array(6).fill(9997)}))
 await p.reload()
 await p.locator('.training-modes button').last().tap()
 for(let i=0;i<6;i++)await rows.nth(i).tap()
 await p.reload()
 await rows.first().waitFor()
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.ag1).up),Array(6).fill(9999))
 assert.equal(await rows.last().innerText(),'최대 달성')
 await p.screenshot({path:'reports/training-max.png'})
}finally{await browser.close()}
