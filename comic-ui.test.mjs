// Run the story in the real app, on a fresh disposable Chrome profile only.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},locale:'ko-KR'})
 const q=s=>p.locator(s),errors=[]
 p.setDefaultTimeout(9000)
 p.on('pageerror',e=>errors.push(e.message))
 const time=new Date('2027-01-01T12:00:00Z')
 await p.clock.install({time});await p.clock.pauseAt(new Date(+time+500))
 const tap=async sel=>{await q(sel).tap();await p.clock.runFor(90)}
 const beat=async n=>assert.equal(await q('.comic-mode').getAttribute('data-beat'),String(n))
 await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
 await tap('.entry-guest');await tap('.post-details')
 await beat(0)
 assert(await q('.ink-art').evaluate(el=>getComputedStyle(el).animationName.includes('comic-ink')))
 await tap('.ink-main');await beat(1)
 await p.keyboard.press('ArrowLeft');await beat(0)
 await p.keyboard.press('ArrowRight');await beat(1)
 await tap('[data-auto]');await p.clock.runFor(5000);await beat(2)
 await tap('[data-auto]');await p.clock.runFor(5600);await beat(2)
 await tap('[data-mode]');assert.equal(await q('.script-lines article').count(),3)
 await tap('[data-mode]');await beat(2)
 await tap('[data-exit]');await q('dialog.album-dialog').waitFor({state:'detached'})
 await tap('.ticket-tab');await beat(0)
 await tap('[data-index]')
 assert.equal(await q('[data-comic-issue]').count(),2)
 assert.equal(await q('.ink-locked').count(),10)
 assert.doesNotMatch(await q('.ink-library').innerText(),/빈 막차의 손잡이|일곱 초 늦은 첫 곡/)
 await tap('[data-comic-issue="-1"]');await beat(0)
 await tap('[data-resume]');await beat(2)
 await tap('[data-back-line]');await tap('[data-back-line]');await beat(0)
 await tap('[data-auto]');await tap('[data-index]');await p.clock.runFor(5700);await beat(0)
 await p.keyboard.press('Escape');await beat(0)
 assert.equal(await q('[data-index]').getAttribute('aria-expanded'),'false')
 assert.equal(await q('[data-auto]').getAttribute('aria-pressed'),'false')
 await tap('[data-index]');await tap('[data-comic-issue="0"]')
 assert.equal(await q('.ink-track i').count(),7)
 await tap('[data-mode]');assert.equal(await q('[data-ep]:disabled').count(),9)
 assert.equal(await q('.script-lines article').count(),1)
 assert.doesNotMatch(await q('.story-pages').textContent(),/열여덟 시 사십이 분|비트 진드기야|한미정/)
 await tap('[data-exit]')
 const s=await p.evaluate(()=>JSON.parse(localStorage.ag1))
 Object.assign(s,{lesson:'done',core:723,album:{intro:true,read:0,early:0}})
 Object.assign(s.run,{cleared:300,best:300,difficulty:0})
 await p.evaluate(s=>localStorage.ag1=JSON.stringify(s),s)
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.reload();await q('.launch').waitFor();await p.evaluate(()=>document.fonts.ready)
 await tap('.field-guide');await tap('[data-read-page="-1"]')
 const widths=[[320,568],[360,640],[375,667],[390,844],[430,932],[1366,768]]
 let frames=0
 for(const [width,height] of widths){
  await p.setViewportSize({width,height})
  await p.clock.runFor(90)
  await tap('[data-index]')
  assert.equal(await q('[data-comic-issue]').count(),12)
  assert(await q('.ink-library').evaluate(el=>el.scrollWidth<=el.clientWidth))
  await tap('[data-exit]');await beat(0)
  const {bad,art,count}=await p.evaluate(()=>{
   const one=s=>document.querySelector(s)
   const checked=new Set(),art=new Set(),bad=[]
   const log=(label,d,why)=>bad.push([label,d.dataset.beat,why])
   for(let page=0;page<12;page++){
    const total=one('.ink-track').childElementCount
    for(let b=0;b<total;b++){
     const dlg=one('dialog.comic-mode'),label=one('.ink-title h2').textContent
     const strip=one('.ink-strip')
     if(dlg.dataset.beat!==String(b))log(label,dlg,'bad cursor')
     if(getComputedStyle(one('.ink-art')).animationName!=='none')log(label,dlg,'reduced motion')
     if(strip.scrollHeight>strip.clientHeight+1)log(label,dlg,'scroll '+(strip.scrollHeight-strip.clientHeight))
     for(const el of dlg.querySelectorAll('.ink-tools button,.ink-controls button,.ink-balloon,.ink-dialogue,.ink-caption,.ink-title h2')){
      const box=el.getBoundingClientRect()
      const text=document.createRange()
      text.selectNodeContents(el)
      const contents=text.getBoundingClientRect()
      if(box.width<2||box.height<4||box.y<0||box.x<0||box.bottom>innerHeight+1||box.right>innerWidth+1||contents.left<box.left-1||contents.right>box.right+1||contents.bottom>box.bottom+1||contents.top<box.top-1)log(label,dlg,el.className+' overflow')
      if(el.matches('button')&&!el.disabled&&!el.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)))log(label,dlg,'blocked '+el.textContent)
     }
     const scene=getComputedStyle(one('.ink-image'))
     if(scene.backgroundImage==='none')log(label,dlg,'blank art')
     art.add(scene.backgroundImage.slice(-56)+scene.backgroundPosition)
     checked.add(label+' '+b)
     if(page!==11||b!==total-1)one('[data-line]').click()
    }
   }
   return {bad,art:art.size,count:checked.size}
  })
  assert.deepEqual(bad.slice(0,8),[],width+'px '+JSON.stringify(bad.slice(0,6)))
  assert.equal(art,36);assert.equal(count,284)
  frames+=count
  await tap('[data-line]')
  await q('.album-dialog').waitFor({state:'detached'})
  if(width!==widths.at(-1)[0])await tap('[data-read-page="-1"]')
 }
 const result=await p.evaluate(()=>JSON.parse(localStorage.ag1))
 assert.equal(result.core,723);assert.equal(result.run.best,300)
 assert.equal(result.album.read,10)
 // The fourth panel belongs to a replay only. Its last exchange comes after
 // the concert. Check every one of these extra lines on the smallest phone.
 await p.setViewportSize({width:320,height:568})
 let bonus=0
 for(let d=1;d<5;d++){
  const last=300*(d+1)
  await p.evaluate(({s,d,last})=>{
   Object.assign(s.run,{cleared:300,difficulty:d,best:last})
   localStorage.ag1=JSON.stringify(s)
  },{s:result,d,last})
  await p.reload();await q('.launch').waitFor();await p.evaluate(()=>document.fonts.ready)
  await tap('.field-guide');await tap('[data-read-page="-1"]')
  for(const index of [2,5,8,10]){
   await tap('[data-index]');await tap('[data-comic-issue="'+index+'"]')
   bonus+=await p.evaluate(()=>{
    const count=document.querySelectorAll('.ink-track i').length
    let verified=0
    for(let j=0;j<count;j++){
     if(document.querySelector('.ink-postcard')){
      const strip=document.querySelector('.ink-strip')
      if(strip.scrollHeight>strip.clientHeight+1||strip.scrollWidth>strip.clientWidth+1)throw Error('postcard overflow')
      const heading=document.querySelector('.ink-postcard strong')
      if(!heading.innerText.includes('공연이 끝난 뒤'))throw Error('missing bonus heading')
      verified++
     }
     if(j<count-1)document.querySelector('[data-line]').click()
    }
    return verified
   })
  }
  await tap('[data-exit]');await q('.album-dialog').waitFor({state:'detached'})
 }
 assert.equal(bonus,48)
 assert.deepEqual(errors,[])
 console.log('Motion comic ·',frames,'beat layouts +',bonus,'bonus lines / 5 difficulties, 6 screens, touch, keyboard, autoplay, bookmarks, transcript and reduced motion')
}finally{await browser.close()}
