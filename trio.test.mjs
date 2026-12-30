import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:360,height:640},isMobile:true,hasTouch:true})
p.setDefaultTimeout(3000)
await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
await p.getByRole('button',{name:'게스트로 시작',exact:true}).click()
await p.locator('.launch').tap()
await p.screenshot({path:'reports/trio.png'})
await p.evaluate(()=>localStorage.ag1=JSON.stringify({characters:['라온','세라','노크','하린']}))
await p.reload()
for(const hero of ['키온','틴트','리프']){
 await p.getByRole('button',{name:'장비',exact:true}).tap()
 await p.getByRole('button',{name:'대원',exact:true}).tap()
 await p.locator('.crew-room .catalog button').filter({hasText:hero}).tap()
 if(await p.locator('.crew-select').isEnabled())await p.locator('.crew-select').tap()
 await p.locator('.menu-return').tap()
 assert(await p.locator('.gear-hero').isVisible())
 await p.locator('.menu-return').tap()
 await p.locator('.launch').tap()
 await p.locator('.hud-zone').waitFor()
 if(await p.locator('.hud-zone').getAttribute('data-hero')!==String(['키온','틴트','리프'].indexOf(hero)))throw Error('wrong pilot')
 await p.locator('.pauseBtn').tap()
 await p.getByText('정산 후 종료').tap()
 await p.getByRole('button',{name:'로비',exact:true}).tap()
 if(await p.locator('.identity b').innerText()!==hero)throw Error('wrong lobby identity')
}
console.log('3 heroes passed')
}finally{await b.close()}
