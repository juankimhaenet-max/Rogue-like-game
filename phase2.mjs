import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:1280,height:720}})
const errors=[];p.on('pageerror',e=>errors.push(e.message))
p.setDefaultTimeout(4500)
await p.goto(pathToFileURL('Afterglow.html').href)
await p.getByRole('button',{name:'게스트로 시작',exact:true}).click()
const click=async name=>p.getByRole('button',{name}).first().click()
async function closeCrew(){
 await click('뒤로가기')
 assert(await p.locator('.gear-hero').isVisible())
 await click('뒤로가기')
}
await p.locator('.town-dock button[data-menu="2"]').click();await p.getByRole('button',{name:'대원',exact:true}).click()
await click('리프');assert(await p.locator('.crew-gate').isDisabled())
await closeCrew()
await p.getByRole('button',{name:'전투 도감',exact:true}).click();await click('적과 보스');await click('패시브');await click('무기')
await p.screenshot({path:'reports/guide.png'})
await click('돌아가기')
await p.evaluate(()=>localStorage.setItem('ag1',JSON.stringify({up:[2,1,3],characters:['라온'],stages:['제7 발전지구'],run:{best:300,cleared:90},gold:760,wins:1,best:1850})))
await p.reload();await p.locator('.training-row[data-stat="5"] button[data-count="1"]').click()
assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.ag1).up),[35,10,63,0,0,1])
await p.locator('.town-dock button[data-menu="2"]').click();await p.getByRole('button',{name:'대원',exact:true}).click();await click('틴트');await click('틴트 선택');await closeCrew()
await p.screenshot({path:'reports/loadout.png'})
await p.locator('.launch').click()
await p.waitForFunction(()=>document.querySelector('#hud [title="스플래시 붓"]'))
await p.waitForTimeout(1200)
await p.keyboard.press('Escape');await click('정산 후 종료');await click('로비')
await p.locator('.town-dock button[data-menu="2"]').click();await p.getByRole('button',{name:'대원',exact:true}).click();await click('리프');await click('리프 선택');await closeCrew();await p.locator('.launch').click()
await p.waitForFunction(()=>document.querySelector('#hud [title="스타 기타"]'))
const result=await p.evaluate(()=>{
 const evolved=new Set(),observed=[]
 for(const slots of [[0,3,4],[1,5,12],[2,13,4]]){
  const g=new Game([],()=>{},slots[0],1)
  g.auto=true;g.god=true
  for(const id of slots)g.levels[id]=3
  g.reward(10);if(g.evolutions.size)throw Error('missing passive')
  g.levels.fill(3,6,12);g.reward(5);if(g.evolutions.size)throw Error('early')
  for(const _ of slots)g.reward(10)
  for(const id of slots){
   if(!g.evolutions.has(id))throw Error('missing evolution '+id)
   evolved.add(id)
  }
  g.seek(29);g.target=500;g.wave();if(g.enemies.length!==500)throw Error('500 target');g.tick(1/60,0,0)
  observed.push([g.enemies.length,g.zones.length,g.shots.filter(s=>s.splash).length,g.signature.casts.some(c=>c.kind==='chord')])
 }
 return {n:evolved.size,observed}
})
console.log(result)
assert.equal(result.n,8)
assert.equal(result.observed[0][1],4)
assert.equal(result.observed[1][1],3)
assert(result.observed[1][2]>=5)
assert(result.observed[2][3])
await p.keyboard.press('Escape');await click('정산 후 종료');await click('로비')
await click('설정');await click('테스트 모드');await p.locator('.launch').click()
for(const label of ['무적','자동 선택','무기 MAX','패시브 MAX',...Array(6).fill('진화 상자'),'04:50'])await click(label)
await p.keyboard.press('F2')
await p.waitForTimeout(400);await p.screenshot({path:'reports/combat.png'})
assert.deepEqual(errors,[])
console.log('PASS')
}finally{await b.close()}
