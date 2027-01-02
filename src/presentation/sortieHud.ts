import {fieldHighlights} from './highlights'
import {showRelicSignal} from './relicSignal'
import {portrait} from '../render'
import {guardian} from './guardians'
import {play,pop} from './motion'
import {celebrate,aqua} from './feedback'
import {moveArt} from './autoArt'
import {fusionArt} from './evolution'
import {ability,kitIcon} from '../ability'
import {items,type Game} from '../game'
import {icon} from '../lobby'
import {colors,heroes} from '../meta'
import {fieldInterval,fieldPowerFor} from '../domain/weaponStats'
import {BOSS_SECONDS} from '../run'
import {elements} from './kitGlyphs'
import {gateAhead,gates} from '../domain/hunt'
import {weapon,fieldSkills} from '../domain/arsenal'
import tuning from '../data/fieldBalance.json'
import {traceRules} from '../domain/serverTrace'
import {castLabel,traceLabel} from './bossUI'
import {cutMeter,cutMission,launchMessage} from './powerUI'

export const clock=(t:number)=>[Math.floor(t/60),Math.floor(t%60)].map(v=>String(v).padStart(2,'0')).join(':')
const weaponSteps:Record<number,[string,string]>={
 0:['두 키로 더 넓게 타격해요','세 키를 찍고 3타마다 뒤까지 쓸어요'],
 1:['세 갈래 물감을 흩뿌려요','다섯 갈래로 넓게 칠해요'],
 2:['더 넓은 음파 두 겹이 울려요','별 모양 무대에서 음파가 터져요'],
 3:['중력장을 더 자주 열어요','회전하는 중력장이 강하게 압축해요'],
 4:['위성 두 대가 공격과 방어를 맡아요','위성 세 대가 궤도를 지켜요'],
 5:['유도탄 두 발을 동시에 쏴요','세 발이 표적을 나눠 추적해요'],
 12:['갈 때와 올 때 각각 네 적을 베어요','왕복하며 한 번에 다섯 적을 베어요'],
 13:['전류가 최대 네 적을 옮겨 가요','전류가 최대 다섯 적을 옮겨 가요']
}
export const weaponStep=(id:number,level:number)=>weaponSteps[id]?.[level-1]??items[id].desc
export function weaponChange(g:Game,id:number){
 const rank=g.levels[id]
 const paint=id===1?tuning.bossPaintBonus[g.circuit.profile.run.difficulty]:0
 const recoat=id===1?g.finalRules?.recoat:0
 const brush=[paint?'보스 직격 +'+paint+'%':'',recoat?'최종 보스 덧칠 +'+recoat+'%':''].filter(Boolean).join(' · ')
 const spec=tuning.placement[id-3]
 const power=(n:number)=>Math.round(fieldPowerFor(id,n)*(spec?.power??1))
 const interval=(n:number)=>fieldInterval(id,id===g.hero?g.signatureTempo(n):n).toFixed(2)
 if(!rank)return '<div class="weapon-change new-ability"><div>기본 위력 <b>'+power(1)+'</b></div><div>간격 <b>'+interval(1)+'초</b></div></div>'
 const previous=interval(rank)===interval(rank+1)?'':interval(rank)+' → '
 return (brush?'<div class="brush-bonus">'+brush+'</div>':'')+'<div class="weapon-change"><div>기본 위력 '+power(rank)+' → <b>'+power(rank+1)+'</b></div><div>간격 '+previous+'<b>'+interval(rank+1)+'초</b></div></div>'
}
export const face=(id:number)=>'<div class="crew-frame" data-pilot="'+id+'" aria-hidden="true"></div>'
export function sortieHeader(g:Game,title:string,subtitle:string){
 const pilot=heroes[g.hero]
 return '<div class="sortie-banner" data-pilot="'+g.hero+'">'+face(g.hero)+'<div><small>'+subtitle+'</small><h2>'+title+'</h2></div></div>'+
 '<div class="sortie-numbers"><div>'+pilot.name+' <b>Lv.'+g.lv+'</b></div><div>시간 <b>'+clock(g.t)+'</b></div><div>처치 <b>'+g.kills+'</b></div></div>'
}

