import {rewardMoment} from './celebrations'
import {decision} from './decision'
import {chapterTask} from '../domain/progression'
import {guidePage} from './fieldGuide'
import {goldPerMinute} from '../application/expedition'
import {openConcert} from './concertBook'
import {stageMap} from './stageMap'
import {openDetail} from './dock'
import {encounter,weaponOf,resetFight} from '../domain/encounter'
import {sprite} from './monsters'
import weapons from '../data/weapons.json'
import {grades,heroes,dropTable,type Profile} from '../meta'

import {bossInterval,endStage,rules,rebirth,tier,difficulties,travel,allStages,canRebirth,climbed,clearedAt} from '../domain/campaign'
import {status} from '../application/expedition'
import {portrait} from '../render'
import {powerTag} from './powerUI'
import {perCut} from '../domain/outage'
import {lobbyIcon} from './lobbyArt'

import {play,pop} from './motion'

// Four street encounters lead into a crowned server guard. Its visor stays
// legible even at the compact height of the map shortcut.
const guard=`<svg viewBox="0 0 36 32" aria-hidden="true">
 <path d="M5 12 2 3l10 4 6-6 6 6 10-4-3 10" fill="#ffcd5d" stroke="#170e29" stroke-width="2.4" stroke-linejoin="round"/>
 <path d="M3 15 0 12v11l4 1m29-9 3-3v11l-4 1" fill="#f7476e"/>
 <rect x="3" y="9" width="30" height="22" rx="8" fill="currentColor" stroke="#0a1026" stroke-width="2"/>
 <path d="M10 11h15" stroke="#fff4d5" stroke-width="2" stroke-linecap="round"/>
 <rect x="7" y="14" width="22" height="13" rx="5" fill="#260d29"/>
 <path d="m10 17 6 2v4l-5-1zm16 0-1 5-5 1v-4z" fill="#fff4c7"/>
</svg>`
const gateTrack='<div class="gate-track" aria-hidden="true">'+'<div class="gate-step"></div>'.repeat(bossInterval-1)+'<div class="gate-boss">'+guard+'<span></span></div></div>'



