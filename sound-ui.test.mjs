// Exercise the real audio graph without a microphone, live save or external account.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
const read=name=>JSON.parse(readFileSync('src/data/'+name+'.json','utf8'))
const tracks=read('score'),banks=read('soundCues'),url=process.env.URL||pathToFileURL('Afterglow.html').href
const browser=await chromium.launch({channel:'chrome'})
const errors=[],web=/^https?:/.test(url)
const page=async()=>{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',locale:'ko-KR'})
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(8500)
 return p
}
function meter({tracks,banks}){
 const original=AudioBufferSourceNode.prototype.start,dest=AudioNode.prototype.connect
 const stats=window.meter={songs:[],voices:[],live:0,max:0,buses:0}
 AudioNode.prototype.connect=function(...args){
  if(args[0]===this.context.destination&&this instanceof DynamicsCompressorNode){
   const meter=this.context.createAnalyser()
   window.front=this.context
   stats.buses++
   const data=new Float32Array(meter.fftSize)
   window.signal=()=>{
    meter.getFloatTimeDomainData(data)
    return Math.max(...data.map(Math.abs))
   }
   dest.call(this,meter)
   dest.call(meter,args[0])
   return meter
  }
  return dest.apply(this,args)
 }
 AudioBufferSourceNode.prototype.start=function(...args){
  const loop=this.loop
  if(loop){
   const name=Object.keys(tracks).find(k=>Math.abs(tracks[k].length-(this.loopEnd-this.loopStart))<.002)
   const item={name,offset:args[1]-this.loopStart,t:this.context.currentTime,duration:this.buffer.duration}
   stats.songs.push(item)
   stats.max=Math.max(stats.max,++stats.live)
   this.addEventListener('ended',()=>{stats.live--;item.ended=this.context.currentTime})
  }else{
   const name=Object.keys(banks.cues).find(k=>{
    const [sheet,from,duration]=banks.cues[k]
    return Math.abs(from-args[1])<.001&&Math.abs(duration-args[2])<.001
   })
   stats.voices.push({name,at:this.context.currentTime})
  }
  return original.apply(this,args)
 }
}
try{
 const p=await page(),q=s=>p.locator(s),requests=[]
 const tap=s=>q(s).tap(),press=name=>p.getByRole('button',{name,exact:true}).tap()
 const song=id=>p.waitForFunction(id=>window.meter.songs.at(-1)?.name===id&&!window.meter.songs.at(-1).ended,id)
 const audible=()=>p.waitForFunction(()=>window.signal?.()>.001)
 const still=()=>p.waitForFunction(()=>!window.meter.live&&window.signal?.()<.00001)
 await p.addInitScript(meter,{tracks,banks})
 p.on('request',r=>{if(r.url().includes('/audio/'))requests.push(r.url().split('/').at(-1))})
 await p.goto(url)
 await q('.entry-guest').waitFor()
 assert.deepEqual(requests,[])
 assert.equal(await p.evaluate(()=>meter.buses),0)
 await tap('.title-listen');await song('encore');await audible()
 await tap('.title-listen');await still()
 await tap('.entry-guest');await song('marquee');await audible()
 assert(requests.every(n=>n===banks.files.touch||[tracks.encore.file,tracks.marquee.file].includes(n)))
 await tap('.post-details');await song('whisper');await audible()
 await p.waitForFunction(()=>meter.voices.some(v=>v.name==='switch'))
 await tap('[data-line]');await tap('[data-line]')
 await tap('[data-exit]');await song('marquee')
 await press('설정');await tap('.mix-open')
 for(const [width,height] of [[320,568],[390,844],[430,932],[390,844]]){
  await p.setViewportSize({width,height})
  await p.evaluate(()=>document.fonts.ready)
  const layout=await q('.mix-player').evaluate(e=>{
   const clickables=[...e.querySelectorAll('button,input')]
   const boxes=clickables.map(b=>b.getBoundingClientRect())
   return {
    wide:e.scrollWidth>e.clientWidth+1||e.querySelector('.mix-scroll').scrollWidth>e.querySelector('.mix-scroll').clientWidth+1,
    overlap:boxes.some((a,j)=>boxes.slice(j+1).some(b=>Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>1)),
    tracks:e.querySelectorAll('[data-track]').length,
    text:[...e.querySelectorAll('[data-track] span')].some(s=>s.scrollWidth>s.clientWidth+1)
   }
  })
  assert.deepEqual(layout,{wide:false,overlap:false,tracks:6,text:false},width+'px')
 }
 const track=k=>tap('[data-track="'+k+'"]')
 for(const t of ['relay','chase','zero','encore','whisper']){
  await track(t);await song(t);await audible()
 }
 await track('whisper');await still()
 await track('whisper');await song('whisper')
 await tap('[data-pin]')
 await q('[data-channel=music]').fill('26')
 await q('[data-channel=fx]').fill('43')
 let prefs=await p.evaluate(()=>JSON.parse(localStorage['nr-audio']))
 assert.equal(prefs.home,'whisper');assert.equal(prefs.musicLevel,26);assert.equal(prefs.fxLevel,43)
 await tap('.mix-player [data-close]');await song('whisper')
 await tap('[data-sound=all]');await still()
 const count=await p.evaluate(()=>meter.voices.length)
 await tap('.mix-open');await tap('.mix-player [data-close]')
 assert.equal(await p.evaluate(()=>meter.voices.length),count)
 await tap('[data-sound=all]');await song('whisper')
 await tap('.lobby-back')
 await p.evaluate(()=>{window.dispatchEvent(new PageTransitionEvent('pagehide'))})
 await p.waitForFunction(()=>front.state==='suspended')
 await p.evaluate(()=>{window.dispatchEvent(new PageTransitionEvent('pageshow'))})
 await p.waitForFunction(()=>front.state==='running')
 await p.evaluate(()=>{
  const tick=Game.prototype.tick
  Game.prototype.tick=function(...args){window.run=this;return tick.apply(this,args)}
 })
 await tap('.launch');await song('chase');await audible()
 await press('일시 정지');await still()
 await tap('.mix-mute');await tap('.mix-mute')
 await press('계속하기');await song('chase')
 await p.waitForFunction(()=>window.run?.t>.25)
 await p.evaluate(()=>{run.seek(29.99);run.kills=3000;run.inv=99})
 await song('zero');await audible()
 await p.waitForFunction(()=>!!run.duel)
 await press('일시 정지');await still()
 await press('정산 후 종료')
 await q('.debrief').waitFor()
 const log=await p.evaluate(()=>meter)
 assert.equal(log.buses,1)
 assert(log.songs.every(t=>t.name&&t.duration>t.offset))
 assert.equal(new Set(log.songs.map(e=>e.name)).size,6)
 assert(log.songs.filter(x=>x.name==='chase').at(-1).offset>0)
 assert(log.songs.filter(x=>x.name==='marquee').at(-1).offset>0)
 assert(log.voices.length>5)
 assert(web?new Set(requests).size===9:!requests.length)
 await p.reload()
 await q('.launch').waitFor()
 await press('설정')
 await song('whisper')
 await tap('.mix-open')
 assert.equal(await q('[data-channel=music]').inputValue(),'26')
 assert.equal(await q('[data-channel=fx]').inputValue(),'43')
 // The same device has already heard the theme. The concert starts at the
 // beginning, with the preceding silent beat preserved for fast readers.
 await p.evaluate(()=>{
  const s=JSON.parse(localStorage.ag1)
  s.album={intro:true,read:10,early:0}
  Object.assign(s.run,{cleared:300,best:300,difficulty:0})
  localStorage.ag1=JSON.stringify(s)
 })
 await p.reload();await q('.launch').waitFor()
 await press('설정');await tap('.mix-open');await track('encore');await song('encore');await audible()
 await tap('.mix-player [data-close]');await tap('.lobby-back')
 await tap('.field-guide');await tap('[data-read-page="10"]')
 await song('whisper')
 await p.evaluate(()=>{
  const button=document.querySelector('[data-line]')
  for(let i=0;i<30&&!document.querySelector('.ink-dialogue .speaking').innerText.includes('제목은요');i++)button.click()
 })
 await p.waitForFunction(()=>meter.live===0)
 await tap('[data-line]');await tap('[data-line]');await song('encore');await audible()
 assert((await p.evaluate(()=>meter.songs.at(-1).offset))<.00001)
 await tap('[data-exit]');await song('whisper')
 await p.close()
 const no=await page()
 await no.addInitScript(()=>{window.AudioContext=window.webkitAudioContext=undefined})
 await no.goto(url);await no.locator('.entry-guest').tap()
 await no.getByRole('button',{name:'설정',exact:true}).tap()
 await no.locator('.mix-open').tap()
 assert.equal(await no.locator('.mix-screen small').textContent(),'재생할 수 없음')
 await no.locator('.mix-player [data-close]').tap();await no.locator('.lobby-back').tap()
 await no.locator('.launch').tap();await no.locator('.hud-zone').waitFor()
 await no.close()
 if(web){
  // An obsolete late fetch must not restart battle music over a result.
  const lag=await page()
  await lag.addInitScript(meter,{tracks,banks})
  let defer
  const hold=new Promise(resolve=>{defer=resolve})
  await lag.route('**/audio/chase-*.mp3',async r=>{await hold;await r.continue().catch(()=>{})})
  await lag.route('**/audio/*-*.wav',r=>r.abort())
  await lag.goto(url);await lag.locator('.entry-guest').tap()
  await lag.waitForFunction(()=>window.signal?.()>.001)
  await Promise.all([lag.waitForRequest('**/audio/chase-*.mp3'),lag.locator('.launch').tap()])
  await lag.getByRole('button',{name:'일시 정지',exact:true}).tap()
  await lag.getByRole('button',{name:'정산 후 종료',exact:true}).tap()
  const complete=lag.waitForResponse('**/audio/chase-*.mp3')
  defer();await complete
  await lag.waitForFunction(()=>!window.meter.live)
  assert(!(await lag.evaluate(()=>meter.songs.some(x=>x.name==='chase'))))
  await lag.close()
 }
 assert.deepEqual(errors,[])
 console.log('Sound · six decoded tracks, audible signal, user gesture, soundtrack, resume, settings, mobile layout, battle, boss, pause, restore, no audio fallback',web?'web + delayed network':'offline')
}finally{await browser.close()}
