type Option='music'|'fx'
type SoundOptions={music:boolean,fx:boolean}
const key='nr-audio'
function read():SoundOptions{
 try{
  const s=JSON.parse(localStorage.getItem(key)||'null')
  return {music:s?.music!==false,fx:s?.fx!==false}
 }catch{return {music:true,fx:true}}
}
export const volume=read()
export const silent=()=>!volume.music&&!volume.fx
export function setSound(k:Option|'all'){
 if(k==='all')volume.music=volume.fx=silent()
 else volume[k]=!volume[k]
 try{localStorage.setItem(key,JSON.stringify(volume));return true}
 catch{return false}
}
export function soundPanel(){
 const controls=document.createElement('div')
 controls.className='sound-controls'
 const refresh=()=>{
  controls.querySelectorAll<HTMLButtonElement>('button').forEach(b=>{
   const k=b.dataset.sound as Option|'all',on=k==='all'?!silent():volume[k]
   const mixed=k==='all'&&volume.music!==volume.fx
   b.setAttribute('aria-pressed',mixed?'mixed':String(on))
   const title=k==='all'?'소리':k==='music'?'배경음':'효과음'
   b.setAttribute('aria-label',title+(on?' 끄기':' 켜기'))
   b.innerHTML=title+'<i>'+(mixed?'일부':on?'켬':'끔')+'</i>'
  })
 }
 for(const k of ['all','music','fx'] as const){
  const b=document.createElement('button')
  b.dataset.sound=k
  b.onclick=()=>{
   const saved=setSound(k)
   refresh()
   controls.querySelector('small')!.textContent=saved?'이 기기에 저장했어요.':'다음 접속 시 초기화돼요.'
  }
  controls.append(b)
 }
 const status=document.createElement('small')
 status.setAttribute('role','status')
 status.textContent='소리 설정은 이 기기에만 저장돼요.'
 controls.append(status);refresh()
 return controls
}
