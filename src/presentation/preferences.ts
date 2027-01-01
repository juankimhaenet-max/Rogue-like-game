import tracks from '../data/score.json'
import {openDetail} from './dock'
import {cue,listen,playhead,titleMusic,watchScore} from './audio'
import {chooseHome,percentage,setLevel,setSound,silent,volume,type Channel,type Track} from './soundSettings'
import './sound.css'

export {setSound}
const icon=(path:string)=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>'
const note=icon('M9 18V6l11-2v12M9 9l11-2M9 18a3 2.5 0 1 0-6 0 3 2.5 0 0 0 6 0m11-2a3 2.5 0 1 0-6 0 3 2.5 0 0 0 6 0')
const speaker=(on:boolean)=>icon('M3 9h4l5-4v14l-5-4H3z'+(on?'M16 8q4 4 0 8m3-11q6 7 0 14':'M16 9l6 6m0-6-6 6'))
const play=icon('M7 4v16l12-8Z'),pause=icon('M8 5v14m8-14v14')
const duration=(n:number)=>Math.floor(Math.round(n)/60)+':'+String(Math.round(n)%60).padStart(2,'0')
const ids=Object.keys(tracks) as Track[]
const title={music:'배경음',fx:'효과음',all:'소리'}
const announce=(saved:boolean)=>saved?'이 기기에 저장했어요.':'다음 접속 시 초기화돼요.'

