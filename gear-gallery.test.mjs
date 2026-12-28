import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const data=n=>JSON.parse(readFileSync('src/data/'+n+'.json'))
const gear=data('gear'),sets=data('sets'),slots=data('slots')
assert.equal(new Set(gear.map(g=>g.name)).size,58)
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:390,height:844}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
await p.evaluate(()=>localStorage.ag1=JSON.stringify({next:59,bag:Array.from({length:58},(_,id)=>({uid:id+1,id,rank:0,lv:0,lock:false,fresh:false})),load:[1,8,15,22,29,36,43,48]}))
await p.reload()
await p.getByRole('button',{name:'장비',exact:true}).click()
const icons=await p.locator('.gear-grid button').evaluateAll(a=>a.map(b=>[b.getAttribute('aria-label').split(' ')[0],b.querySelector('svg').outerHTML]))
const byName=new Map(icons)
assert.equal(new Set(byName.values()).size,58)
for(const g of gear)assert(!byName.get(g.name).includes('undefined'))
await p.setViewportSize({width:780,height:1320})
await p.setContent('<style>body{background:#ffedcf;color:#442530;margin:20px;font:bold 17px sans-serif;text-align:center}main{display:grid;grid-template-columns:repeat(6,1fr);gap:7px}div{background:#fffaf0;border:2px solid;border-radius:15px;padding:5px 0}svg{width:76px;height:76px;display:block;margin:auto}strong{grid-column:1/-1;padding:6px;background:#513236;color:#fff3c3;border-radius:8px}</style><h2>네온러시　·　우리 동네 장비 도감</h2><main>'+sets.map(s=>'<b>'+s.name+'</b>').join('')+gear.map(g=>(g.id===48?'<strong>특수 제작 장비</strong>':'')+'<div title="'+slots[g.slot]+'">'+byName.get(g.name)+g.name+'</div>').join('')+'</main>')
await p.screenshot({path:'reports/gear-58.png',fullPage:true})
assert.deepEqual(errors,[])
}finally{await b.close()}
