import type {ComicFrame,ComicIssue,ComicLine} from '../domain/motionComic'
import {lively} from './motion'
import {cue,listen,silenceScene,storySound,type Cue} from './audio'
import samples from '../data/soundCues.json'

const glyphs={
 play:'M7 4v16l13-8z',pause:'M7 5v14M17 5v14',prev:'m15 5-7 7 7 7',next:'m9 5 7 7-7 7',
 down:'m5 9 7 7 7-7',lock:'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 film:'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4m10 0h4M3 15h4m10 0h4',
 close:'M5 5l14 14M19 5 5 19',
 bot:'M3 7h18v12H3zM12 7V3m-2 0h4M8 12v2m8-2v2'
}
const icon=(k:keyof typeof glyphs)=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="${k==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[k]}"/></svg>`
export const readSwitch=(text:boolean)=>`<button data-mode>${text?icon('film')+'만화로 보기':icon('book')+'글로 보기'}</button>`
const heroes=['키온','틴트','리프']
const actor=(who:string)=>{
 const i=heroes.indexOf(who)
 if(i>=0)return `<i class="comic-face sheet-1"></i>`
 if(who==='한미정'||who==='인쇄소 사장님')return '<i class="comic-fan sheet-3"></i>'
 return icon('bot')
}
function bubble({who,line}:ComicLine,now:boolean,side:number){
 const role=heroes.includes(who)?heroes.indexOf(who):who==='한미정'||who==='인쇄소 사장님'?3:4
 return `<span class="ink-talk role-${role} ${now?'speaking':'last-said'} ${side?'right':''}">
 <i class="ink-person" aria-hidden="true">${actor(who)}</i><span class="ink-balloon"><b>${who}</b>${line}</span></span>`
}

export function transcript(issue:ComicIssue){
 let n=0
 return `<div class="script-lines">${issue.frames.map(scene=>`<article><h3>${scene.place}</h3><p>${scene.caption}</p>
 ${scene.talk.map(({who,line})=>`<p data-verse="${n++}"><b>${who}</b>${line}</p>`).join('')}</article>`).join('')}</div>`
}

// The wrong first note comes before the actual theme. Give the missing seven
// seconds at the door room to breathe, even for readers who use autoplay.
function filmSound(el:HTMLDialogElement,score:string,line:ComicLine,cut:boolean,manual:boolean){
 const concert=score==='encore',rest=score==='rest'
 listen(el,concert?'encore':rest?undefined:'whisper')
 const id=line.cue as Cue|undefined
 if(id&&Object.hasOwn(samples.cues,id)){
  const level=id==='crowd' ? .35 : id==='rain' ? .42 : id==='ring' ? .39 : .54
  storySound(id,level,id==='chair'?.84:1)
 }else{
  if(cut||concert)silenceScene()
  if(!rest&&!concert&&manual&&cut)cue('page',.21,.24)
 }
}

function panelArt(i:number,k=0,thumb=false){
 const index=i+1, sheet=1+Math.floor(index/3),row=index%3
 const pos=`${[.62,50,99.38][k]}% ${[.62,50,99.38][row]}%`
 return `<span aria-hidden="true" class="${thumb?'ink-thumb':'ink-image'} sheet-${sheet}" style="background-position:${pos}"></span>`
}
function comicMenu(shelf:(ComicIssue|undefined)[],i:number){
 return shelf.map((page,n)=>{
  const num=n===shelf.length-1?'에필로그':n+'장'
  if(!page)return `<div class="ink-locked"><i>${icon('lock')}</i><b>${num}</b>${n-1}-30 돌파 시 공개</div>`
  const note=page.full?'전편 공개':page.nextGate+' 돌파 시 계속'
  return `<button data-comic-issue="${page.i}" aria-current="${page.i===i?'page':'false'}">
   ${panelArt(page.i,0,true)}<span><small>${page.chapter}　·　${note}</small><b>${page.title}</b></span>
   ${page.i===i?'<em>읽는 중</em>':icon('next')}</button>`
 }).join('')
}

function filmArt(i:number,k:number,scene:ComicFrame){
 if(scene.postcard)return `<span class="ink-art ink-postcard" aria-hidden="true">
 ${panelArt(i,2)}<strong><small>공연이 끝난 뒤</small>${scene.postcard}</strong>
 <span class="ink-location">${scene.place}</span></span><span class="ink-caption">${scene.caption}</span>`
 const pieces=scene.fx==='rain'||scene.fx==='confetti'?23:scene.fx==='bubbles'?12:scene.fx==='signal'?17:scene.fx==='impact'?16:7
 const bits=Array.from({length:pieces},(_,j)=>`<i style="--n:${j};--u:${(j*43+13)%100}%;--v:${(j*61+21)%100}%;--lag:${(j*347)%1700}ms;--turn:${j*22.5}deg"></i>`).join('')
 return `<span class="ink-art" aria-hidden="true">${panelArt(i,k)}
 <span class="ink-FX" data-fx="${scene.fx}">${bits}</span>
 <em class="ink-sfx ${scene.sfx.length>4?'long':''}">${scene.sfx}</em>
 <span class="ink-location">${scene.place}</span></span>
 <span class="ink-caption">${scene.caption}</span>`
}

// One controller per issue. Replacing an issue, switching format, or closing the
// dialog releases the timer and visibility listener; no game clock is touched.
export function mountComic(el:HTMLDialogElement,issue:ComicIssue,at:number,first:boolean,next:string,options:{
 toggle:(cursor:number)=>void,finish:()=>void,exit:()=>void,previous:()=>void,
 library:()=>(ComicIssue|undefined)[],select:(i:number)=>void,
 bookmark:number,remember:(cursor:number)=>void
}){
 const {beats,i,full,chapter,title,region,nextGate}=issue
 let cursor=at,timer:number|undefined,auto=false,shown=-1
 const bookmark=options.bookmark
 const find=(s:string)=>el.querySelector<HTMLButtonElement>(s)!
 el.classList.add('comic-mode')
 el.innerHTML=`<div class="ink-tools">${first?'<strong>'+icon('film')+' 모션툰</strong>':'<button data-index aria-label="모션툰 목차" aria-expanded="false">'+icon('film')+'모션툰 '+icon('down')+'</button>'}${readSwitch(false)}
 <button data-exit>${first?'건너뛰기':icon('close')+'닫기'}</button></div>
 <div class="ink-library" role="navigation" aria-label="이야기 목차" hidden></div>
 <div class="ink-strip"><div class="ink-title"><small>${chapter}<i></i><em>${region}</em></small><h2>${title}</h2></div>
 <div class="ink-track" aria-label="읽은 대사">${beats.map((b,k)=>`<i class="${k&&b.j===0?'start-cut':''}"></i>`).join('')}</div>
 <button class="ink-main" type="button"><span class="ink-shot"></span>
 <span class="ink-dialogue" aria-live="polite" aria-atomic="true"></span></button>
 <div class="ink-status"></div></div>
 <div class="ink-controls"><button data-back-line>${icon('prev')}이전</button><button data-auto aria-pressed="false"></button>
 <button data-line></button></div>`
 const back=find('[data-back-line]'),play=find('[data-auto]'),advance=find('[data-line]'),body=find('.ink-main')
 const shot=find('.ink-shot'),voices=find('.ink-dialogue'),status=find('.ink-status'),track=find('.ink-track')
 const index=find('[data-index]'),library=find('.ink-library'),exit=find('[data-exit]')
 const clear=()=>{window.clearTimeout(timer);timer=undefined}
 const atEnd=()=>cursor===beats.length-1
 function schedule(){
  clear()
  const empty=atEnd()
  track.classList.remove('running')
  if(empty)auto=false
  const label=auto?'자동 멈춤':empty?'처음부터':'자동 재생'
  play.innerHTML=(auto?icon('pause'):icon('play'))+label
  play.setAttribute('aria-pressed',String(auto))
  if(!auto||document.hidden)return
  const {line,j,scene}=beats[cursor]
  const interval=line.hold??1850+line.line.length*69+(j===0?scene.caption.length*52+450:0)
  if(lively()){
   track.style.setProperty('--read-time',interval+'ms')
   void track.offsetWidth
   track.classList.add('running')
  }
  timer=window.setTimeout(()=>{if(el.open&&!document.hidden)draw(cursor+1)},interval)
 }
 function draw(to:number){
  const prior=beats[cursor]
  cursor=Math.min(beats.length-1,Math.max(0,to))
  const {k,scene,j,line,side,music}=beats[cursor]
  if(shown!==cursor){
   const fresh=shown<0
   filmSound(el,music,line,fresh||prior.k!==k,!auto)
   if(!fresh)options.remember(atEnd()?full?0:beats.length:cursor)
   shown=cursor
  }
  el.dataset.panel=String(k)
  el.dataset.beat=String(cursor)
  if(!shot.firstChild||prior.k!==k)shot.innerHTML=filmArt(i,k,scene)
  const prev=j?scene.talk[j-1]:null
  voices.innerHTML=(prev?bubble(prev,false,beats[cursor-1].side):'')+bubble(line,true,side)
  track.querySelectorAll('i').forEach((bar,h)=>bar.classList.toggle('filled',h<=cursor))
  track.setAttribute('aria-label','대사 '+(cursor+1)+' / '+beats.length)
  back.disabled=!cursor&&i<0
  advance.innerHTML=(atEnd()?next:j===scene.talk.length-1?'다음 컷':'다음 대사')+icon('next')
  status.innerHTML=`<b>${cursor+1} / ${beats.length}</b><span>${atEnd()?full?'이야기 끝':nextGate+' 돌파 시 계속':auto?'자동으로 넘기는 중':'화면을 눌러 넘기기'}</span>`
  if(!cursor&&!auto&&bookmark>0&&bookmark<beats.length){
   status.lastElementChild!.innerHTML='<button data-resume>이어 읽기 · '+(bookmark+1)+' / '+beats.length+' ›</button>'
   find('[data-resume]').onclick=()=>{draw(bookmark);advance.focus({preventScroll:true})}
  }
  body.setAttribute('aria-label',scene.place+' · '+scene.caption+' '+line.who+' · '+line.line+' · '+advance.innerText)
  schedule()
 }
 function browse(open:boolean){
  auto=false;schedule()
  if(open&&!library.firstChild){
   library.innerHTML=comicMenu(options.library(),i)
   library.querySelectorAll<HTMLButtonElement>('button').forEach(b=>b.onclick=()=>{
    const choice=Number(b.dataset.comicIssue)
    if(choice===i)browse(false)
    else options.select(choice)
   })
  }
  el.classList.toggle('browsing',open)
  index.setAttribute('aria-expanded',String(open))
  exit.innerHTML=open?'계속 읽기':icon('close')+'닫기'
  library.hidden=!open
  if(open){
   const here=find('.ink-library [aria-current=page]')
   here.focus({preventScroll:true})
   here.scrollIntoView({block:'center'})
  }else draw(cursor)
 }
 if(!first)index.onclick=()=>browse(library.hidden)
 const onward=()=>atEnd()?options.finish():draw(cursor+1)
 const goBack=()=>{auto=false;if(cursor)draw(cursor-1);else if(i>=0)options.previous()}
 const toggle=()=>{if(atEnd()){auto=false;draw(0)}else{auto=!auto;draw(cursor)}}
 const change=()=>{if(document.hidden){clear();auto=false}else if(el.open)draw(cursor)}
 const keys=(e:KeyboardEvent)=>{
  if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
  if(!library.hidden){
   if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();browse(false)}
   return
  }
  if(e.key==='ArrowRight')onward()
  else if(e.key==='ArrowLeft')goBack()
  else return
  e.preventDefault();e.stopPropagation()
 }
 body.onclick=advance.onclick=onward
 back.onclick=goBack;play.onclick=toggle
 find('[data-mode]').onclick=()=>options.toggle(cursor)
 exit.onclick=()=>library.hidden?options.exit():browse(false)
 draw(cursor)
 el.addEventListener('keydown',keys,true)
 document.addEventListener('visibilitychange',change)
 if(el.open)advance.focus({preventScroll:true})
 return ()=>{
  clear();silenceScene();el.classList.remove('comic-mode','browsing')
  el.removeEventListener('keydown',keys,true)
  document.removeEventListener('visibilitychange',change)
 }
}
