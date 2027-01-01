import {comicIssue} from '../domain/motionComic'
import {mountComic,readSwitch,transcript} from './motionComic'
import type {Profile} from '../meta'
import {chapters,chapterState,streetSignal,acts,reprise} from '../domain/concert'
import {rules,difficulties,sector,clearedAt,position} from '../domain/campaign'
import {openDetail} from './dock'
import {listen} from './audio'
import {stationArt} from './gridArt'
import {grid} from '../domain/powerGrid'
import {sprite} from './monsters'
import {perCut,storedCuts,targetFor,targetName} from '../domain/outage'
import {chapterTask} from '../domain/progression'

export const stub=`<svg class="pass-stub" aria-hidden="true" viewBox="0 0 74 45" stroke="#351a30" stroke-width="2.4" stroke-linejoin="round">
<path fill="#ff8d39" d="M3 6H71V18Q62 24 71 29V40H3V30Q12 24 3 18Z"/>
<path fill="#ffe282" d="M3 3H71V15Q62 21 71 26V37H3V27Q12 21 3 15Z"/>
<path stroke-dasharray="3 3" d="M52 4v31"/><path fill="#fb7041" stroke-width="1.3" d="m61 15 1 4 5 1-4 2v5l-3-3-4 1 2-4-2-3h4Z"/>
<text x="14" y="27" font-size="20" font-weight="1000" font-family="Arial,sans-serif" stroke="none" fill="#381937">001</text></svg>`

const coord=[.4,50,99.6]
const sceneStyle=(i:number)=>'--place:'+i+';--pos:'+(i?coord[(i-1)%3]+'% '+coord[Math.floor((i-1)/3)]+'%':'50% 65%')+';--chapter:'+chapters[i].color
export const concertScene=(i:number,lit=false)=>`<div aria-hidden="true" class="concert-place place-${i}${lit?' lights-on':''}" style="${sceneStyle(i)}"></div>`
const n2=(n:number)=>String(n).padStart(2,'0')
const prologue=`<div class="opening-print"><div class="debut-art"></div><b>NEON RUSH　/　PROLOGUE</b><h2>셋이 잘린 날,<br>공연은 <em>매진</em>됐다.</h2>
 <div class="push-slip"><small>인사 자동화 센터　18:00</small><strong>세 분의 업무가 자동화됐습니다.</strong><span>키온 · 틴트 · 리프 님의 출입증이 만료됩니다.</span></div>
 <div class="push-slip sold"><small>7번지 예매처　18:01</small><strong>축하합니다! 첫 공연이 매진됐어요.</strong><span>출연 명단　AI 키온 · AI 틴트 · AI 리프</span></div>
 <div class="first-line">${stub}<p><small>키온</small><br>“잠깐. 결제된 건 딱 한 장인데?”</p></div></div>`
const ending=`<div class="opening-print end-print"><div class="debut-art"></div><b>제7 발전지구　/　공연 시작</b><h2>“아직. 의자 펴고 계시잖아.”</h2>
 <p>의자가 철컥, 펴졌다. 리프는 7초 늦게 첫 음을 냈고, 보기 좋게 틀렸다. 덕분에 우리 첫 곡은 두 번 시작했다. 두 번 다, 첫 박이 달랐다.</p>
 <div class="playbill"><strong>7번지 첫 라이브　　№ 001</strong>
 <span>코드와 건반 <b>키온</b></span><span>포스터와 무대 <b>틴트</b></span><span>작곡과 기타 <b>리프</b></span><span>인쇄와 첫 번째 관객 <b>한미정</b></span>
 <small>다음 공연은 관객이 정합니다.　★</small></div></div>`