export function city(){
 return `<div class="operation"><div class="identity"><b></b><div class="combat-power">${lobbyIcon('cross')}<strong></strong></div><small></small></div><div class="meter"><div></div></div></div>
 <div class="city-run">
 <div class="trackway"></div>
 <header><button class="map-open" data-action="map" aria-label="스테이지 맵"><small><span></span> <strong></strong></small><h2></h2>${gateTrack}</button><p></p></header>
 <div class="pilot-unit"><img alt=""><div class="pilot-life"><div class="life-fill"></div></div></div>
 <canvas width="1280" height="640" class="lane-trails" aria-hidden="true"></canvas>
 <div class="mobs"></div><canvas width="1280" height="640" class="battle-layer"></canvas>
 <div class="pilot-skill" hidden></div>
 <div class="lane-skill" hidden></div>
 <button class="history-key" data-action="story" aria-label="작전 기록">${lobbyIcon('clock')}기록</button>
 <div class="city-notice" aria-live="polite"></div></div>
 <div class="route"><div><span></span></div><div class="meter"><div></div></div></div>`
}
function setText(el:Element,str:string){if(el.textContent!==str)el.textContent=str}
const compactNumber=new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1})
const short=(n:number)=>n<10000?n.toLocaleString('ko-KR'):compactNumber.format(n)
export function update(root:HTMLElement,s:Profile,message:string){
 const r=s.run,t=status(s),done=r.cleared===endStage
 const find=(selector:string)=>root.querySelector<HTMLElement>(selector)!
 const num=(n:number)=>n.toLocaleString('ko-KR')
 const fight=encounter(s)
 const panel=find('.city-run')
 panel.classList.toggle('server',t.part===30&&!done&&!r.stuck)
 panel.dataset.area=String(t.chapter)

 panel.style.setProperty('--signal',t.story[3])
 panel.classList.toggle('boss',t.boss&&!r.stuck)
 const hero=heroes[r.pilot]
 const picture=(selector:string,url:string)=>{
  const img=find(selector) as HTMLImageElement
  if(img.getAttribute('src')!==url)img.src=url
 }
 picture('.pilot-unit img',portrait(hero.id))
 panel.dataset.weapon=String(weaponOf(s))
 setText(find('.face em'),'Lv.'+short(t.lv))
 setText(find('.identity b'),hero.name)
 setText(find('.combat-power strong'),'전투력 '+(t.power>=1000000?short(t.power):num(t.power)))
 setText(find('.identity small'),'EXP '+(t.need>=100000?short(t.xp)+' / '+short(t.need):num(t.xp)+' / '+num(t.need)))
 find('.operation .meter div').style.width=100*t.xp/t.need+'%'
 const stage=done?'완료':(t.chapter+1)+'-'+t.part
 const title=done?(difficulties[r.difficulty+1]?.name||'전 구역')+(difficulties[r.difficulty+1]?' 진입':' 정복'):t.story[0]
 setText(find('.map-open small span'),t.difficulty.name)
 setText(find('.map-open small strong'),stage)
 setText(find('.city-run h2'),title)
 setText(find('.city-run header p'),done?'무대의 주인은 우리가 정한다.':t.story[2])
 const track=find('.gate-track'),index=(t.n-1)%bossInterval
 const active=done?bossInterval:index
 const place=t.difficulty.name+' '+stage
 if(track.dataset.place!==place){
  const advance=track.dataset.progress!==undefined
  track.dataset.place=place
  track.dataset.progress=String(active)
  Array.from(track.children).forEach((step,i)=>{
   step.classList.toggle('passed',i<active)
   step.classList.toggle('here',i===active)
  })
  const remaining=bossInterval-1-index
  const label=done?'돌파 완료':t.boss?(t.part===rules.length?'챕터 보스':'보스전'):remaining===1?'다음은 보스':'보스까지 '+remaining+'구역'
  setText(find('.gate-boss span'),label)
  track.parentElement!.setAttribute('aria-description',place+' · '+title+' · '+label)
  if(advance){
   pop(track.children[Math.min(active,bossInterval-1)],1.09)
   play(find('.city-run h2'),[{opacity:.45,translate:'-5px 0'},{opacity:1,translate:'0 0'}],235)
  }
 }
 const cuts=fight?.cuts||0
 const left=Math.max(0,(1-r.progress)*(100-cuts*perCut))
 const counter=fight?(t.boss?'보스 '+Math.ceil(fight.timeLimit-r.attempt)+'초 · HP '+Math.ceil(left)+'%':weapons[weaponOf(s)].name+' · 처치 '+fight.g.kills+'/'+fight.goal):''
 const retry=(fight?.lastFailure==='hp'?'체력 소진':'시간 초과')+' · '+Math.ceil(fight?.retry||0)+'초 후 재도전'
 setText(find('.route>div:first-child span'),done?'지도에서 '+(difficulties[r.difficulty+1]?'다음 난이도 선택':'다시 등반'):r.stuck?retry:counter)
 syncLaunch(s)
 const route=find('.route')
 route.classList.toggle('boss',t.boss&&!r.stuck&&!done)
 route.classList.toggle('weakened',!!cuts)
 route.style.setProperty('--missing',cuts*perCut+'%')
 find('.route .meter div').style.width=(done?100:t.boss?left:r.progress*100)+'%'
 const notice=find('.city-notice')
 if(notice.textContent!==message){
  notice.textContent=message
  if(message)play(notice,[
   {opacity:.35,scale:'.86'},{opacity:1,scale:'1.02',offset:.65},{scale:'1'}
  ],245)
 }
 for(const [key,n] of [['blue',s.alloy],['red',s.core]] as const){
  const el=find('.wallet-'+key),amount=short(n)
  setText(el.querySelector('span')!,amount)
  el.classList.toggle('wide',amount.length>4)
  el.title=(key==='blue'?'다이아 ':'레드다이아 ')+num(n)
  el.setAttribute('aria-label',el.title+' 보유 · '+(key==='blue'?'다이아':'레드다이아')+' 구매')
 }
 const coin=find('.lobby-top b')
 coin.title='골드 '+num(s.gold)
 coin.setAttribute('aria-label',coin.title+' 보유 · 골드 구매')
 const gold=short(s.gold)+' G'
 coin.classList.toggle('wide',gold.length>6)
 if(coin.lastChild?.nodeType===3&&coin.lastChild.textContent!==gold)coin.lastChild.textContent=gold
}

