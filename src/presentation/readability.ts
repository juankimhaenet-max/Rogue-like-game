// Device-only accessibility options. Never merge these into a player's progress.
const key='nr-readability'
const labels={
 large:'전투·이야기 큰 글자',
 simple:'로비 피해 숫자 간소화',
 marks:'보스 위험 구역 빗금'
}
type Flag=keyof typeof labels
export const readability={large:false,simple:false,marks:false}
const flags=Object.keys(labels) as Flag[]
function apply(){
 if(typeof document!=='undefined')document.documentElement.toggleAttribute('data-large-copy',readability.large)
}
try{
 const options=JSON.parse(localStorage.getItem(key)||'null')
 for(const flag of flags)readability[flag]=options?.[flag]===true
}catch{ /* Private storage may be unavailable. */ }
apply()

export function displayOptions(){
 const root=document.createElement('div')
 root.className='display-options'
 root.setAttribute('role','group')
 root.setAttribute('aria-label','화면 표시')
 const status=document.createElement('small')
 status.setAttribute('role','status')
 for(const flag of flags){
  const button=document.createElement('button')
  button.type='button'
  button.dataset.option=flag
  button.setAttribute('aria-label',labels[flag])
  const draw=()=>{
   button.setAttribute('aria-pressed',String(readability[flag]))
   button.innerHTML=labels[flag]+'<i>'+ (readability[flag]?'켬':'끔')+'</i>'
  }
  button.onclick=()=>{
   readability[flag]=!readability[flag]
   draw();apply()
   try{localStorage.setItem(key,JSON.stringify(readability));status.textContent=''}
   catch{status.textContent='이 기기에서 이번 접속 동안만 유지됩니다.'}
  }
  draw()
  root.append(button)
 }
 root.append(status)
 return root
}
