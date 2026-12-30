import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'

const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true})
 const url=process.env.URL||pathToFileURL('Afterglow.html').href
 const tap=name=>p.getByRole('button',{name,exact:true}).tap()
 const saved=()=>p.evaluate(()=>JSON.parse(localStorage.ag1))
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(7000)
 const now=new Date('2026-12-29T08:30:00Z')
 await p.clock.install({time:now});await p.clock.pauseAt(new Date(+now+1000))
 const step=ms=>p.clock.runFor(ms),tab=i=>p.locator('.town-dock button[data-menu]').nth(i).tap()
 const fixture=async s=>{await p.evaluate(v=>localStorage.ag1=JSON.stringify(v),s);await p.reload();await p.locator('.launch').waitFor();await p.evaluate(()=>document.fonts.ready);await step(150)}
 await p.goto(url);await tap('게스트로 시작');await p.locator('.launch').waitFor();await p.evaluate(()=>document.fonts.ready);await step(250);

 // Start with a fragile pilot at the first real roadblock, with no previous assistance.
 await fixture({run:{cleared:14,best:14}})
 const lesson=p.locator('.cut-lesson')
 for(let j=0;j<42&&!await lesson.count();j++)await step(1000)
 assert.match(await lesson.innerText(),/1-15/)
 await tap('첫 전원 끊으러 가기')
 await step(4300)
 const move=async angle=>{
  for(const k of ['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'])await p.keyboard.up(k)
  if(angle===null)return
  const x=Math.cos(angle),y=Math.sin(angle)
  if(Math.abs(x)>.36)await p.keyboard.down(x>0?'ArrowRight':'ArrowLeft')
  if(Math.abs(y)>.36)await p.keyboard.down(y>0?'ArrowDown':'ArrowUp')
 }
 const finish=p.getByRole('button',{name:'약화 적용 · 정산하기'})
 let sawGuide=false
 for(let j=0;j<128&&!await finish.isVisible();j++){
  if(await p.locator('.debrief').isVisible())break
  if(await p.locator('.pick').first().isVisible()){
   await p.locator('.pick').first().tap()
   await step(50)
   continue
  }
  const {preview,dir}=await p.evaluate(()=>({
   preview:!!document.querySelector('.grid-guide:not(.first-plug)'),
   dir:document.querySelector('.relay-bearing')?.style.transform
  }))
  sawGuide||=preview
  await move(preview?dir?Number(dir.slice(7,-4)):null:j*.75)
  await step(preview?154:870)
 }
 await move(null)
 assert(sawGuide)
 assert(await finish.isVisible(),(await p.locator('section').innerText()).slice(0,150))
 assert(await p.getByRole('button',{name:'계속 전투'}).isVisible())
 assert.match(await p.locator('section').innerText(),/첫 전원 차단 성공/)
 await finish.tap()
 await step(250)
 const settlement=await p.locator('.debrief').innerText()
 assert.match(settlement,/최대 HP/)
 assert.match(settlement,/1-15/)
 assert.match(settlement,/−6%/)
 await tap('로비')
 await step(500)
 const info=p.locator('.cut-compare span')
 const [a,boss]=(await info.innerText()).replaceAll(',','').split(' → ').map(Number)
 assert.equal(boss,Math.round(a*.94))
 assert(await info.evaluate(e=>e.clientHeight<34&&e.scrollWidth<=e.clientWidth))
 const {run,cutGuide}=await saved()
 assert.equal(run.outage.boss,15)
 assert.equal(run.outage.count,1)
 assert.equal(cutGuide,true)
 await p.reload()
 await p.locator('.launch').waitFor()
 await step(3200)
 assert.equal(await lesson.count(),0)
 assert.equal((await saved()).run.outage.count,1)
 console.log('First loss, guide, manual cut, same boss HP −6%, one-time prompt, reload')
 assert.deepEqual(errors,[])
}finally{await b.close()}
