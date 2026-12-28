import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
p.setDefaultTimeout(3000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
await p.evaluate(()=>localStorage.ag1=JSON.stringify({run:{research:Array.from({length:40},(_,i)=>i<5?50+i*50:0),skills:[0,1,2]}}))
await p.reload()
const open=()=>p.locator('.town-dock button').nth(4).tap()
await open()
await p.locator('.sr-train select').selectOption('7')
await p.screenshot({path:'reports/skills-page.png'})
await p.locator('.sr-arms button').nth(2).tap()
await p.locator('[data-skill="4"]').tap()
await p.locator('.sr-set button').first().tap()
await p.reload()
await open()
assert.equal(await p.locator('.sr-train select').inputValue(),'7')
assert.match(await p.locator('.sr-set').innerText(),/Lv.5/)
assert.equal(await p.locator('.sr-arms button').nth(2).getAttribute('aria-pressed'),'true')
await p.setViewportSize({width:320,height:568})
await p.locator('#sr-sort').tap()
await p.screenshot({path:'reports/skills-small.png'})
await p.locator('.sr-set button').first().tap()
assert.match(await p.locator('.sr-set').innerText(),/빈칸/)
assert.deepEqual(errors,[])
console.log('PASS',p.url())
}finally{await browser.close()}