function studio(done:()=>void){
 const d=document.createElement('dialog')
 d.className='mix-player'
 d.setAttribute('aria-label','7번지 음악실')
 let selected=volume.home,playing=volume.music,failed=false
 d.innerHTML='<header><div><small>NEON RUSH　/　OST</small><h2>7번지 음악실</h2></div><button data-close aria-label="음악실 닫기">'+icon('M5 5l14 14M19 5 5 19')+'</button></header>'+
  '<div class="mix-scroll"><div class="mix-screen"><i class="mix-vinyl"></i><div><small></small><strong></strong></div><button data-pin></button></div>'+
  '<div class="mix-faders">'+(['music','fx'] as const).map(k=>'<label>'+title[k]+'<input aria-label="'+title[k]+' 음량" data-channel="'+k+'" min="0" max="100" step="1" type="range"><output></output></label>').join('')+'</div>'+
  '<div class="mix-list">'+ids.map((id,j)=>'<button data-track="'+id+'"><i>'+String(j+1).padStart(2,'0')+'</i><span>'+tracks[id].title+'<small>'+tracks[id].for+'</small></span><time>'+duration(tracks[id].length)+'</time><b></b></button>').join('')+'</div>'+
  '<p role="status">곡을 누르면 들어 볼 수 있어요.</p></div>'
 const pin=d.querySelector<HTMLButtonElement>('[data-pin]')!
 const status=d.querySelector('p')!
 const faders=d.querySelectorAll<HTMLInputElement>('input')
 const screen=d.querySelector<HTMLElement>('.mix-screen')!,caption=screen.querySelector('small')!
 const clock=()=>{
  if(document.hidden)return
  const time=playhead(selected)
  const live=playing&&volume.music&&!failed&&time!=null
  const state=!volume.music?'배경음 꺼짐':!playing?'일시 정지':failed||time===undefined?'재생할 수 없음':
   time===null?'불러오는 중':'재생 중　'+duration(Math.floor(time))
  if(caption.textContent!==state)caption.textContent=state
  if(live)screen.style.setProperty('--played',100*time/tracks[selected].length+'%')
  else if(playing)screen.style.removeProperty('--played')
  d.classList.toggle('spinning',live)
 }
 const refresh=()=>{
  clock()
  d.querySelector('.mix-screen strong')!.textContent=tracks[selected].title
  pin.disabled=selected===volume.home
  pin.textContent=pin.disabled?'로비 음악':'로비로 설정'
  for(const b of d.querySelectorAll<HTMLButtonElement>('[data-track]')){
   const id=b.dataset.track as Track,current=selected===id,active=current&&playing&&volume.music&&!failed&&playhead(id)!==undefined
   b.setAttribute('aria-pressed',String(active))
   b.setAttribute('aria-label',tracks[id].title+(active?' 일시 정지':' 재생'))
   b.querySelector('b')!.innerHTML=active?pause:play
   b.classList.toggle('selected',current)
   b.classList.toggle('pinned',volume.home===id)
  }
  for(const el of faders){
   const n=percentage(el.dataset.channel as Channel)
   el.value=String(n)
   el.nextElementSibling!.textContent=n+'%'
   el.style.setProperty('--fill',n+'%')
  }
 }
 const unwatch=watchScore((track,error)=>{
  if(track!==selected||!playing)return
  failed=error
  if(error)status.textContent='음악을 불러오지 못했어요. 잠시 후 다시 눌러 주세요.'
  refresh()
 })
 const sync=()=>{listen(d,playing?selected:undefined);refresh()}
 for(const el of faders){
  const k=el.dataset.channel as Channel
  el.oninput=()=>{
   if(k==='music'&&Number(el.value)&&!volume.music){playing=true;failed=false;listen(d,selected)}
   status.textContent=announce(setLevel(k,Number(el.value)))
   refresh()
  }
  if(k==='fx')el.onchange=()=>cue('chime',.6)
 }
 pin.onclick=()=>{
  status.textContent=chooseHome(selected)?'로비에서 「'+tracks[selected].title+'」 재생':announce(false)
  refresh()
 }
 for(const b of d.querySelectorAll<HTMLButtonElement>('[data-track]')){
  b.onclick=()=>{
   const id=b.dataset.track as Track
   playing=!playing||selected!==id||!volume.music||failed
   selected=id;failed=false
   status.textContent='음악실을 닫으면 로비 음악으로 돌아가요.'
   sync()
   if(!volume.music){setSound('music');refresh()}
  }
 }
 d.querySelector<HTMLButtonElement>('[data-close]')!.onclick=()=>d.close()
 const timer=window.setInterval(clock,500)
 d.onclose=()=>{window.clearInterval(timer);unwatch();d.remove();done()}
 document.body.append(d);openDetail(d);sync()
}
export function titleSwitch(panel:HTMLElement){
 const b=document.createElement('button')
 b.className='title-listen'
 b.dataset.sound='title'
 let on=false
 const display=()=>{
  b.setAttribute('aria-label','타이틀 음악 '+(on?'멈추기':'듣기'))
  b.setAttribute('aria-pressed',String(on))
  b.innerHTML=on?pause:note
 }
 b.onclick=()=>{
  on=!on
  if(on&&!volume.music)setSound('music')
  titleMusic(on);display()
 }
 titleMusic(false);display();panel.append(b)
}
export function pauseSwitch(){
 const b=document.createElement('button')
 b.className='mix-mute';b.dataset.sound='pause'
 const update=()=>{b.innerHTML=speaker(!silent())+(silent()?'소리 켜기':'소리 끄기')}
 b.onclick=()=>{setSound('all');update()}
 update()
 return b
}
export function soundPanel(){
 const controls=document.createElement('div')
 controls.className='sound-controls'
 const open=document.createElement('button')
 open.className='mix-open'
 const refresh=()=>{
  controls.querySelectorAll<HTMLButtonElement>('button[data-sound]').forEach(b=>{
   const k=b.dataset.sound as Channel|'all',on=k==='all'?!silent():volume[k]
   const mixed=k==='all'&&volume.music!==volume.fx
   b.setAttribute('aria-pressed',mixed?'mixed':String(on))
   b.setAttribute('aria-label',title[k]+(on?' 끄기':' 켜기'))
   b.innerHTML=title[k]+'<i>'+(mixed?'일부':on?'켬':'끔')+'</i>'
  })
  open.innerHTML=note+'<b>음악실 · 음량 조절</b><span>'+tracks[volume.home].title+'</span>'+icon('M9 5l7 7-7 7')
 }
 for(const k of ['all','music','fx'] as const){
  const b=document.createElement('button')
  b.dataset.sound=k
  b.onclick=()=>{
   const saved=setSound(k)
   if(k!=='music'&&volume.fx)cue('glass',.42)
   refresh()
   status.textContent=announce(saved)
  }
  controls.append(b)
 }
 open.onclick=()=>studio(()=>{refresh();open.focus({preventScroll:true})})
 const status=document.createElement('small')
 status.setAttribute('role','status')
 status.textContent='소리 설정은 이 기기에만 저장돼요.'
 controls.append(open,status);refresh()
 return controls
}
