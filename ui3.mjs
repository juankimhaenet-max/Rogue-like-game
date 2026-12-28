import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:1280,height:720}})
const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept())
p.setDefaultTimeout(3000)
await p.goto(pathToFileURL('Afterglow.html').href)
const click=async (name,exact=true)=>p.getByRole('button',{name,exact}).first().click()
const state=()=>p.evaluate(()=>JSON.parse(localStorage.ag1))
await p.evaluate(()=>localStorage.setItem('ag1',JSON.stringify({up:[1,2,3],characters:['라온'],stages:['제7 발전지구'],gold:5000,wins:1,best:1850})))
await p.reload()
await click('기지',false);await click('무료 상자 받기');await click('장비')
await click('장착');await click('저장');await click('잠금');await click('+1',false);await click('초기화',false)
await p.screenshot({path:'reports/gear3.png'})
await click('조립');await click('보급 시',false)
await click('대원');await click('Lv.1 →',false)
await click('유물');await click('복원',false);await click('장착')
await click('특성');await click('공격　치명',false)
await click('도감');await click('스킬');await click('진화');await click('복귀',false)
const s=await state()
assert(s.bag.length>=3&&s.load.some(Boolean)&&s.crew[0].lv===2&&s.active[0]===0&&s.tree[0]===1&&s.autoFuse)
await p.reload();await click('출격 준비',false)
await p.screenshot({path:'reports/deploy3.png'})
assert.deepEqual(s,await state())
await click('돌아가기');await click('테스트 모드',false);await click('출격 준비',false);await click('테스트 시작')
await click('레벨업');await p.keyboard.press('1');await click('레벨업');await click('새로고침',false)
await p.screenshot({path:'reports/skills3.png'});await p.keyboard.press('1');await p.keyboard.press('Escape')
await click('정산 후 종료');assert.equal((await p.evaluate(()=>JSON.parse(localStorage.agTest))).known.length,1)
assert.deepEqual(s,await state());assert.deepEqual(errors,[]);console.log('ui3 pass')
}finally{await b.close()}


