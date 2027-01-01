// Run against a local copy, without a web server or network access.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {existsSync,mkdirSync,readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const root=resolve(process.argv[2]??'../output/NeonRush-Growth')
const read=name=>readFileSync(join(root,name),'utf8')
const r=JSON.parse(read('summary.json')),pages=JSON.parse(read('stages.json'))
assert.equal(pages.playable.length,1500)
assert.equal(r.checkedOverlap,r.tail.idle.n+r.tail.mixed.n)
assert.equal(r.main.mixed.n,r.main.idle.n)
const expected={stages:1500+pages.virtual.length,days:r.days,sorties:r.runs,
  controls:1344+360,training:78100,endgame:r.checkedOverlap}
for(const f of ['stages','days','sorties','ledger','migration','controls','training','curves','endgame']){
 const raw=read(f+'.csv')
 assert(!/\b(?:undefined|NaN|Infinity)\b/.test(raw),f)
 const n=raw.trimEnd().split('\n').length-1
 assert(n>0)
 if(expected[f])assert.equal(n,expected[f],f+' rows')
}
const out=join(root,'screens')
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({headless:true,channel:'chrome'})
try{
 for(const [width,height,kind] of [[360,780,'mobile'],[1280,880,'desktop']]){
  const p=await browser.newPage({viewport:{width,height},locale:'ko-KR',offline:true})
  const errors=[]
  p.setDefaultTimeout(3500)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',req=>{if(!req.url().startsWith('file:'))errors.push(req.url())})
  await p.goto(pathToFileURL(join(root,'report.html')).href)
  const el=id=>p.locator('#'+id)
  const valid=async()=>{
   assert.deepEqual(errors,[])
   assert(!/\b(?:undefined|NaN|Infinity)\b/.test(await p.locator('body').innerText()))
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),kind+' overflow')
   assert(await p.locator('#chart path, #chart polyline').count()>=2)
  }
  await valid()
  await p.screenshot({path:join(out,'report-'+kind+'.png')})
  for(const entry of await p.locator('#downloads a').evaluateAll(ls=>ls.map(l=>l.getAttribute('href'))))assert(existsSync(join(root,entry)),entry)
  assert(await p.locator('#downloads a').count()>=9)
  await el('nextDay').click()
  assert.equal(await el('day').inputValue(),'31')
  await el('prevDay').click()
  assert.equal(await el('day').inputValue(),'30')
  await el('a').selectOption('active')
  await el('b').selectOption('pass')
  for(const k of ['rate','train','gear','failed','vault','best']){
   await el('metric').selectOption(k)
   await valid()
  }
  await el('stageNumber').fill('1499')
  await el('stageNumber').press('Enter')
  await el('plus').click()
  assert.equal(await el('stageRange').inputValue(),'1500')
  await el('plus').click()
  assert.equal(await el('stageNumber').inputValue(),'1500')
  await el('minus').click()
  assert.equal(await el('stageRange').inputValue(),'1499')
  await p.locator('#wall [data-jump]').first().click()
  assert.equal(await el('stageNumber').inputValue(),await p.locator('#wall [data-jump]').first().getAttribute('data-jump'))
  await el('walletGroup').selectOption('package')
  for(let i=0;i<await p.locator('#asset option').count();i++){
   await el('asset').selectOption({index:i})
   assert((await el('balance').innerText()).includes('90일'))
  }
  await valid()
  await p.close()
  console.log(kind,'offline interactions, layout and downloads passed')
 }
}finally{await browser.close()}
console.log('CSV totals checked',expected)
