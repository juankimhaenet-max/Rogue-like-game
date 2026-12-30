import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:1280,height:720}})
const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept())
p.setDefaultTimeout(3000)
// Keep idle income out of the equipment save round-trip. The pagehide
// handler flushes pending lobby rewards that may not be in localStorage yet.
const time=new Date('2026-12-29T06:00:00Z')
await p.clock.install({time})
await p.clock.pauseAt(new Date(+time+1000))
await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
const click=async (name,exact=true)=>p.getByRole('button',{name,exact}).first().click()
const state=()=>p.evaluate(()=>JSON.parse(localStorage.ag1))
await p.evaluate(()=>localStorage.setItem('ag1',JSON.stringify({up:[1,2,3],characters:['라온'],stages:['제7 발전지구'],bag:[0,1,2].map(id=>({id,uid:id+1,rank:0,lv:0,lock:false})),next:4,alloy:100,core:30,gold:5000,wins:1,best:1850,seconds:1850,runs:1})))
await p.reload()
await click('장비')
await p.locator('.gear-grid button').first().click();await click('장착');await p.locator('.outfit button:not(.empty):not(.gear-hero)').first().click();await click('저장');await click('잠금');await p.locator('.detail button').filter({hasText:/^\+1\s/}).first().click();await click('초기화',false)
await p.screenshot({path:'reports/gear3.png'})
await p.locator('.close-gear').click()
await click('로비');await click('장비');await click('조립');await click('획득 시',false)
await click('창 닫기');await click('대원');await click('Lv.1 →',false)
await click('로비');await click('유물');await p.locator('[data-do=restoreEquip]').click()
await click('로비');await click('스킬');await click('전투 특성');await click('공격 · 치명',false)
await click('로비');await click('전투 도감');await click('스킬 도감');await click('진화');await click('로비')
const s=await state()
assert(s.bag.length>=3&&s.load.some(Boolean)&&s.crew[0].lv===2&&s.active[0]===0&&s.tree[0]===1&&s.autoFuse)
await p.reload();await p.locator('.launch').waitFor()
await p.screenshot({path:'reports/deploy3.png'})
assert.deepEqual({...s,run:{...s.run,last:0,seconds:0,progress:0}},await state().then(p=>({...p,run:{...p.run,last:0,seconds:0,progress:0}})))
await click('설정');await click('테스트 모드',false);await p.clock.resume();await p.locator('.launch').click()
const level=p.getByRole('button',{name:'레벨업',exact:true})
const equipment=p.getByRole('heading',{name:'무기 강화'})
const reroll=p.getByRole('button',{name:/새로고침/})
await level.click()
await equipment.waitFor({timeout:8000})
await p.keyboard.press('1')
await equipment.waitFor({state:'hidden'})
await level.click()
await reroll.click()
await p.screenshot({path:'reports/skills3.png'});await p.keyboard.press('1');await p.keyboard.press('Escape')
await click('정산 후 종료');assert.equal((await p.evaluate(()=>JSON.parse(localStorage.agTest))).known.length,1)
assert.deepEqual({...s,run:{...s.run,last:0,seconds:0,progress:0}},await state().then(p=>({...p,run:{...p.run,last:0,seconds:0,progress:0}})));assert.deepEqual(errors,[])
await p.reload()

await p.locator('.training-row button').first().waitFor()
const latest=await p.evaluate(()=>{
 const profile=JSON.parse(localStorage.ag1)
 profile.gold+=777
 localStorage.ag1=JSON.stringify(profile)
 return profile
})
const conflict=p.waitForEvent('dialog',{predicate:d=>d.message().includes('다른 탭')})
await p.locator('.training-row button').first().click()
await conflict
assert.deepEqual(await state(),latest)
console.log('ui3 and stale-save protection pass')
}finally{await b.close()}
