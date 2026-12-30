import {decision} from './decision'
import {chapterTask} from '../domain/progression'
import {supportBrief,journeyGuide} from './journey'
import {goldPerMinute} from '../application/expedition'
import {stageMap} from './stageMap'
import {openDetail} from './dock'
import {encounter,weaponOf,resetFight} from '../domain/encounter'
import {sprite} from './monsters'
import weapons from '../data/weapons.json'
import {grades,heroes,dropTable,type Profile} from '../meta'

import {endStage,rules,rebirth,tier,difficulties,travel,allStages,canRebirth,climbed,clearedAt} from '../domain/campaign'
import {status} from '../application/expedition'
import {portrait} from '../render'
import {powerDetails,powerTag} from './powerUI'
import {perCut} from '../domain/outage'
import {lobbyIcon} from './lobbyArt'



export function city(){
 return `<div class="operation"><div class="identity"><b></b><div class="combat-power">${lobbyIcon('cross')}<strong></strong></div><small></small></div><div class="meter"><div></div></div></div>
 <div class="city-run">
 <div class="horizon"></div><div class="trackway"></div>
 <header><button class="map-open" data-action="map" aria-label="스테이지 맵"><small></small><h2></h2>${lobbyIcon('map')}</button><p></p></header>
 <div class="pilot-unit"><img alt=""><div class="nameplate"></div><div class="pilot-life"><div class="life-fill"></div></div></div>
 <canvas width="1280" height="640" class="lane-trails" aria-hidden="true"></canvas>
 <div class="mobs"></div><canvas width="1280" height="640" class="battle-layer"></canvas>
 <div class="pilot-skill" hidden></div>
 <div class="lane-skill" hidden></div>
 <div class="route"><div><span></span></div><div class="meter"><div></div></div></div>
 <button class="history-key" data-action="story" aria-label="작전 기록">${lobbyIcon('clock')}기록</button>
 <div class="city-notice" aria-live="polite"></div></div>`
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
 setText(find('.nameplate'),hero.name)
 panel.dataset.weapon=String(weaponOf(s))
 setText(find('.face em'),'Lv.'+short(t.lv))
 setText(find('.identity b'),'로비 · '+hero.name)
 setText(find('.combat-power strong'),'전투력 '+(t.power>=1000000?short(t.power):num(t.power)))
 setText(find('.identity small'),'EXP '+(t.need>=100000?short(t.xp)+' / '+short(t.need):num(t.xp)+' / '+num(t.need)))
 find('.operation .meter div').style.width=100*t.xp/t.need+'%'
 setText(find('.city-run header small'),t.difficulty.name+(done?' 완료':' '+(t.chapter+1)+'-'+t.part))
 setText(find('.city-run h2'),done?(difficulties[r.difficulty+1]?.name||'전 구역')+(difficulties[r.difficulty+1]?' 진입':' 정복'):t.story[0])
 setText(find('.city-run header p'),done?'AI의 지배가 끝났다. 이제 우리가 결정한다.':t.n===1?'AI가 세상을 지배한다고? 내가 막을게!':t.story[2])
 const cuts=fight?.cuts||0
 const left=Math.max(0,(1-r.progress)*(100-cuts*perCut))
 const counter=fight?(t.boss?'보스 '+Math.ceil(fight.timeLimit-r.attempt)+'초 · HP '+Math.ceil(left)+'%':weapons[weaponOf(s)].name+' · 처치 '+fight.g.kills+'/'+fight.goal):''
 const retry=(fight?.lastFailure==='hp'?'체력 소진':'시간 초과')+' · '+Math.ceil(fight?.retry||0)+'초 후 재도전'
 setText(find('.route>div:first-child span'),done?'지도에서 '+(difficulties[r.difficulty+1]?'다음 난이도 선택':'다시 등반'):r.stuck?retry:counter)
 syncLaunch(s)
 const route=find('.route')
 route.classList.toggle('weakened',!!cuts)
 route.style.setProperty('--missing',cuts*perCut+'%')
 find('.route .meter div').style.width=(done?100:t.boss?left:r.progress*100)+'%'
 setText(find('.city-notice'),message)
 for(const [key,n] of [['blue',s.alloy],['red',s.core]] as const){
  const el=find('.wallet-'+key),amount=short(n)
  setText(el.querySelector('span')!,amount)
  el.classList.toggle('wide',amount.length>4)
  el.title=(key==='blue'?'다이아 ':'레드다이아 ')+num(n)
  el.setAttribute('aria-label',el.title)
 }
 const coin=find('.lobby-top b')
 coin.title='골드 '+num(s.gold)
 coin.setAttribute('aria-label',coin.title)
 const gold=short(s.gold)+' G'
 coin.classList.toggle('wide',gold.length>6)
 if(coin.lastChild?.nodeType===3&&coin.lastChild.textContent!==gold)coin.lastChild.textContent=gold
}

