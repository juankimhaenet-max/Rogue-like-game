import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 await Promise.all([4,160].map(async cleared=>{
 const size=cleared===4?'boss':'normal'
 const p=await browser.newPage({viewport:cleared===4?{width:1280,height:800}:{width:390,height:844}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(({cleared,size})=>{
 // Four-star crew supply a periodic shield independently of retired relics.
 localStorage.ag1=JSON.stringify({run:{cleared,best:cleared,xp:cleared>4?70000:10000},cutGuide:true,up:cleared>4?[60,80]:[],crew:[{lv:1,star:4,awake:0}]})
 window.seen=new Set()
 const watch=()=>{
  document.querySelectorAll('.foe[data-size='+size+']').forEach(u=>{
   window.seen.add(u.dataset.motion)
   if(u.querySelector('.foe-shell').getAnimations().length)window.seen.add('hit')
  })
  requestAnimationFrame(watch)
 }
 requestAnimationFrame(watch)
 },{cleared,size})
 await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
 const shot=name=>p.locator('.city-run').screenshot({path:'reports/'+size+'-'+name+'.png'})
 await p.locator('.pilot-unit[data-shield]').waitFor({timeout:8000})
 await p.locator('.foe[data-motion=charge]').first().waitFor({timeout:9000})
 await shot('charge')

 await p.locator('.foe[data-motion=death]').first().waitFor({timeout:24000})
 await shot('death')
 const seen=await p.evaluate(()=>[...window.seen])
 console.log(size,seen)
 for(const motion of ['move','charge','attack','hit','death'])assert(seen.includes(motion),motion)
 assert.deepEqual(errors,[])
 }))
}finally{await browser.close()}
