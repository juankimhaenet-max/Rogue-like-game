import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
p.setDefaultTimeout(6000)
await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
await p.locator('.map-open').waitFor()
await p.evaluate(()=>localStorage.ag1=JSON.stringify({gold:15320,alloy:250,wild:20,core:42,crew:[{lv:1,star:1,awake:0,frag:7}],vault:Array.from({length:30},()=>({lv:0,rank:0,frag:1})),run:{cleared:72,best:72}}))
await p.reload()
const tap=name=>p.getByRole('button',{name,exact:true}).tap()
await tap('스테이지 맵')
await p.screenshot({path:'reports/map.png'})
assert.equal(await p.locator('.trail [data-state="해방"]').count(),12)
await tap('다음 챕터')
assert.equal(await p.locator('.trail [data-state="잠김"]').count(),30)
await tap('내 위치')
await tap('닫기')
await p.setViewportSize({width:320,height:568})
await p.screenshot({path:'reports/wallet.png'})
assert.equal(await p.locator('.wallet-blue').textContent(),'307')
await tap('유물')
await tap('복원 · 다이아 3')
await p.reload()
await p.locator('.map-open').waitFor()
assert.equal(await p.locator('.wallet-blue').textContent(),'304')
assert.equal(await p.locator('.wallet-red').textContent(),'42')
}finally{await browser.close()}
