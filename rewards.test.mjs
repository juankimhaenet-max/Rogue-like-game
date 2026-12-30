import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:360,height:640},isMobile:true,hasTouch:true})
p.setDefaultTimeout(3000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
await p.getByRole('button',{name:'게스트로 시작',exact:true}).click()
const tap=name=>p.getByRole('button',{name,exact:true}).tap()
const art=async()=>p.locator('.catalog .ability,.entries .ability').evaluateAll(a=>a.map(e=>e.getBBox().width>5?e.outerHTML:''))
await p.screenshot({path:'reports/new-lobby.png'})
await tap('전투 도감')
const icons=await art()
await tap('패시브')
icons.push(...await art())
await tap('돌아가기')
await tap('스킬')
await tap('스킬 도감')
icons.push(...await art())
assert.equal(new Set(icons).size,65)
assert(!icons.includes(''))
await tap('로비')
await tap('설정');await tap('테스트 모드')
await p.locator('.launch').tap()
await p.locator('.hud-zone').waitFor()
assert.equal(await p.locator('.hud-items>div:first-child span[title]').count(),1)
for(const name of ['picks','circuits']){
 if(!await p.locator('.pick').first().isVisible())await tap('레벨업')
 await p.locator('.pick').first().waitFor()
 const box=await p.locator('.rewards article').boundingBox()
 const title=await p.locator('.pick-title').boundingBox()
 assert(await p.locator('.pick-level').evaluate(e=>e.scrollWidth<=e.clientWidth&&e.getBoundingClientRect().right<=e.closest('article').getBoundingClientRect().right))
 assert(title.y>=box.y&&title.y+title.height<=box.y+box.height)
 assert.doesNotMatch(await p.locator('.rewards').innerText(),/홀수|짝수/)
 const palette=await p.locator('.pick').evaluateAll(cards=>cards.map(card=>{
  const badge=card.querySelector('.pick-art small')
  const dedicated=card.classList.contains('exclusive')
  return [badge.textContent,getComputedStyle(badge).backgroundColor,getComputedStyle(dedicated?card.querySelector('.pick-art'):card).borderTopColor,dedicated,getComputedStyle(card).backgroundImage]
 }))
 for(const [label,badge,border,dedicated,paint] of palette){
  if(dedicated){assert.match(paint,/255, 115, 177/);assert.match(paint,/101, 237, 255/)}
  assert.equal(badge,border)
  assert.equal(badge,({'전설':'rgb(255, 175, 89)','일반':'rgb(203, 212, 221)','고급':'rgb(119, 255, 168)','희귀':'rgb(114, 186, 255)','영웅':'rgb(215, 160, 255)'})[label])
 }
 await p.screenshot({path:'reports/'+name+'.png'})
 const n=await p.locator('.pick .ability').count()
 assert.equal(n,3)
 assert.equal(await p.locator('.pick .ticks i').count(),3*n)
 if(name==='picks'){
  const deltas=await p.locator('.pick .weapon-change').allInnerTexts()
  assert.equal(deltas.length,n)
  assert.equal(await p.locator('.new-ability').count(),2)
  assert.doesNotMatch(await p.locator('.rewards').innerText(),/스플래시 붓|스타 기타/)
  for(const [k,line] of deltas.entries()){
   const values=line.match(/[0-9.]+/g).map(Number)
   if(k>0){assert.equal(values.length,2);assert(values.every(v=>v>0));continue}
   assert.equal(values.length,4)
   assert(values[0]<values[1]&&values[2]>values[3],line)
  }
 }else assert.equal(await p.locator('.pick .weapon-change').count(),0)
 await p.getByText(name==='picks'?'무기 강화 · 액티브':'스킬 선택',{exact:true}).first().waitFor()
 await p.locator('.pick').first().tap()
}
assert.deepEqual(errors,[])
}finally{await b.close()}
