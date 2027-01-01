import {lively,play,pop} from './motion'
import {lobbyIcon} from './lobbyArt'
import './celebrations.css'
import {awardSound} from './audio'

// An award is a visual receipt. It can never apply a reward or delay a game action.
export type Moment={
 key:string
 title:string
 detail?:string
 art?:string
 tone?:string
 size?:0|1|2
 area?:'menu'|'street'|'fight'|'results'|'sheet'
}
const wing='<svg viewBox="0 0 116 82" class="rush-wing" aria-hidden="true"><path d="M112 25L3 3 30 32 15 32 51 56 33 59 83 78 111 68Z" fill="var(--sun)" stroke="#191039" stroke-width="6" stroke-linejoin="round"/><path fill="#fff9c9" d="M13 9L96 27 27 23ZM27 37L86 48 42 48ZM49 62L91 66 74 71Z"/><path fill="#42155b" opacity=".58" d="M32 30L104 40 47 37ZM54 55L96 56 68 60Z"/></svg>'
const rays='<div class="rush-rays"></div><div class="rush-ring"></div>'
const chevron='<svg viewBox="0 0 48 20" class="rush-notch" aria-hidden="true"><path d="m4 3 20 9 20-9-5 9-15 6-15-6Z" fill="#fff9c1"/><path d="M0 0L24 7 48 0 24 12Z" fill="var(--sun)"/></svg>'
export const honey='#ffce39',aquaSky='#57f5ff',blossom='#ff79ce',leaf='#66ffbb'
const palette=[honey,'#fffdd3',aquaSky,blossom,'#99ff5c']
type Live={root:HTMLElement,scope:Element,release:()=>void,size:number,at:number}
let active:Live|undefined

export function clearMoment(changed=false){
 if(!active)return
 if(changed&&active.scope.isConnected&&active.scope===scope())return
 active.release()
}
function scope(){
 const scene=document.querySelector<HTMLElement>('main>section')!
 return scene.hidden?document.querySelector('#hud')!:scene.firstElementChild||scene
}

function confetti(root:HTMLElement,tier:number,compact:boolean){
 const total=compact?8+tier*5:12+tier*6
 for(let i=0;i<total;i++){
  const dot=document.createElement('span'),side=i%2?1:-1
  const seed=(i*.61803398875)%1,delay=26*(i%5)+(tier===2?75:8)
  const angle=(.04+seed*.93)*Math.PI
  const dx=side*(11+35*Math.sin(angle)),dy=-Math.cos(angle)*(compact?25:38)
  const spin=(210+245*seed)*side
  dot.className='rush-bit '+(i%3===0?'twinkle':i%3===1?'ticket':'cube')
  dot.style.backgroundColor=i%4?palette[i%palette.length]:'var(--sun)'
  root.append(dot)
  play(dot,[
   {opacity:0,transform:'translate('+side*5+'cqw,1cqw) rotate(0deg) scale(.3)'},
   {opacity:1,offset:.16},
   {opacity:.98,transform:'translate('+dx*.85+'cqw,'+(dy-5)+'cqw) rotate('+spin*.61+'deg) scale(1)',offset:.46},
   {opacity:.83,offset:.75},
   {opacity:0,transform:'translate('+dx+'cqw,'+(dy+(compact?5:13)+i%6)+'cqw) rotate('+spin+'deg) scale(.42)'}
  ],(compact?680:850)+i%4*69,delay,'cubic-bezier(.19,.54,.5,1)')
 }
}
export function rewardMoment(options:Moment){
 const {area='menu',size=1,art=lobbyIcon('cup'),tone=honey,title,detail='',key}=options
 if(!title)return
 awardSound(key,size)
 if(!lively())return
 const main=document.querySelector('main')!,scene=scope()
 const host=area==='street'?main.querySelector('.city-run'):area==='sheet'?document.body:main
 if(!host||!scene)return
 const now=performance.now()
 if(active&&active.scope===scene&&now-active.at<760&&active.size>size)return
 active?.release()
 const compact=area==='fight'||area==='street'
 const duration=(compact?1110:1260)+size*220
 const root=document.createElement('div')
 root.setAttribute('aria-hidden','true')
 root.className='rush-award'
 root.dataset.area=area;root.dataset.award=key;root.dataset.size=String(size)
 root.style.setProperty('--sun',tone)
 // Pick a position once. A toast must not jump across the lane when a line ends.
 const beside=area==='street'&&size===0&&!!host.querySelector('.pilot-bubble:not([hidden])')
 const lines=`<div class="rush-lines"><b></b>${detail?'<small></small>':''}</div>`
 const label=title.length>13?'sm':title.length>9?'md':'lg'
 if(beside)root.classList.add('beside-dialogue')
 root.innerHTML=beside?lines:`<div class="rush-focus">${rays}
  <div class="rush-banner" data-label="${label}">
   ${wing}${wing}
   <div class="rush-face">${art}</div>
   ${lines}
   ${chevron}
  </div></div>`
 const find=(q:string)=>root.querySelector<HTMLElement>(q)!
 find('.rush-lines b').textContent=title
 if(detail)find('.rush-lines small').textContent=detail
 host.append(root)
 const owner=area==='sheet'?Array.from(document.querySelectorAll('dialog[open]')).at(-1):undefined
 const release=()=>{
  if(active?.root!==root)return
  active=undefined;clearTimeout(timer)
  owner?.removeEventListener('close',release)
  root.getAnimations?.({subtree:true}).forEach(a=>a.cancel())
  root.remove()
 }
 const timer=window.setTimeout(release,duration+100)
 active={root,release,scope:scene,size,at:now}
 owner?.addEventListener('close',release,{once:true})
 const fade=play(root,[{opacity:1},{opacity:1,offset:.8},{opacity:0}],duration,0,'linear')
 if(fade){fade.onfinish=release;fade.oncancel=release}
 if(beside){
  play(root,[{translate:'8px 0'},{translate:'0 0'}],165)
  return
 }
 const box=find('.rush-banner')
 play(box,[
  {opacity:0,transform:'translateY(14px) scale(.45) rotate(-6deg)'},
  {opacity:1,transform:'translateY(-2px) scale(1.09) rotate(-1deg)',offset:.19},
  {opacity:1,transform:'scale(.98) rotate(.3deg)',offset:.32},
  {opacity:1,transform:'scale(1)',offset:.48},
  {opacity:1,transform:'scale(1)',offset:.83},
  {opacity:0,transform:'translateY(-9px) scale(.97)'}
 ],duration,0,'linear')
 play(find('.rush-ring'),[{opacity:.9,scale:'.1'},{opacity:.65,offset:.43},{opacity:0,scale:'1.3'}],530,0)
 play(find('.rush-rays'),[{opacity:0,rotate:'-25deg',scale:'.3'},{opacity:.84,scale:'1.06',offset:.25},{opacity:.2,rotate:'30deg',scale:'1'}],duration,0,'ease-out')
 play(find('.rush-face'),[{rotate:'-17deg',scale:'.35'},{rotate:'8deg',scale:'1.17',offset:.54},{rotate:'0deg',scale:'1'}],410,12)
 if(detail)play(find('.rush-lines small'),[{opacity:0,translate:'0 7px'},{opacity:1,translate:'none'}],240,116)
 confetti(find('.rush-focus'),size,compact)
}

// Animate the existing counter without replacing its text or altering its value.
export function prizePulse(node:Element|null,delay=0){
 if(!lively()||!node)return
 pop(node,1.11,delay)
 play(node,[{filter:'none'},{filter:'brightness(1.7) saturate(1.5)',offset:.36},{filter:'none'}],410,delay)
}
