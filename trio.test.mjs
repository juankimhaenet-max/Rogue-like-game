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
for(const hero of ['민수','지우','소미']){
 await p.getByRole('button',{name:'장비',exact:true}).tap()
 await p.locator('.gear-hero').tap()
 await p.locator('.swap-hero button').filter({hasText:hero}).tap()
 await p.locator('.gear-screen nav button:last-child').tap()
 await p.locator('.launch').tap()
 await p.locator('.hud-zone').waitFor()
 if(await p.locator('.hud-zone').getAttribute('data-hero')!==String(['민수','지우','소미'].indexOf(hero)))throw Error('wrong pilot')
 await p.locator('.pauseBtn').tap()
 await p.getByText('정산 후 종료').tap()
 await p.getByText('메인 화면').tap()
 await p.locator('.nameplate').getByText(hero).or(p.getByText(hero,{exact:true})).first().waitFor()
}
console.log('3 heroes passed')
}finally{await b.close()}
