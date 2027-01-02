import type {Profile} from '../meta'
import {readyPass} from '../application/betaShop'
import {recommendedGear} from '../domain/autoEquip'
import './actionDots.css'

// A dot describes an available action. Opening the page never consumes it.
export function dot(button:HTMLElement,message:string|false){
 if(message){
  if(button.dataset.notice===message)return
  button.dataset.notice=message
  button.setAttribute('aria-description',message)
 }else if(button.hasAttribute('data-notice')){
  delete button.dataset.notice
  button.removeAttribute('aria-description')
 }
}

export function lobbyDots(dock:HTMLElement,s:Profile){
 const key=(i:number)=>dock.querySelector<HTMLElement>('[data-menu="'+i+'"]')!
 const goals=key(1),gear=key(2),shop=key(6)
 const fresh=s.draws.unread.shared.length+s.draws.unread.skill.length
 dot(key(4),fresh>0&&'새로 뽑은 스킬 '+fresh+'종')
 let inventory=-1
 return (available:boolean)=>{
  dot(goals,available&&'받을 업적 보상 있음')
  dot(shop,readyPass(s)&&'받을 러시 패스 보상 있음')
  // Each lobby visit gets a new snapshot. During idle hunting only loot
  // changes the bag, so never scan the whole inventory on an animation frame.
  if(inventory===s.next)return
  inventory=s.next
  const {gain}=recommendedGear(s,s.run.pilot)
  dot(gear,gain>0&&'자동 장착 시 기본 전투력 +'+gain.toLocaleString('ko-KR'))
 }
}
