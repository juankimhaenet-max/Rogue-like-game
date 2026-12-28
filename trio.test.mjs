import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:360,height:640},isMobile:true,hasTouch:true})
p.setDefaultTimeout(3000)
await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
await p.locator('.launch').tap()
await p.screenshot({path:'reports/trio.png'})
await p.evaluate(()=>localStorage.ag1=JSON.stringify({characters:['라온','세라','노크','하린']}))
await p.reload()
for(const hero of ['민수','지우','소미']){
 await p.locator('.launch').tap()
 if(await p.locator('#heroes button').count()!==3)throw Error('roster')
 await p.locator('#heroes button').filter({hasText:hero}).tap()
 await p.locator('.deploy .primary').tap()
 await p.locator('.pauseBtn').tap()
 await p.getByText('정산 후 종료').tap()
 await p.getByText('메인 화면').tap()
 await p.locator('.nameplate').getByText(hero).or(p.getByText(hero,{exact:true})).first().waitFor()
}
console.log('3 heroes passed')
}finally{await b.close()}
