import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
const page=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390},deviceScaleFactor:2})
const errors=[];page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(4500)
await page.goto(pathToFileURL('Afterglow.html').href)
await page.getByText(/출격 준비/).tap()
await page.getByText('전투 시작').tap()
const client=await page.context().newCDPSession(page)
for(const type of ['touchStart','touchMove','touchEnd']){
 await client.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:type==='touchStart'?200:310,y:220}]})
 await page.waitForTimeout(type==='touchMove'?680:100)
}
await page.locator('.pauseBtn').tap()
await page.getByText('계속하기').tap()
await page.locator('.pauseBtn').tap()
await page.getByText('정산 후 종료').tap()
await page.getByText('메인 화면').tap()
await page.getByText(/기지 · 성장/).tap()
await page.getByText('무료 상자 받기').tap()
await page.getByRole('button',{name:'장비',exact:true}).tap()
await page.getByText('상세 정보',{exact:true}).tap()
await page.getByText('닫기',{exact:true}).tap()
assert.deepEqual(errors,[])
console.log('touch flow passed')
}finally{await b.close()}