function chapterBody(s:Profile,d:number,i:number){
 const ch=chapters[i],{progress,cuts,done,early,note}=chapterState(s,d,i)
 const [region,boss]=rules.chapters[i],lines=ch.clue
 const question=progress>=15?ch.beats[1]:progress>=5?ch.beats[0]:ch.hint
 return `<div class="concert-frame" style="${sceneStyle(i)}">${concertScene(i,done)}
 <b>${n2(i+1)}　${region}</b><span>${done?ch.loot+' 복원':progress+' / 30구역'}</span></div>
 <div class="chap-copy"><small>${ch.act}막　·　${acts[ch.act]}</small>
 <h2>${ch.title}</h2><p>${ch.hook}</p>
 ${done?`<div class="souvenir">${stub}<div><small>${lines[0]}</small><strong>${lines[1]}</strong><span>${lines[2]}</span></div></div>
 <p>${ch.piece}</p><blockquote><b>${ch.by}</b>　“${ch.quote}”</blockquote>
 ${ch.join&&d===0?`<div class="cast-note"><small>${early?'함께한 동료':'새 동료'}　/　${i===4?'틴트':'리프'}</small><p>${ch.join[+early]}</p></div>`:''}
 <strong>돌아온 ${ch.loot}</strong><p>${ch.reset}</p>`:`<div class="cast-note"><small>${progress>=15?'발견한 단서':progress>=5?'수상한 조짐':'첫 단서'}</small><p>${question}</p></div>`}
 <div class="chap-foe">${sprite(i,true,ch.color)}<div><small>${boss}</small><p>“${ch.foe}”</p></div></div>
 <div class="switch-note">${stationArt(i)}<div><small>${grid.stations[i].name}　·　${cuts?'최고 '+cuts+'개':'직접 전투'}</small>
 <p>${cuts?ch.switch:ch.fix}</p></div></div>
 ${done&&!cuts?`<p class="op-copy">${ch.beats[2]}<br>이 지역 전투에서 전원을 끄면 현장 기록이 열려요.</p>`:''}
 ${note?`<div class="cast-note"><small>${reprise[d].title}</small><p>${note}</p></div>`:''}
 <p class="next-id">${done?ch.next:'다음 기록　'+(i+1)+'-'+(progress<5?'5':progress<15?'15':'30')+' 돌파'}</p></div>`
}
type Save=()=>unknown
// Reading position is private to this device and account. Never synchronise a
// page turn into the progression/save document or write during benchmark runs.
const readerKeys=new WeakMap<Profile,string>()
export function bindReader(s:Profile,key?:string){
 if(key)readerKeys.set(s,'nr-comic-position-2:'+key)
 else readerKeys.delete(s)
}
function reader(s:Profile,d:number,i:number){
 const key=readerKeys.get(s),id=(i<0?0:d)+'/'+i
 const read=()=>{
  try{
   const record=key&&JSON.parse(localStorage.getItem(key)||'{}')
   if(record&&typeof record==='object'&&!Array.isArray(record))return record
  }catch{}
  return {}
 }
 const pos=read()[id]
 return {bookmark:Number.isInteger(pos)?pos:0,remember:(n:number)=>{
  if(!key)return
  const state=read()
  if(n>0)state[id]=n
  else delete state[id]
  try{localStorage.setItem(key,JSON.stringify(state))}catch{}
 }}
}
export function openConcert(s:Profile,save:Save,entry:number,initial=s.run.difficulty,first=false){
 const el=document.createElement('dialog')
 el.className='album-dialog'
 el.setAttribute('aria-label','첫 공연의 비밀')
 const opener=document.activeElement
 const quit=()=>el.close()
 let d=initial,text=false,release:(()=>void)|undefined
 const draw=(i:number,cursor=0)=>{
  const issue=comicIssue(s,d,i)
  if(!issue)return
  release?.();release=undefined
  const last=chapters.length-1,show=i>=0&&i<=last
  if(show&&!chapterState(s,d,i).started||i>last&&clearedAt(s.run,d)<rules.length*chapters.length)return
  const done=show&&chapterState(s,d,i).done
  if(done&&s.album.read<d*chapters.length+i+1){
   s.album.read=d*chapters.length+i+1
   save()
  }
  const next=first?'7번지로 출발':!show&&i<0?'1장 보기':i===last&&done?'첫 공연 보기':done?(i+2)+'장 · '+rules.chapters[i+1][0]:'확인'
  el.dataset.view=i<0?'start':show?'album':'end'
  const onward=()=>first||i>last||(show&&!done)?quit():draw(i+1)
  if(!text){
   release=mountComic(el,issue,cursor,first,next,{
    toggle:p=>{text=true;draw(i,p)},finish:onward,exit:quit,previous:()=>draw(i-1),
    library:()=>Array.from({length:chapters.length+2},(_,k)=>comicIssue(s,d,k-1)),
    select:draw,...reader(s,d,i)
   })
   return
  }
  const page=show?chapterBody(s,d,i):i<0?prologue:ending
  const music=issue.beats[cursor].music
  listen(el,music==='rest'?undefined:music==='encore'?'encore':'whisper')
  el.innerHTML=`<header>${readSwitch(true)}
  ${show?`<select aria-label="이야기 난이도">${difficulties.map((item,k)=>`<option value="${k}" ${d===k?'selected':''} ${!chapterState(s,k,0).started?'disabled':''}>${item.name}</option>`).join('')}</select>`:''}
  <button data-exit>${first?'건너뛰기':'닫기 ×'}</button></header>
  ${show?`<nav aria-label="챕터">${chapters.map((ch,k)=>{
   const state=chapterState(s,d,k)
   return `<button data-ep="${k}" aria-current="${i===k?'step':'false'}" aria-label="${k+1}장 ${state.started?ch.title:'잠김'}" ${state.started?'':'disabled'}>${n2(k+1)}</button>`
  }).join('')}</nav>`:''}
  <div class="story-pages">${transcript(issue)}<details class="comic-notes"><summary>${show?'현장 기록과 전투 단서':'공연 기록'}</summary>${page}</details></div>
  <footer>${i>=0?`<button data-prev>${i===0?'프롤로그':'이전 장'}</button>`:''}<button class="pass-action" data-onward>${next}</button></footer>`
  el.querySelectorAll<HTMLButtonElement>('[data-ep]').forEach(b=>{b.onclick=()=>draw(Number(b.dataset.ep))})
  const menu=el.querySelector('select')
  if(menu)menu.onchange=()=>{d=Number(menu.value);draw(Math.min(last,Math.floor(clearedAt(s.run,d)/rules.length)))}
  const prev=el.querySelector<HTMLButtonElement>('[data-prev]')
  if(prev)prev.onclick=()=>draw(i-1)
  el.querySelector<HTMLButtonElement>('[data-onward]')!.onclick=onward
  const pages=el.querySelector<HTMLElement>('.story-pages')!
  const verse=el.querySelector<HTMLElement>('[data-verse="'+cursor+'"]')
  if(cursor&&verse)pages.scrollTop=verse.getBoundingClientRect().top-pages.getBoundingClientRect().top-pages.clientHeight*.28
  const from=pages.scrollTop
  el.querySelector<HTMLButtonElement>('[data-mode]')!.onclick=()=>{
   if(Math.abs(pages.scrollTop-from)>12){
    const mark=pages.getBoundingClientRect().top+pages.clientHeight*.34
    for(const p of pages.querySelectorAll<HTMLElement>('[data-verse]')){
     if(p.getBoundingClientRect().top>mark)break
     cursor=Number(p.dataset.verse)
    }
    reader(s,d,i).remember(cursor)
   }
   text=false;draw(i,cursor)
  }
  el.querySelector<HTMLButtonElement>('[data-exit]')!.onclick=quit
  el.querySelector<HTMLButtonElement>('[aria-current="step"]')?.scrollIntoView({inline:'center',block:'nearest'})
 }
 draw(entry)
 if(!el.children.length)return
 el.onclose=()=>{
  release?.()
  el.remove()
  if(opener instanceof HTMLElement&&opener.isConnected)opener.focus({preventScroll:true})
 }
 document.body.append(el)
 openDetail(el)
 el.querySelector<HTMLButtonElement>('[data-onward],[data-line]')!.focus({preventScroll:true})
 el.querySelector<HTMLButtonElement>('[aria-current="step"]')?.scrollIntoView({inline:'center',block:'nearest'})
}