function slots(g:Game,start:number){
 const ids=start?[6,7,8,9,10,11]:[g.hero,...g.activeSkills]
 const row=ids.map(i=>{
  const value=g.levels[i]
  if(!value)return ''
  const evolved=g.evolutions.has(i)
  const name=evolved?g.recipe(i).name:items[i].name
  const tint=evolved?elements[g.links.color(g,i)]:start?elements[i-6]:colors[weapon(i).rarity]
  return '<span data-item="'+i+'"'+(evolved?' data-evolved':i===g.reservedWeapon?' data-reserved':'')+' style="--edge:'+tint+'" title="'+name+'">'+kitIcon(i,evolved)+'<b>'+(evolved?'★':value)+'</b></span>'
 }).filter(Boolean)
 if(!start)return row[0]+'<i>액티브</i>'+row.slice(1).join('')+'<span aria-hidden="true"></span>'.repeat(3-row.length)+(g.hunting?'<button type="button" data-route-open aria-label="진화 조합" title="진화 조합">진화'+(g.links.cores?' ×'+g.links.cores:' ›')+'</button>':'<i>진화 '+(g.circuit.evo.size+g.evolutions.size)+'</i>')
 return row.join('')+'<span aria-hidden="true"></span>'.repeat(6-row.length)
}

const lifeBar=(label:string,cls='')=>'<div class="life-track"><div class="damage-trail" aria-hidden="true"></div>'+
 '<progress class="'+cls+'" aria-label="'+label+'"></progress></div>'

// Keep the artwork, status bars and inventory mounted while the simulation is running.
function mount(hud:HTMLElement,g:Game){
 const pilot=heroes[g.hero]
 hud.dataset.pilot=String(g.hero)
 hud.dataset.cuts=String(g.relayCount)
 hud.classList.toggle('weekly-hud',!!g.weekly)
 hud.innerHTML=`<div class="hud-status">
   <div class="hud-face">${face(g.hero)}<b></b></div>
   <div class="hud-bars"><label><b></b>${lifeBar('체력','health')}</label></div>
   <div class="hud-supply"></div>
  </div>
  <div class="hud-xp"><b></b><progress aria-label="${g.weekly?'회피 횟수':'경험치'}"></progress><small></small></div>
  <em class="hud-shield" hidden></em>
  <div class="hud-relic" hidden></div>
  <div class="hud-clock"><small></small><b></b></div>
  <div class="hud-score"><strong class="chain-count" hidden></strong><b>${g.weekly?'★ ':icon('coin')}<i></i></b><small></small></div>
  <div class="hud-boss" hidden><div class="hud-guardian">${guardian(g.mission.chapter,'body')}</div><strong></strong>${lifeBar('보스 체력')}</div>
  <b class="trace-debuff" hidden></b><div class="hud-warning"></div>
  <div class="hud-coach" hidden></div>
  <div class="hud-zone" data-hero="${g.hero}" data-chapter="${g.mission.chapter}"></div>
  <div class="hud-items">
   <div data-label="무기"></div><div data-label="패시브"></div>
   <div class="hud-special" aria-label="${pilot.name} 전용기">
    <div>${moveArt(g.hero,0)}</div><b>${pilot.skill}</b><small></small>
   </div>
  </div><output></output><h3></h3>`
}

