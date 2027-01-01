import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:360,height:720},isMobile:true,hasTouch:true})
 const errors=[],outgoing=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(r.method()!=='GET')outgoing.push(r.method())})
 p.setDefaultTimeout(5000)
 const now=new Date('2026-12-30T03:00:00Z')
 await p.clock.install({time:now})
 await p.clock.pauseAt(new Date(+now+1000))
 const step=ms=>p.clock.runFor(ms)
 const tap=q=>p.locator(q).tap()
 const stored=()=>p.evaluate(()=>JSON.parse(localStorage.ag1))
 const wallet=async()=>{const s=await stored();return [s.gold,s.alloy,s.core]}
 const open=async()=>{await p.locator('.town-dock button:last-child').waitFor();await step(100);await tap('.town-dock button:last-child')}
 const offer=id=>'[data-offer="'+id+'"]'
 const get=async id=>{
  await tap(offer(id))
  assert.match(await p.locator('.checkout').innerText(),/실결제 0원/)
  await tap('[data-confirm]')
  assert.match(await p.locator('.checkout').innerText(),/체험 완료/)
  await tap('[data-cancel]')
 }
 await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
 await p.getByRole('button',{name:'게스트로 시작'}).tap()
 await open()
 await tap(offer('starter'))
 await tap('[data-cancel]')
 assert.deepEqual(await wallet(),[0,0,0])
 await tap(offer('pass'))
 await p.locator('.menu-return').tap()
 assert(await p.locator('.stock').isVisible())
 await p.locator('.menu-return').tap()
 assert.equal((await stored()).beta.unlocked,false)
 await open()
 await get('starter')
 assert.deepEqual(await wallet(),[720,12,1])
 assert(await p.locator(offer('starter')).isDisabled())
 await get('supplies')
 assert.deepEqual(await wallet(),[1080,32,3])
 assert(await p.locator(offer('supplies')).isDisabled())
 await tap('[data-tab="pass"]')
 const reward=kind=>'[data-claim-beta="track-0-'+kind+'"]'
 assert.equal(await p.locator('.pass-step').count(),16)
 assert(await p.locator(reward('free')).isDisabled())
 await p.evaluate(()=>{const s=JSON.parse(localStorage.ag1);s.best=s.seconds=60;localStorage.ag1=JSON.stringify(s)})
 await p.reload()
 await open()
 await tap('[data-tab="pass"]')
 assert(await p.locator(reward('plus')).isDisabled())
 await tap(reward('free'))
 assert.deepEqual(await wallet(),[1224,35,3])
 await get('pass')
 assert.equal((await stored()).beta.unlocked,true)
 assert(await p.locator(reward('free')).isDisabled())
 const first=JSON.parse(readFileSync('src/data/betaShop.json','utf8')).steps[0]
 const rate=JSON.parse(readFileSync('src/data/economy.json','utf8')).income.start
 const expected=[1464+first.plusMinutes*rate,40+first.plus[1],4+first.plus[2]]
 await tap(reward('plus'))
 assert.deepEqual(await wallet(),expected)
 assert(await p.locator(reward('plus')).isDisabled())
 await p.reload()
 await open()
 for(const id of ['starter','supplies','pass'])assert(await p.locator(offer(id)).isDisabled())
 await tap('[data-tab="pass"]')
 for(const track of ['free','plus'])assert(await p.locator(reward(track)).isDisabled())
 assert.deepEqual(await wallet(),expected)
 assert.deepEqual(errors,[])
 assert.deepEqual(outgoing,[],'Beta orders must stay local for guests')
 console.log('Beta UI passed · cancel, guest, daily, free/plus, reload, no checkout network')
}finally{await browser.close()}