// Keep first-time messages in the street, so that the dock and upgrades stay usable.
export function mountConcert(root:HTMLElement,s:Profile,save:Save,launch:()=>void,map:()=>void){
 const area=root.querySelector<HTMLElement>('.city-run')!
 const album=document.createElement('button')
 album.className='ticket-tab'
 album.setAttribute('aria-label','첫 공연의 비밀 · 이야기 도감 · 모션툰')
 album.onclick=()=>{const {id,diff}=streetSignal(s);openConcert(s,save,id,diff)}
 area.append(album)
 const place=document.createElement('div')
 place.className='street-set';area.prepend(place)
 const mission=document.createElement('button')
 mission.className='power-invite power-key'
 root.querySelector('.battle-strip')!.after(mission)
 let key=''
 const start=!s.album.intro&&!s.run.best&&!s.seconds&&!s.runs
 if(!s.album.intro){s.album.intro=true;if(start)save()}
 if(start){
  const intro=document.createElement('div')
  intro.className='entry-post'
  intro.innerHTML=`<button class="post-details">${stub}<span><small>모션툰　·　18:00 전원 해고</small><b>18:01　첫 공연 매진?!　›</b></span></button><button class="post-go" aria-label="첫 공연 안내 닫기">닫기</button>`
  intro.querySelector<HTMLButtonElement>('.post-go')!.onclick=()=>intro.remove()
  intro.querySelector<HTMLButtonElement>('.post-details')!.onclick=()=>{intro.remove();openConcert(s,save,-1,0,true)}
  mission.after(intro)
  window.setTimeout(()=>intro.remove(),7500)
 }
 return ()=>{
  const r=s.run,t=targetFor(r),cuts=storedCuts(r,t),stage=sector(r)
  const id=[r.best,r.cleared,r.cycles,r.difficulty,s.album.read,r.stuck,cuts,s.journey.chapters[r.difficulty*10+stage.chapter]?.cuts].join('/')
  if(key===id)return
  key=id
  const signal=streetSignal(s)
  const fresh=signal.fresh&&signal.diff===r.difficulty&&r.best%rules.length<2&&r.best===position(r)
  const backdrop=fresh?signal.id:signal.current
  const lit=fresh||chapterState(s,r.difficulty,backdrop).done
  const imageKey=backdrop+'-'+lit
  if(place.dataset.place!==imageKey){
   place.dataset.place=imageKey
   place.innerHTML=concertScene(backdrop,lit)
  }
  album.classList.toggle('new-page',signal.fresh)
  album.innerHTML=stub+'<small>'+(signal.fresh?'새 단서':'모션툰')+'</small>'
  const supported=chapterTask(s).ready
  const completed=r.cleared===rules.length*chapters.length
  const page=fresh&&!r.stuck
  const max=cuts===3
  const title=page?chapters[signal.id].post:completed?'다음 난이도 보기':!t?'최고 구역으로 이동':max?'보스 최대 체력 −18%':r.stuck?'전원 차단으로 재도전':'전투에서 보스 약화'
  const sub=page?chapters[signal.id].loot+' 복원 · 모션툰 보기':completed?'지도에서 계속 등반':!t?'최고 구역에서 전원 차단 가능':targetName(t)+(max?' · 보스 체력 −'+cuts*perCut+'%':cuts?' · '+cuts+'개 차단 · 체력 −'+cuts*perCut+'%':' 차단 · 전원 1개당 체력 −'+perCut+'%')+(supported?' · 지원 중':'')
  mission.dataset.page=page?'story':t?'battle':'map'
  mission.innerHTML=`${page?stub:stationArt(signal.current)}<span><b>${title}</b><small>${sub}</small></span>
  <span class="cut-steps">${page||!t?'':Array.from({length:3},(_,i)=>`<i class="${i<cuts?'done':''}">⏻</i>`).join('')}</span><em>›</em>`
  mission.onclick=page?album.onclick:completed||!t?map:launch
 }
}

