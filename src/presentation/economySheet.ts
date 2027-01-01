import {lobbyIcon} from './lobbyArt'
import './economy.css'
export const num=(n:number)=>n.toLocaleString('ko-KR',{maximumFractionDigits:2})
export const span=(seconds:number)=>{
 const t=Math.max(0,Math.floor(seconds)),h=Math.floor(t/3600),m=Math.floor(t/60)%60
 return [h?h+'시간':'',m?m+'분':'',!h&&(!m||t%60)?t%60+'초':''].filter(Boolean).join(' ')
}
export function rewardText(t:Partial<Record<'gold'|'blue'|'red'|'items'|'scrolls'|'parts'|'tickets',number>>){
 return [t.gold?num(t.gold)+' G':'',t.blue?'다이아 '+num(t.blue):'',t.red?'레드 '+num(t.red):'',t.items?'장비 '+num(t.items):'',
  t.scrolls?'스크롤 '+num(t.scrolls):'',t.parts?'부품 '+num(t.parts):'',t.tickets?'유물 티켓 '+t.tickets:''].filter(Boolean).join(' · ')
}
export function openEconomy(title:string,kind:'shop'|'earn'|'train'){
 const dialog=document.createElement('dialog')
 dialog.id='economy-sheet'
 dialog.className='eco-sheet eco-'+kind
 dialog.setAttribute('aria-label',title)
 dialog.innerHTML='<header>'+lobbyIcon(kind==='train'?'cross':kind==='shop'?'bag':'coins')+'<b>'+title+'</b><button type="button" aria-label="닫기" autofocus>×</button></header><div class="eco-alert" role="status" hidden></div><div class="eco-body"></div>'
 const body=dialog.querySelector<HTMLElement>('.eco-body')!,status=dialog.querySelector<HTMLElement>('[role=status]')!
 const draw=(content:string,message='',y=0)=>{
  body.innerHTML=content
  body.scrollTop=y
  status.hidden=!message;status.textContent=message
 }
 dialog.querySelector('button')!.onclick=()=>dialog.close()
 dialog.onclose=()=>dialog.remove()
 dialog.onclick=e=>{if(e.target===dialog){
  const b=dialog.getBoundingClientRect()
  if(e.clientY<b.top||e.clientY>b.bottom||e.clientX<b.left||e.clientX>b.right)dialog.close()
 }}
 document.body.append(dialog);dialog.showModal()
 return {dialog,body,draw}
}
