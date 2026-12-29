import {ability} from '../ability'
import {items,type Game} from '../game'
import {icon} from '../lobby'
import {colors,heroes} from '../meta'
import {RUN_LIMIT_SECONDS,WAVE_SECONDS} from '../run'
import weapons from '../data/weapons.json'
import recipes from '../data/evolutions.json'
import {castLabel} from './bossUI'
import {cutMeter,cutMission,launchMessage} from './powerUI'

export const clock=(t:number)=>[Math.floor(t/60),Math.floor(t%60)].map(v=>String(v).padStart(2,'0')).join(':')
export const face=(id:number)=>'<div class="crew-frame" data-pilot="'+id+'" aria-hidden="true"></div>'
export function sortieHeader(g:Game,title:string,subtitle:string){
 const pilot=heroes[g.hero]
 return '<div class="sortie-banner" data-pilot="'+g.hero+'">'+face(g.hero)+'<div><small>'+subtitle+'</small><h2>'+title+'</h2></div></div>'+
 '<div class="sortie-numbers"><div>'+pilot.name+' <b>Lv.'+g.lv+'</b></div><div>시간 <b>'+clock(g.t)+'</b></div><div>처치 <b>'+g.kills+'</b></div></div>'
}

function slots(g:Game,start:number){
 const row=g.levels.slice(start,start+6).map((value,idx)=>{
  if(!value)return ''
  const i=start+idx,evolved=g.evolutions.has(i)
  const name=evolved?recipes[i].name:items[i].name
  const tint=start?'#5ce2ef':colors[weapons[i].rarity]
  return '<span style="--edge:'+tint+'" title="'+name+'">'+ability(i,evolved)+'<b>'+(evolved?'★':value)+'</b></span>'
 }).filter(Boolean)
 return row.join('')+'<span aria-hidden="true"></span>'.repeat(6-row.length)
}

// Keep the artwork, status bars and inventory mounted while the simulation is running.
function mount(hud:HTMLElement,g:Game){
 const pilot=heroes[g.hero]
 hud.dataset.pilot=String(g.hero)
 hud.innerHTML=`<div class="hud-status">
   <div class="hud-face">${face(g.hero)}<b></b></div>
   <div class="hud-bars"><label><b></b><progress class="health" aria-label="체력"></progress></label>
    <label><b></b><progress aria-label="경험치"></progress></label></div>
   <div class="hud-supply"></div><em hidden></em>
  </div>
  <div class="hud-clock"><small></small><b></b></div>
  <div class="hud-score"><b>${icon('coin')}<i></i></b><small></small></div>
  <div class="hud-boss" hidden><strong></strong><progress aria-label="보스 체력"></progress></div>
  <div class="hud-warning"></div>
  <div class="hud-zone" data-hero="${g.hero}" data-chapter="${g.mission.chapter}"></div>
  <div class="hud-items">
   <div data-label="무기"></div><div data-label="패시브"></div>
   <div class="hud-special" aria-label="${pilot.name} 전용기">
    <div>${ability(g.hero)}</div><b>${pilot.skill}</b><small></small>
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
 if(el.max!==max)el.max=max
 if(el.value!==value)el.value=Math.max(0,value)
}
export function updateHud(hud:HTMLElement,g:Game,diagnostics:string){
 if(!hud.firstElementChild)mount(hud,g)
 const el=(s:string)=>hud.querySelector<HTMLElement>(s)!
 const write=(s:string,v:string)=>{
  const node=el(s)
  if(node.textContent!==v)node.textContent=v
 }
 const bar=(s:string)=>hud.querySelector<HTMLProgressElement>(s)!
 write('.hud-face b','Lv.'+g.lv)
 write('.hud-bars label:first-child b',Math.ceil(Math.max(0,g.hp))+' / '+Math.ceil(g.max))
 write('.hud-bars label:last-child b','다음 '+(g.lv%2?'무기':'스킬'))
 meter(bar('.health'),g.hp,g.max)
 meter(bar('.hud-bars label:last-child progress'),g.xp,g.need)
 const shield=el('.hud-status em')
 shield.hidden=!g.circuit.shield
 if(!shield.hidden)write('.hud-status em','방어 '+Math.ceil(g.circuit.shield))
 fragment(el('.hud-supply'),cutMeter(g))
 const final=g.t>=30*WAVE_SECONDS,boss=g.boss
 write('.hud-clock small',final?'최종 보스':'웨이브 '+(1+Math.floor(g.t/WAVE_SECONDS))+'/30')
 write('.hud-clock b',clock(Math.max(0,Math.ceil((final?RUN_LIMIT_SECONDS:30*WAVE_SECONDS)-g.t))))
 write('.hud-score i',g.gold.toLocaleString('ko-KR'))
 write('.hud-score small',g.kills.toLocaleString('ko-KR')+' 처치')
 el('.hud-boss').hidden=!boss
 if(boss){
  write('.hud-boss strong',g.foeName(boss.id))
  meter(bar('.hud-boss progress'),boss.hp,boss.max)
 }
 fragment(el('.hud-warning'),castLabel(boss?.guardian?.cast,g.t))
 const zone=el('.hud-zone')
 zone.classList.toggle('boss-hint',!!boss&&!g.relay)
 fragment(zone,cutMission(g))
 const inventory=el('.hud-items'),key=g.levels.join(',')+'|'+Array.from(g.evolutions).join(',')
 if(inventory.dataset.load!==key){
  fragment(el('[data-label="무기"]'),slots(g,0))
  fragment(el('[data-label="패시브"]'),slots(g,6))
  inventory.dataset.load=key
 }
 const wait=g.signature.remaining(g)
 const active=g.t-g.signature.burstAt<.65,ready=!wait
 const special=el('.hud-special')
 special.classList.toggle('active',active)
 special.classList.toggle('ready',ready)
 special.style.setProperty('--charge',String(ready||active?1:Math.max(0,1-wait/g.circuit.pulseInterval)))
 write('.hud-special small',active?'발동!':ready?'준비 완료':wait.toFixed(1)+'초')
 write('output',diagnostics)
 const notice=g.until>g.t?g.notice:''
 const line=el('h3')
 if(g.t<3&&notice===launchMessage(g)){
  if(!line.classList.contains('opener')){
   const h=heroes[g.hero]
   line.classList.add('opener')
   line.innerHTML='<div><b>'+h.job+' '+h.name+'</b>'+h.line+'</div><small></small>'
   line.querySelector('small')!.textContent=notice
  }
 }else{
  line.classList.remove('opener')
  write('h3',notice)
 }
}