export function syncLaunch(s:Profile){
 const play=document.querySelector<HTMLButtonElement>('.town-dock .launch')
 const key=play?.querySelector<HTMLElement>('.power-key')
 if(!play||!key)return
 const assisted=chapterTask(s).ready,tag=powerTag(s.run)
 const short=tag.replace(' 보스 HP ',' ').replace(' 전원 차단 ›',' 차단').replace(' ›','')
 if(key.textContent!==short)key.textContent=short
 play.setAttribute('aria-description','서버 전원 차단 · '+tag+(assisted?' · 챕터 지원 중':''))
 key.classList.toggle('stored',!!s.run.outage||assisted)
}
export function details(action:string,s:Profile,save:()=>void,back:()=>void,launch?:()=>void){
 const r=s.run,t=status(s)
 const dialog=document.createElement('dialog')
 dialog.className='story-detail'
 const button=(label:string,fn:()=>void)=>{
  const b=document.createElement('button');b.textContent=label;b.onclick=fn;dialog.append(b);return b
 }
 if(action==='wallet'){
  dialog.innerHTML='<h2>내 재화</h2><div class="log">무기 부품　'+s.armory.parts.toLocaleString()+'<br><small>장비 분해로 획득 · 로비 고유 무기 강화</small></div><div class="log">골드　'+s.gold.toLocaleString()+'<br><small>로비 강화 · 장비와 대원 성장</small></div><div class="log">다이아　'+s.alloy.toLocaleString()+'<br><small>장비 강화 · 대원 승성 · 유물 복원</small></div><div class="log">레드다이아　'+s.core.toLocaleString()+'<br><small>고급 합성 · 특수 제작 · 각성 · 유물 승급</small></div>'
 }else if(action==='growth'){
  dialog.classList.add('growth-guide','power-info')
  dialog.innerHTML=journeyGuide(s)
  button('전원 차단 방법',()=>{dialog.close();details('power',s,save,back,launch)})
  if(launch)button('전투 시작',()=>{dialog.close();launch()}).className='brief-launch'
 }else if(action==='power'){
  dialog.classList.add('power-info')
  dialog.innerHTML=powerDetails(r)
  dialog.querySelector('.cut-card')?.insertAdjacentHTML('afterend',supportBrief(s))
  if(launch){
   const begin=button('전투 시작',()=>{dialog.close();launch()})
   begin.className='brief-launch'
   dialog.querySelector('.station-tip.current')!.after(begin)
  }
 }else if(action==='map'){stageMap(dialog,r,(d,n)=>{
  if(!travel(r,d,n))return
  resetFight(s);save();dialog.close();back()
 })}else if(action==='story'){
 dialog.innerHTML='<small>NEON RUSH　 /　작전 기록</small><h2>AI의 세계 지배를 막아라!</h2><p>“뭐? AI가 세계를 지배하기 직전이라고? 내가 구하지!”<br>오픈아이에이, 엠트로픽, Y의 서버를 돌파해 통합 명령을 멈춰라.</p><b>최고 기록 '+r.best+' / '+allStages+'　기본 전투력 '+t.base+'</b><p>지금까지 가장 높은 기본 전투력 '+r.peak+' 기준으로 장비가 나옵니다. 환생 배율은 제외됩니다.</p>'+
 rules.chapters.map(([title,boss],i)=>'<div class="log">'+sprite(i,true,rules.chapters[i][3])+(i+1)+'. '+title+'　'+(clearedAt(r,r.difficulty)>=(i+1)*rules.length?'해방':i===t.chapter?'진행 중':'대기')+'<br><small>보스 · '+boss+'</small></div>').join('')+
 '<p>로비 사냥 중 1분당 약 '+goldPerMinute(s)+' G를 모아요. 구역 돌파 보상은 별도예요.</p><p>접속을 종료해도 최대 12시간 동안 70% 효율로 보상을 모읍니다. 다시 접속하면 자동 수령합니다.</p>'
 const grade=tier(r.peak),next=rules.thresholds[grade+1],missing=dropTable.mythic.power-r.peak
 const entry=button(!canRebirth(r)?'환생 · '+climbed(r)+'/240':'환생 가능 ×'+r.cycles,()=>{dialog.close();details('rebirth',s,save,back)})
 entry.dataset.action='rebirth'
 dialog.querySelector('.log')!.before(entry)
 entry.insertAdjacentHTML('beforebegin','<p>'+t.difficulty.name+' · '+clearedAt(r,r.difficulty)+' / '+endStage+' 구역 해방</p><p>'+grades[grade]+' 장비 파밍 · '+(next?grades[grade+1]+'까지 '+(next-r.peak):missing>0?'신화 드롭까지 '+missing:'신화 드롭 해금')+'<br>최고 기본 전투력 '+r.peak.toLocaleString('ko-KR')+' · 초월부터 합성 전용</p>')
 }else{
 dialog.innerHTML='<h2>환생 · '+r.cycles+'회</h2><p>8장 마지막 보스까지 돌파하면 환생할 수 있습니다. 매 회차 실제 전투로 240구역을 돌파해야 합니다. 지도 이동은 횟수에 포함되지 않습니다.</p><b>현재 '+climbed(r)+' / 240　최종 피해 +'+r.cycles*10+'%</b><p>현재 난이도 1-1로 돌아가고 로비 최종 피해가 영구적으로 10%p 증가합니다. 대원, 장비, 고유 무기, 유물과 챕터 지원 기록은 유지됩니다. 이미 깬 구간은 최대 8배속으로 돌파합니다.</p>'
 button('1-1로 돌아가고 환생하기',()=>{dialog.close();decision('switch','환생하기',t.difficulty.name+' 1-1에서 다시 시작해요.\n로비 최종 피해 +'+r.cycles*10+'% → +'+(r.cycles+1)*10+'%\n다음 보스의 일회성 약화는 사라져요.','환생 확정',()=>{if(rebirth(r)){save();back()}})}).disabled=!canRebirth(r)
 }
 button('닫기',()=>dialog.close())
 dialog.onclose=()=>dialog.remove()
 document.body.append(dialog);openDetail(dialog)
 if(action==='power'||action==='growth')dialog.scrollTop=0
}
