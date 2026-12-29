import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const browser=await chromium.launch({channel:'chrome'})
const url=process.env.URL||pathToFileURL('Afterglow.html').href
const web=!url.startsWith('file:')
const out='reports/entry/'
mkdirSync(out,{recursive:true})
try{
 const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844},reducedMotion:'reduce'})
 p.setDefaultTimeout(7000)
 const failures=[]
 p.on('pageerror',err=>failures.push(err.message))
 const title=p.getByRole('heading',{name:'네온러시'})
 const guest=p.getByRole('button',{name:'게스트로 시작',exact:true})
 const google=p.getByRole('button',{name:'Google로 로그인',exact:true})
 const screenshot=name=>p.screenshot({path:out+name+'.png'})
 const lobby=p.locator('.launch')
 if(web){
  // Hold only the engine bundle to check the actual loading screen on a cold start.
  let resume
  const wait=new Promise(resolve=>{resume=resolve})
  await p.route(/\/(assets\/ui-[\w-]+\.js|src\/ui\.ts)(\?.*)?$/,async route=>{
   await wait
   await route.continue()
  },{times:1})
  try{
   await p.goto(url,{waitUntil:'commit'})
   await title.waitFor()
   await p.locator('.rush-sky img').evaluate(img=>img.decode())
   assert.match(await p.locator('.entry-status').innerText(),/게임 준비 중/)
   assert.equal(await lobby.count(),0)
   await screenshot('splash')
  }finally{resume()}
 }else await p.goto(url)
 await guest.waitFor()
 await google.waitFor()
 await p.evaluate(()=>document.fonts.ready)
 await p.locator('.rush-sky img').evaluate(img=>img.decode())
 assert.equal(await lobby.count(),0)
 assert(!await p.locator('.town-dock').isVisible())
 const sizes=[[320,568],[360,640],[390,844],[430,932],[412,915],[768,1024],[844,390],[1366,768]]
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height})
  const logo=await title.boundingBox(),g=await google.boundingBox(),b=await guest.boundingBox()
  const note=await p.locator('.entry-info').boundingBox()
  assert(logo.y>=0&&logo.x>=0&&logo.x+logo.width<=width&&logo.y+logo.height<g.y,'title '+width)
  assert(g.height>=44&&b.height>=44&&g.y+g.height<=b.y&&b.y+b.height<=note.y&&note.y+note.height<=height,'buttons '+width)
  assert(await p.locator('.welcome-actions button').evaluateAll(rows=>rows.every(b=>b.clientWidth>=b.scrollWidth-1)))
  if([320,390,844].includes(width))await screenshot('entry-'+width)
 }
 await p.setViewportSize({width:390,height:844})
 if(!web){
  await google.tap()
  await p.locator('.entry-error').filter({hasText:/웹 버전/}).waitFor()
 }
 assert.equal(await p.evaluate(()=>localStorage.getItem('ag1')),null)
 await guest.tap()
 await lobby.waitFor()
 assert(await p.evaluate(()=>!!JSON.parse(localStorage.ag1).run))
 await p.reload()
 await lobby.waitFor()
 assert.equal(await guest.count(),0)
 await p.getByRole('button',{name:'설정',exact:true}).tap()
 await p.getByRole('button',{name:'Google 계정 연결'}).tap()
 await p.getByRole('button',{name:'게스트로 계속하기'}).tap()
 await lobby.tap()
 await p.locator('.hud-zone').waitFor()
 assert.deepEqual(failures,[])
 console.log('Title, eight viewports, guest consent, resume, settings, sortie OK',url)
}finally{await browser.close()}
