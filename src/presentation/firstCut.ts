import type {Profile} from '../meta'
import type {Game} from '../game'
import {bossMaxHp,encounter} from '../domain/encounter'
import {sector} from '../domain/campaign'
import {targetFor,storedCuts,targetName,perCut,reducedHp} from '../domain/outage'
import {grid} from '../domain/powerGrid'
import {guardian} from './guardians'
import {stationArt} from './gridArt'
import './firstCut.css'

const hp=(base:number,count:number)=>reducedHp(base,count).toLocaleString('ko-KR')
export function firstSetback(s:Profile){
 if(s.cutGuide||s.run.outage||Object.values(s.journey.chapters).some(m=>m.cuts))return
 const f=encounter(s)
 if(!f?.stage.boss||!f.lastFailure||f.retry>2.45)return
 const aim=targetFor(s.run)
 if(!aim||aim.boss!==s.run.cleared+1)return
 return {f,aim}
}

// A real frontier defeat is the only trigger. Map replays and ordinary mobs never prompt.
export function offerCut(s:Profile,persist:()=>unknown,play:()=>void){
 const loss=firstSetback(s)
 if(!loss||document.querySelector('dialog[open]'))return
 const {f,aim}=loss,{chapter,story}=f.stage
 const station=grid.stations[chapter]
 const dialog=document.createElement('dialog')
 dialog.className='cut-lesson'
 dialog.setAttribute('aria-labelledby','lesson-title')
 dialog.innerHTML=`<div class="lesson-head"><small>로비 보스 ${targetName(aim)} · ${f.lastFailure==='time'?'시간 초과':'체력 소진'}</small>
 <h2 id="lesson-title">보스의 전원을 끊어 봐!</h2>
 <div class="cut-scene"><figure>${stationArt(chapter)}</figure><i></i>${guardian(chapter)}</div>
 <strong>${story[1]} <em>최대 HP −${perCut}%</em></strong></div>
 <p>전투 시작 ${grid.times[0]}초 뒤 <b>${station.name}</b>가 켜져요.<br>첫 목표 · ${station.hint}</p>
 <button type="button" data-accept>첫 전원 끊으러 가기</button>
 <button type="button" data-skip>건너뛰고 로비 재도전</button>`
 document.querySelector('main')!.append(dialog)
 dialog.addEventListener('close',()=>dialog.remove(),{once:true})
 dialog.querySelector('button[data-accept]')!.addEventListener('click',()=>{
  if(!dialog.open)return
  dialog.close()
  play()
 })
 dialog.querySelector('button[data-skip]')!.addEventListener('click',()=>dialog.close())
 dialog.showModal()
 s.cutGuide=true
 persist()
}

export function guideMission(g:Game){
 if(!g.guided||g.relayCount||g.t>=grid.times[0]-grid.preview||g.boss)return ''
 const left=Math.ceil(grid.times[0]-g.t)
 return `<div class="grid-guide first-plug"><figure class="crew-frame" data-pilot="0"></figure>
 <div><strong>${g.station.name}</strong><b>가동 ${left}초 전</b><span>${g.t<15?'키온  ·  드래그로 이동해 보석을 모아!':g.t<27?'노란 화살표가 뜨면 전원으로 이동해!':g.station.hint}</span></div>${stationArt(g.mission.chapter)}</div>`
}

export function showWeakened(panel:HTMLElement,g:Game){
 const r=g.circuit.profile.run,target=g.powerTarget
 const count=storedCuts(r,target)
 if(!target||count<=g.previousCuts||targetFor(r)?.boss!==target.boss)return
 const stage=sector({...r,cleared:target.boss-1}),base=bossMaxHp(stage)
 const card=document.createElement('div')
 card.className='cut-compare'
 card.setAttribute('role','status')
 card.style.setProperty('--before',(100-g.previousCuts*perCut)+'%')
 card.style.setProperty('--after',(100-count*perCut)+'%')
 card.innerHTML=`${guardian(stage.chapter)}<div><b>${targetName(target)} 보스 최대 HP <em>−${count*perCut}%</em></b>
 <div><i></i></div><span>${hp(base,g.previousCuts)} → ${hp(base,count)}</span></div>`
 panel.querySelector('.city-run')?.append(card)
 setTimeout(()=>card.remove(),2600)
}
