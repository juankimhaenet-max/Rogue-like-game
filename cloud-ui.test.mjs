import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const [attack]=JSON.parse(readFileSync(new URL('./src/data/autoTraining.json',import.meta.url)))

const browser=await chromium.launch({channel:'chrome'})
const origin=process.env.TEST_ORIGIN||'http://localhost:5173'
const config={apiKey:'fixture',authDomain:'example.invalid',projectId:'fixture',appId:'fixture'}
try{
 const page=await browser.newPage()
 let remote=null
 const writes=[]
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.route('**/firebase-config.json',route=>route.fulfill({json:config}))
 await page.route('**/cloud-fixture',async route=>{
 if(route.request().method()==='POST'){
  remote=route.request().postDataJSON()
  writes.push(remote)
 }
 await route.fulfill({json:remote})
 })
 const modules={
 'firebase-app.js':'export const initializeApp=config=>config',
 'firebase-auth.js':`
 export function getAuth(){return {currentUser:sessionStorage.getItem('fixture-user')?{uid:'fixture',email:'fixture@example.invalid'}:null,async authStateReady(){}}}
 export class GoogleAuthProvider{setCustomParameters(){}}
 export async function signInWithPopup(auth){
 const failure=sessionStorage.getItem('fixture-error')
 if(failure)throw Object.assign(new Error('fixture'),{code:failure})
 if(sessionStorage.getItem('fixture-slow'))await new Promise(resolve=>window.finishLogin=resolve)
 sessionStorage.setItem('fixture-user','yes')
 auth.currentUser={uid:'fixture',email:'fixture@example.invalid'}
 return {user:auth.currentUser}
 }
 export async function signOut(auth){sessionStorage.removeItem('fixture-user');auth.currentUser=null}
 `,
 'firebase-firestore.js':`
 export const getFirestore=()=>({})
 export const doc=(db,collection,uid)=>uid
 export async function getDocFromServer(){const data=await fetch('/cloud-fixture').then(r=>r.json());return {exists:()=>data!==null,data:()=>data}}
 export async function runTransaction(db,callback){
 let data
 const result=await callback({get:getDocFromServer,set:(ref,value)=>{data=value}})
 await fetch('/cloud-fixture',{method:'POST',body:JSON.stringify(data)})
 return result
 }
 `,
 }
 await page.route('https://www.gstatic.com/firebasejs/**',route=>route.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:modules[new URL(route.request().url()).pathname.split('/').pop()]}))
 const click=(name)=>page.getByRole('button',{name,exact:true}).click({timeout:5000})
 page.setDefaultTimeout(6500)
 await page.goto(origin)
 const lobby=()=>page.locator('.launch').waitFor()
 const login=()=>click('Google로 로그인')
 const status=page.locator('.entry-info')
 await status.waitFor()
 assert.equal(await page.evaluate(()=>localStorage.getItem('ag1')),null)
 for(const [code,expected] of [['auth/popup-blocked',/팝업/],['auth/popup-closed-by-user',/취소/],['auth/network-request-failed',/인터넷/]]){
  await page.evaluate(code=>sessionStorage.setItem('fixture-error',code),code)
  await login()
  await page.locator('.entry-error').filter({hasText:expected}).waitFor()
  assert.equal(remote,null)
 }
 await page.evaluate(()=>{sessionStorage.removeItem('fixture-error');sessionStorage.setItem('fixture-slow','1')})
 await login()
 await page.waitForFunction(()=>window.finishLogin)
 await click('돌아가기')
 await page.evaluate(()=>{sessionStorage.removeItem('fixture-slow');window.finishLogin()})
 await status.waitFor()
 assert.equal(remote,null)
 assert.equal(await page.evaluate(()=>localStorage.getItem('neonrush:resume')),null)
 await page.evaluate(()=>sessionStorage.clear())
 await page.reload()
 await login()
 await lobby()
 // The lobby records the first comic invitation as soon as it mounts. Capture the
 // creation write itself, even when that follow-up save beats the UI check.
 assert.equal(writes[0].revision,1)
 assert.equal(writes.length,remote.revision)
 assert(writes.every((entry,k)=>entry.revision===k+1))
 await page.waitForFunction(async()=>{
  const account=await fetch('/cloud-fixture').then(r=>r.json())
  return JSON.parse(account.payload).album?.intro===true
 })
 assert.equal(await page.evaluate(()=>localStorage.getItem('neonrush:resume')),'fixture')
 assert.equal(await page.evaluate(()=>localStorage.getItem('ag1')),null)
 // Wait for the mocked account write at each step. A successful local click
 // alone does not prove that the saved balance survived the next sign-in.
 const press=selector=>page.locator(selector).click()
 const synced=(tickets,red)=>page.waitForFunction(async ([tickets,red])=>{
  const snapshot=await fetch('/cloud-fixture').then(r=>r.json())
  const s=JSON.parse(snapshot.payload)
  return s.relicTickets===tickets&&s.core===red
 },[tickets,red])
 // Buy on one signed-in device and verify the actual saved order from a
 // second device. The public beta must not switch this profile to local-only.
 await press('.wallet-red')
 await page.locator('[data-quantity]').fill('3')
 await press('[data-confirm]');await synced(0,6000)
 await press('[data-cancel]')
 assert.equal(JSON.parse(remote.payload).growth.lab,false)
 await click('설정');await click('계정 · 진행도');await click('로그아웃')
 await status.waitFor()
 // A second device receives the wallet after the first device has closed its journal.
 await page.evaluate(()=>localStorage.clear())
 await login();await lobby()
 await synced(0,6000)
 await press('.town-dock [aria-label="상점"]');await press('nav [data-tab=tickets]')
 await press('[data-offer=ticket-red-10]');await press('[data-confirm]');await synced(10,4000)
 await press('[data-cancel]')
 await press('[data-offer=ticket-cash-10]');await press('[data-adjust="1"]')
 await press('[data-confirm]');await synced(30,4000)
 const paid=JSON.parse(remote.payload)
 assert.deepEqual(paid.beta.history.map(r=>r.id),['ticket-cash-10','ticket-red-10','cash-red'])
 assert.equal(paid.beta.history[0].quantity,2)
 assert.equal(paid.beta.history[1].paidRed,2000)
 assert.equal(paid.beta.history[2].red,6000)
 assert.equal(paid.growth.lab,false)
 assert.equal(paid.relicLog.length,0)
 await page.reload();await lobby()
 await press('.town-dock [aria-label="상점"]');await press('nav [data-tab=history]')
 assert.equal(await page.locator('.shop-slip').count(),3)
 await press('nav [data-tab=tickets]')
 assert.equal(await page.locator('.ticket-account b').innerText(),'30장')
 assert.equal(await page.evaluate(()=>localStorage.getItem('ag1')),null)
 await page.reload()
 await lobby()
 await click('설정');await click('계정 · 진행도');await click('로그아웃')
 await status.waitFor()
 await page.evaluate(()=>{localStorage.clear();localStorage.setItem('neonrush:resume','old-session')})
 await page.reload()
 await page.locator('.entry-error').filter({hasText:/다시 로그인/}).waitFor()
 assert.equal(await page.evaluate(()=>localStorage.getItem('ag1')),null)
 // Settings and pagehide can both legitimately autosave. Seed a newer remote snapshot.
 const latest={revision:remote.revision+1,payload:JSON.stringify({...JSON.parse(remote.payload),gold:711})}
 remote=latest
 await login()
 await lobby()
 assert.deepEqual(remote,latest)
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('neonrush:fixture')).gold),711)
 await click('설정');await click('계정 · 진행도');await click('로그아웃')
 await status.waitFor()
 console.log('First Google login, new save, resume, logout, expired session, cancel and popup errors passed against mock services')
 remote=null
 await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()})
 await page.evaluate(()=>localStorage.setItem('ag1',JSON.stringify({gold:750,wins:1,best:420,up:[0,0,0],characters:['라온','노크'],run:{outage:{difficulty:0,boss:5,cycle:0,count:3,sortie:'cloud-ui'}}})))
 await page.reload()
 await click('설정');await click('Google 계정 연결')
 await click('Google로 로그인')
 await click('게스트 진행도 가져오기')
 
 await page.locator('.training-row[data-stat="0"] [data-count="1"]').click()
 await page.waitForFunction(async()=>JSON.parse((await fetch('/cloud-fixture').then(r=>r.json())).payload).up[0]===1)
 await page.reload()
 await page.locator('.power-key').filter({hasText:/1-5.*18%/}).waitFor({timeout:6000})
 await click('설정');await click('계정 · 진행도')
 await click('로그아웃')
 await page.getByRole('button',{name:'골드 750 보유 · 골드 구매',exact:true}).waitFor()
 assert.deepEqual(errors,[])
 assert.equal(JSON.parse(remote.payload).gold,750-attack.price)
 assert.equal(JSON.parse(remote.payload).run.outage.count,3)
 console.log('Google account UI: guest import, progression sync, resume and logout passed against mock services')
}finally{await browser.close()}
