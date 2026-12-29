import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome'})
const origin=process.env.TEST_ORIGIN||'http://localhost:5173'
const config={apiKey:'fixture',authDomain:'example.invalid',projectId:'fixture',appId:'fixture'}
try{
 const page=await browser.newPage()
 let remote=null
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.route('**/firebase-config.json',route=>route.fulfill({json:config}))
 await page.route('**/cloud-fixture',async route=>{
 if(route.request().method()==='POST')remote=route.request().postDataJSON()
 await route.fulfill({json:remote})
 })
 const modules={
 'firebase-app.js':'export const initializeApp=config=>config',
 'firebase-auth.js':`
 export function getAuth(){return {currentUser:sessionStorage.getItem('fixture-user')?{uid:'fixture',email:'fixture@example.invalid'}:null,async authStateReady(){}}}
 export class GoogleAuthProvider{setCustomParameters(){}}
 export async function signInWithPopup(auth){sessionStorage.setItem('fixture-user','yes');auth.currentUser={uid:'fixture',email:'fixture@example.invalid'};return {user:auth.currentUser}}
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
 await page.goto(origin)
 await page.evaluate(()=>localStorage.setItem('ag1',JSON.stringify({gold:750,wins:1,best:420,up:[0,0,0],characters:['라온','노크'],run:{outage:{difficulty:0,boss:5,cycle:0,count:3,sortie:'cloud-ui'}}})))
 await page.reload()
 await click('설정');await click('Google 계정 연결')
 await click('Google로 로그인')
 await click('게스트 진행도 가져오기')
 
 await page.getByRole('button',{name:/공격력/}).click()
 await page.waitForFunction(async()=>JSON.parse((await fetch('/cloud-fixture').then(r=>r.json())).payload).up[0]===1)
 await page.reload()
 await page.locator('.power-key').filter({hasText:/1-5.*18%/}).waitFor({timeout:6000})
 await click('설정');await click('계정 · 진행도')
 await click('로그아웃')
 await page.getByText(/750 G/).waitFor()
 assert.deepEqual(errors,[])
 assert.equal(JSON.parse(remote.payload).gold,700)
 assert.equal(JSON.parse(remote.payload).run.outage.count,3)
 console.log('Google account UI: guest import, progression sync, resume and logout passed against mock services')
}finally{await browser.close()}
