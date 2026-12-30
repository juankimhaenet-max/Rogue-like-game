// Motion is presentation-only. A game action never waits for a transition.
const preference='neonrush:quiet-ui'
const media=matchMedia('(prefers-reduced-motion: reduce)')
const root=document.documentElement
let quiet=false
try{quiet=localStorage.getItem(preference)==='1'}catch{}
export const lively=()=>!quiet&&!media.matches&&!document.hidden
const playing=new Set<Animation>()
function sync(){
 const reduced=quiet||media.matches
 root.dataset.rushMotion=reduced?'quiet':'full'
 if(reduced)for(const animation of playing)animation.cancel()
 document.querySelectorAll('.effect-option,.cast-preview').forEach(node=>node.dispatchEvent(new Event('rushmotionchange')))
}
sync()
media.addEventListener('change',sync)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)for(const animation of playing)animation.cancel()
})

export function motionControl(){
 const control=document.createElement('button')
 control.className='effect-option'
 const draw=()=>{
  control.setAttribute('aria-pressed',String(quiet||media.matches))
  control.textContent='메뉴 연출 줄이기'
  const state=document.createElement('i')
  state.textContent=media.matches?'기기 설정':quiet?'켬':'끔'
  control.append(state)
  control.disabled=media.matches
 }
 control.onclick=()=>{
  quiet=!quiet
  try{localStorage.setItem(preference,quiet?'1':'0')}catch{}
  sync()
 }
 control.addEventListener('rushmotionchange',draw)
 draw()
 return control
}

const out='cubic-bezier(.16,.8,.25,1)'
export function play(el:Element|null,frames:Keyframe[],duration:number,delay=0,easing=out){
 if(!lively()||!el?.isConnected||!el.animate)return
 const a=el.animate(frames,{duration,delay,easing,fill:delay?'backwards':'none'})
 playing.add(a)
 const release=()=>playing.delete(a)
 a.addEventListener('finish',release,{once:true})
 a.addEventListener('cancel',release,{once:true})
 return a
}
export function pop(node:Element|null,amount=1.15,delay=0){
 return play(node,[{scale:'.91'},{scale:String(amount),offset:.38},{scale:'.98',offset:.76},{scale:'1'}],335,delay,'ease-out')
}