export function syncLaunch(s:Profile){
 const play=document.querySelector<HTMLButtonElement>('.town-dock .launch')
 if(!play)return
 const assisted=chapterTask(s).ready,tag=powerTag(s.run)
 play.setAttribute('aria-description','서버 전원 차단 · '+tag+(assisted?' · 챕터 지원 중':''))
 play.toggleAttribute('data-supported',!!s.run.outage||assisted)
}
export function details(action:string,s:Profile,save:()=>void,back:()=>void,launch?:()=>void,catalogue?:()=>void,train?:()=>void,advice?:HTMLButtonElement){
 const r=s.run,t=status(s)
 const dialog=document.createElement('dialog')
 dialog.className='story-detail'
 dialog.dataset.page=action
 const button=(label:string,fn:()=>void)=>{
  const b=document.createElement('button');b.textContent=label;b.onclick=fn;dialog.append(b);return b
 }
 if(action==='growth'||action==='power'||action==='practice'){
  const exit=(go:()=>void)=>{dialog.close();go()}
  guidePage(dialog,s,action,
   launch?()=>exit(launch):undefined,catalogue?()=>exit(catalogue):undefined,train?()=>exit(train):undefined,advice)
 }else if(action==='map'){stageMap(dialog,s,(d,n)=>{
  if(!travel(r,d,n))return
  resetFight(s);save();dialog.close();back()
 })}else if(action==='story'){
 dialog.innerHTML='<h2>작전 기록</h2><b class="story-heading">첫 공연의 비밀</b><p>셋이 해고된 날, 우리 얼굴을 한 AI가 첫 무대에 올랐다. 001번 표를 산 분은 어딨을까? 자정 전에 문을 열고 우리 목소리로 첫 곡을 들려주자.</p><b>최고 기록 '+r.best+' / '+allStages+'　기본 전투력 '+t.base+'</b><p>지금까지 가장 높은 기본 전투력 '+r.peak+' 기준으로 장비가 나옵니다. 환생 배율은 제외됩니다.</p>'+
 rules.chapters.map(([title,boss,,accent],i)=>{
  const n=Math.max(0,Math.min(rules.length,clearedAt(r,r.difficulty)-i*rules.length))
  const status=n===rules.length?'해방':i===t.chapter?'진행 중':'대기'
  return `<div class="log" data-state="${status}" style="--log-tint:${accent}">
    ${sprite(i,true,accent)}
    <div><b>${i+1}. ${title}</b><small>보스 · ${boss}</small></div>
    <div><strong>${status}</strong><small>${n} / ${rules.length}</small></div>
   </div>`
 }).join('')+
 '<p>로비 사냥 중 1분당 약 '+goldPerMinute(s)+' G를 모아요. 구역 돌파 보상은 별도예요.</p><p>접속을 종료해도 최대 12시간 동안 70% 효율로 보상을 모읍니다. 다시 접속하면 자동 수령합니다.</p>'
 const storyKey=button('001　이야기 도감 ›',()=>openConcert(s,save,t.chapter))
 storyKey.className='album-link'
 dialog.querySelector('.log')!.before(storyKey)
 const grade=tier(r.peak),next=rules.thresholds[grade+1],missing=dropTable.mythic.power-r.peak
 const entry=button(!canRebirth(r)?'환생 · '+climbed(r)+'/240':'환생 가능 ×'+r.cycles,()=>{dialog.close();details('rebirth',s,save,back)})
 entry.dataset.action='rebirth'
 dialog.querySelector('.log')!.before(entry)
 entry.insertAdjacentHTML('beforebegin','<p>'+t.difficulty.name+' · '+clearedAt(r,r.difficulty)+' / '+endStage+' 구역 해방</p><p>'+grades[grade]+' 장비 파밍 · '+(next?grades[grade+1]+'까지 '+(next-r.peak):missing>0?'신화 드롭까지 '+missing:'신화 드롭 해금')+'<br>최고 기본 전투력 '+r.peak.toLocaleString('ko-KR')+' · 초월부터 합성 전용</p>')
 }else{
 dialog.innerHTML='<h2>환생 · '+r.cycles+'회</h2><p>8장 마지막 보스까지 돌파하면 환생할 수 있습니다. 매 회차 실제 전투로 240구역을 돌파해야 합니다. 지도 이동은 횟수에 포함되지 않습니다.</p><b>현재 '+climbed(r)+' / 240　최종 피해 +'+r.cycles*10+'%</b><p>현재 난이도 1-1로 돌아가고 로비 최종 피해가 영구적으로 10%p 증가합니다. 대원, 장비, 고유 무기, 유물과 챕터 지원 기록은 유지됩니다. 이미 깬 구간은 최대 8배속으로 돌파합니다.</p>'
 button('1-1로 돌아가고 환생하기',()=>{dialog.close();decision('switch','환생하기',t.difficulty.name+' 1-1에서 다시 시작해요.\n로비 최종 피해 +'+r.cycles*10+'% → +'+(r.cycles+1)*10+'%\n다음 보스의 일회성 약화는 사라져요.','환생 확정',()=>{if(rebirth(r)){save();back();rewardMoment({area:'street',key:'rebirth',title:'환생 ×'+r.cycles,detail:'로비 최종 피해 +'+r.cycles*10+'%',size:2})}})}).disabled=!canRebirth(r)
 }
 // The map keeps this in its bottom action row. Other sheets move it up.
 const close=button('닫기',()=>dialog.close())
 if(action!=='map'){
  close.setAttribute('aria-label','닫기')
  const header=document.createElement('header')
  const heading=dialog.querySelector('h2')
  if(heading){
   header.append(heading,close);dialog.prepend(header)
   dialog.setAttribute('aria-label',heading.textContent||'기록')
  }
 }
 dialog.onclose=()=>dialog.remove()
 document.body.append(dialog);openDetail(dialog)
 if(action==='power'||action==='growth'||action==='practice')dialog.scrollTop=0
}
