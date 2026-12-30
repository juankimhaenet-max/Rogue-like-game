import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const data=n=>JSON.parse(readFileSync('src/data/'+n+'.json'))
const gear=data('gear'),sets=data('sets'),slots=data('slots')
assert.equal(new Set(gear.map(g=>g.name)).size,82)
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:390,height:844}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
await p.evaluate(()=>localStorage.ag1=JSON.stringify({next:83,bag:Array.from({length:82},(_,id)=>({uid:id+1,id,rank:0,lv:0,lock:false,fresh:false})),load:[1,8,15,22,29,36,43,48]}))
await p.reload()
await p.getByRole('button',{name:'장비',exact:true}).click()
const icons=await p.locator('.gear-grid button').evaluateAll(a=>a.map(b=>[b.getAttribute('aria-label').split(' ')[0],b.querySelector('svg').outerHTML]))
const byName=new Map(icons)
assert.equal(new Set(byName.values()).size,82)
for(const g of gear)assert(!byName.get(g.name).includes('undefined'))
const art=await p.locator('#item-atlases').evaluate(el=>el.outerHTML)
await p.setViewportSize({width:984,height:1120})
const variants=new Set(gear.filter(g=>gear.find(x=>x.slot===g.slot&&x.set===g.set)!==g).map(g=>g.id))
const tile=g=>'<div title="'+slots[g.slot]+'">'+byName.get(g.name)+'<b>'+g.name+'</b></div>'
const setsGrid=sets.map((d,i)=>'<section style="--tone:'+d.main+'"><header><b>'+d.name+'</b><small>'+d.title+'</small></header>'+
 gear.filter(g=>g.set===i&&!variants.has(g.id)).sort((a,b)=>a.slot-b.slot).map(tile).join('')+'</section>').join('')
const extras=gear.filter(g=>variants.has(g.id)).map(tile).join('')
const css='*{box-sizing:border-box}body{background:#100d2b;color:#f5f6ff;margin:24px;font:bold 14px system-ui;text-align:center}h2{text-align:left;font-size:25px;color:#fff1b2}section{display:grid;grid-template-columns:132px repeat(8,1fr);gap:4px;margin:6px auto}div,header{display:grid;align-content:center;justify-items:center;background:linear-gradient(#302e6e,#222049);border:1px solid #464778;border-radius:11px;padding:5px 0 7px}div svg{width:69px;height:69px;display:block;margin:auto auto 3px}header{color:#fff;font-size:16px;line-height:1.6;border-left:4px solid var(--tone);background:linear-gradient(105deg,color-mix(in srgb,var(--tone) 27%,#211842),#1e193d)}small{color:#f9df82}#extra{grid-template-columns:repeat(10,1fr)}'
await p.setContent('<meta charset="utf-8"><style>'+css+'</style>'+art+'<h2>네온러시　/　장비 도감 · 82종</h2>'+setsGrid+'<h2>추가 모델 · 10종</h2><section id="extra">'+extras+'</section>')
await p.evaluate(()=>Promise.all([...document.querySelectorAll('defs image')].map(e=>{const im=new Image();im.src=e.href.baseVal;return im.decode()})))
await p.screenshot({path:'reports/gear-82.png',fullPage:true})
assert.deepEqual(errors,[])
}finally{await b.close()}