const fragments=new WeakMap<HTMLElement,string>()
function fragment(el:HTMLElement,html:string){
 if(fragments.get(el)===html)return
 el.innerHTML=html
 fragments.set(el,html)
}
function meter(el:HTMLProgressElement,value:number,max:number){
 const next=Math.max(0,Math.min(value,max))
 const trail=el.previousElementSibling
 if(el.max!==max)el.max=max
 // Only a loss starts the afterimage. A heal every HUD tick must never
 // postpone the animation's end or create an extra layout transition.
 else if(next<el.value&&max>0&&trail?.classList.contains('damage-trail')){
  const from=el.value/max+' 1'
  play(trail,[{scale:from},{scale:from,offset:.23},{scale:next/max+' 1'}],420,0,'ease-in-out')
 }
 if(el.value!==next)el.value=next
}
function starterTip(el:HTMLElement,g:Game){
 if(el.dataset.done)return
 if(g.weekly||g.guided&&g.t>=3||g.relay||g.t>24||g.test||g.circuit.profile.best>=30||g.lv>2){
  el.hidden=true;el.dataset.done='1';return
 }
 if(g.moving||g.x||g.y)el.dataset.moved='1'
 const stage=g.lv===2?'sweep':el.dataset.moved?'gem':'drag'
 el.hidden=false
 if(el.dataset.kind===stage)return
 el.dataset.kind=stage
 const pointer=matchMedia('(pointer:coarse)').matches?'드래그로 이동':'드래그 또는 방향키'
 el.textContent=stage==='drag'?pointer+' · 공격은 자동':stage==='gem'?'초록 보석을 모아 레벨업':'5레벨마다 모든 보석 자동 회수'
}
export function updateHud(hud:HTMLElement,g:Game,diagnostics:string){
 if(!hud.firstElementChild)mount(hud,g)
 const el=(s:string)=>hud.querySelector<HTMLElement>(s)!
 const write=(s:string,v:string)=>{
  const node=el(s)
  if(node.textContent!==v)node.textContent=v
 }
 const bar=(s:string)=>hud.querySelector<HTMLProgressElement>(s)!
 write('.hud-face b',g.weekly?heroes[g.hero].name:'Lv.'+g.lv)
 write('.hud-bars label:first-child b',Math.ceil(Math.max(0,g.hp))+' / '+Math.ceil(g.max))
 const upcoming=g.reservedWeapon>=0?'예약':g.lv%2&&g.canTrain?'무기':g.bonusChoice?'스킬+1':'스킬'
 const progress=Math.min(100,Math.floor(g.xp*100/g.need))
 write('.hud-xp b',g.weekly?'회피 '+g.trace.avoided+'/6':'XP '+progress+'%')
 if(!g.weekly){
  const kind=el('.hud-xp b'),short=upcoming==='스킬+1'?'스킬+':upcoming
  if(kind.dataset.next!==short){kind.dataset.next=short;write('.hud-xp small','다음 · '+short)}
  const xp=bar('.hud-xp progress')
  const text='경험치 '+g.xp+' / '+g.need+' · 다음 '+(g.reservedWeapon>=0?items[g.reservedWeapon].name+' 강화 예약':upcoming)
  if(xp.title!==text){xp.title=text;xp.setAttribute('aria-valuetext',text)}
 }
 starterTip(el('.hud-coach'),g)
 const health=bar('.health')
 const status=el('.hud-status')
 if(g.hp<health.value)play(el('.hud-face'),[
  {translate:'-2px 0',filter:'brightness(1.45)'},
  {translate:'2px 0',offset:.32},{translate:'0 0',filter:'none'}
 ],225)
 status.classList.toggle('critical',g.hp/g.max<=.25)
 meter(health,g.hp,g.max)
 meter(bar('.hud-xp progress'),g.weekly?g.trace.avoided:g.xp,g.weekly?6:g.need)
 const shield=el('.hud-shield')
 showRelicSignal(el('.hud-relic'),g)
 shield.hidden=!g.circuit.shield
 if(!shield.hidden)write('.hud-shield','보호막 '+Math.ceil(g.circuit.shield))
 const jam=el('.trace-debuff'),seconds=Math.ceil(g.trace.disruptedUntil-g.t)
 jam.hidden=seconds<=0
 if(!jam.hidden)write('.trace-debuff','회복 −'+traceRules.reduction+'% · '+seconds+'초')
 fragment(el('.hud-supply'),cutMeter(g))
 if(hud.dataset.cuts!==String(g.relayCount)){
  if(g.relayCount>Number(hud.dataset.cuts))celebrate(el('.hud-power'),'',aqua)
  hud.dataset.cuts=String(g.relayCount)
 }
 const boss=g.boss,heat=g.duel?.heat(g.t),timer=el('.hud-clock')
 timer.classList.toggle('overheat',!!heat)
 timer.classList.toggle('hunting',!g.weekly&&!g.duel)
 if(!g.weekly&&!g.duel){
  const gate=gateAhead(g),before=gates[gates.indexOf(gate)-1]?.kills||0
  const ratio=boss?1:Math.min(1,Math.max(0,(g.kills-before)/(gate.kills-before)))
  timer.style.setProperty('--remaining',String(ratio))
  write('.hud-clock small',boss?'중간 보스':gate.type===10?'최종 보스까지':'중간 보스까지')
  write('.hud-clock b',boss?'교전 중':Math.max(0,gate.kills-g.kills)+'마리')
 }else{
  write('.hud-clock small',g.weekly?.ranked?'검증전':g.weekly?g.weekly.config.name:heat?'과열 +'+heat+'%':'최종 보스')
  const left=Math.max(0,Math.ceil(g.timeLimit-g.t-1e-8))
  if(timer.dataset.seconds!==String(left)){
   timer.dataset.seconds=String(left)
   timer.classList.toggle('last-seconds',left<=10)
   timer.style.setProperty('--remaining',String(Math.min(1,left/(g.weekly?g.timeLimit:BOSS_SECONDS))))
   write('.hud-clock b',clock(left))
  }
 }
 write('.hud-score i',(g.weekly?g.weekly.card(g).points:g.gold).toLocaleString('ko-KR'))
 write('.hud-score small',g.kills.toLocaleString('ko-KR')+' 처치')
 const chain=el('.chain-count')
 const showing=g.hunting&&!g.duel&&g.t<g.hunt.displayUntil
 chain.hidden=!showing
 if(showing){
  const guard=g.t<g.hunt.guardedAt+1.05
  chain.classList.toggle('guard-earned',guard)
  write('.chain-count',g.hunt.peak+' 연쇄')
 }
 const bossBar=el('.hud-boss')
 if(boss&&bossBar.hidden){
  play(bossBar,[{opacity:.25,translate:'-7px 0'},{opacity:1,translate:'0 0'}],230)
  pop(bossBar.querySelector('.hud-guardian'),1.19,95)
 }
 bossBar.hidden=!boss
 if(boss){
  const phase=g.duel&&boss.id===10?g.duel.phase:0
  if(bossBar.dataset.stage!==String(phase)){
   bossBar.dataset.stage=String(phase)
   if(phase>1)pop(bossBar.querySelector('.hud-guardian'),1.22,80)
  }
  write('.hud-boss strong',(phase?['','Ⅰ','Ⅱ','Ⅲ'][phase]+' ':'')+g.foeName(boss.id)+(boss.id===10?' '+Math.ceil(Math.max(0,Math.min(1,boss.hp/boss.max))*100)+'%':''))
  bossBar.classList.toggle('exposed',!!g.counterBonus)
  meter(bar('.hud-boss progress'),boss.hp,boss.max)
 }
 fragment(el('.hud-warning'),castLabel(boss?.guardian?.cast,g.t)||traceLabel(g.trace.mark,g.t))
 const zone=el('.hud-zone')
 zone.classList.toggle('boss-hint',!!boss&&!g.duel?.busy(g.t)&&!g.relay&&!g.power.route&&!g.power.finish&&g.t>=Math.max(g.cutUntil,g.power.noticeUntil))
 fragment(zone,cutMission(g))
 const inventory=el('.hud-items'),key=g.levels.join(',')+'|'+g.reservedWeapon+'|'+Array.from(g.evolutions).join(',')+'|'+g.circuit.evo.size+'|'+g.links.revision+'|'+g.links.cores
 if(inventory.dataset.load!==key){
  fragment(el('[data-label="무기"]'),g.weekly?'<span>'+kitIcon(g.hero)+'<b>3</b></span><i>'+items[g.hero].name+'</i>':slots(g,0))
  fragment(el('[data-label="패시브"]'),g.weekly?'주간 서버 · 90초 생존':slots(g,6))
  inventory.dataset.load=key
 }
 const wait=g.signature.remaining(g)
 const active=g.t-g.signature.burstAt<.65,ready=!wait
 const special=el('.hud-special')
 if(active&&!special.classList.contains('active'))pop(special.querySelector('.ability'),1.2)
 special.classList.toggle('active',active)
 special.classList.toggle('ready',ready)
 special.style.setProperty('--charge',String(ready||active?1:Math.max(0,1-wait/g.circuit.pulseInterval)))
 write('.hud-special small',active?'발동!':ready?'준비 완료':wait.toFixed(1)+'초')
 write('output',diagnostics)
 if(document.querySelector('main>section')?.hasAttribute('hidden'))fieldHighlights(hud,g)
 const notice=g.until>g.t?g.notice:''
 const line=el('h3')
 const h=g.highlight
 if(h&&h.until>g.t){
  if(line.dataset.skill!==h.name){
   const evolved=h.second!==undefined,owner=fieldSkills[h.first].owner
   const debut=h.combo!==undefined&&g.discoveries.has(h.combo)
   const title=debut?'첫 진화':owner>=0&&!evolved?heroes[owner].name+' 전용 해금':evolved?'스킬 진화':'스킬 해금'
   line.classList.remove('opener')
   line.dataset.skill=h.name
   line.dataset.type=evolved?'evolve':'unlock'
   line.innerHTML=(h.combo!==undefined?fusionArt(h.combo):ability(h.first+12))+
    '<em>'+title+'</em><b>'+h.name+'</b>'
  }
  return
 }
 if(line.dataset.skill){
  delete line.dataset.skill;delete line.dataset.type;line.textContent=''
 }
 if(g.t<3&&notice===launchMessage(g)){
  if(!line.classList.contains('opener')){
   const h=heroes[g.hero]
   line.classList.add('opener')
   line.innerHTML='<img class="radio-portrait" alt="" src="'+portrait(g.hero)+'"><div class="radio-copy"><b>'+h.job+' '+h.name+'</b>'+h.line+'</div><small></small>'
   line.querySelector('small')!.textContent=notice
  }
 }else{
  line.classList.remove('opener')
  write('h3',notice)
 }
}
