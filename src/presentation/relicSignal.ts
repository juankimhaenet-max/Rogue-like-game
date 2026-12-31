import type {Game} from '../game'
import {relicBand} from '../domain/relics'
import {exhibit} from './relicExhibit'

const callout:Record<string,string>={
 relicRecycle:'처치 회복',relicScan:'피해 차단',relicPen:'강제 치명타',
 relicCore:'위기 보호막',relicPrism:'물감 폭발',relicEcho:'공명 타격',
 relicPlayback:'배속 재생',relicRestore:'추억 복원',relicEncore:'보스 처형'
}

// This visual channel is separate from boss warnings, loot and mission text.
export function showRelicSignal(node:HTMLElement,g?:Game){
 const pulse=g?.circuit.relics.latest
 if(!pulse||!g||g.t-pulse.at>=1.08){
  if(node.hasAttribute('data-proc')){
   delete node.dataset.proc;node.style.removeProperty('--fx');node.hidden=true
  }
  return false
 }
 if(node.dataset.proc!==pulse.stat||node.hidden){
  const grade=relicBand(pulse.id)
  node.dataset.proc=pulse.stat
  node.style.setProperty('--fx',grade.color)
  node.innerHTML=exhibit(pulse.id)+'<b>'+grade.code+'</b>'+callout[pulse.stat]
  node.hidden=false
 }
 return true
}