// A visual index only. Re-reading or jumping back never advances the route.
export function concertShelf(s:Profile){
 const {chapter:c,difficulty}=sector(s.run),d=s.run.difficulty
 const scene=(i:number)=>{
  const {done,started,progress}=chapterState(s,d,i),ch=chapters[i]
  const current=i===c
  return `<button class="album-print" data-read-page="${i}" ${started?'':'disabled'} style="${sceneStyle(i)}">
   ${concertScene(i,done)}<div class="album-status">${current?'지금 여기':done?'복원 완료':started?'읽기':'잠김'}</div>
   ${current?stub:''}<div class="album-label"><small>${difficulty.name}　${n2(i+1)}장 · ${rules.chapters[i][0]}</small>
    <b>${ch.title}</b><div><progress value="${progress}" max="${rules.length}" aria-label="구역 돌파"></progress>${progress} / ${rules.length}</div></div>
  </button>`
 }
 const {progress:count,cuts,done}=chapterState(s,d,c),ch=chapters[c]
 return `<div class="story-shelf">
   ${scene(c)}
   <h3>7번지에서 주운 단서</h3>
   <button data-read-page="-1" class="album-note">${stub}<div><b>해고 통지서 세 장</b><small>프롤로그　·　모션툰 다시 보기</small></div>›</button>
   <button data-read-page="${c}" class="album-note">${stationArt(c)}<div><b>${done?ch.loot:count>=15?'두 번째 단서':count>=5?'첫 번째 단서':'수상한 정전'}</b><small>${cuts?'전원 '+cuts+'개 차단 · ':''}${done?ch.post:count>=15?ch.beats[1]:count>=5?ch.beats[0]:ch.hint}</small></div>›</button>
   ${chapterState(s,d,chapters.length-1).done?`<button class="album-note" data-read-page="10">${stub}<div><b>7번지 첫 라이브</b><small>결말 다시 보기</small></div>›</button>`:''}
   <h3>${c===chapters.length-1?'지난 이야기':'다음 이야기'}</h3>
   ${chapters.slice(c+1).map((_,k)=>scene(c+1+k)).join('')}
   ${c&&c!==chapters.length-1?'<h3>지난 이야기</h3>':''}
   ${chapters.slice(0,c).map((_,k)=>scene(k)).reverse().join('')}
  </div>`
}
