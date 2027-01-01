import {checkIn,storyLine} from '../domain/concert'
import {cue} from './audio'
import {clearMoment} from './celebrations'
import {chatterRandom,makeDeck,voices} from '../domain/dialogue'
import {play} from './motion'

const preference='neonrush:mute-chatter'
let automatic=true
try{automatic=localStorage.getItem(preference)!=='1'}catch{}

export function dialogueControl(){
 const control=document.createElement('button')
 control.className='chat-option'
 control.setAttribute('aria-label','로비 자동 대사')
 control.setAttribute('aria-description','자동 대사를 꺼도 로비에서 대원을 누르면 한마디씩 들을 수 있어요.')
 const draw=()=>{
  control.setAttribute('aria-pressed',String(automatic))
  control.innerHTML='<span>로비 자동 대사<small>꺼도 대원을 누르면 대사가 나와요</small></span><i>'+(automatic?'켬':'끔')+'</i>'
 }
 control.onclick=()=>{
  automatic=!automatic
  try{localStorage.setItem(preference,automatic?'0':'1')}catch{}
  draw()
 }
 draw()
 return control
}

// The deck and quiet interval belong to the pilot, not to a short-lived menu.
// Only the foreground lobby advances them. No timers or player-save mutations.
const speakers=voices.map((voice,id)=>({voice,next:makeDeck(id),wait:2.4+chatterRandom()}))
const aired=new WeakMap<Profile,string>()
const heard=new WeakMap<Profile,string>()
import type {Profile} from '../meta'

// Keep sentences (then comma-separated phrases) intact. At 320px the unlabelled
// bubble has just over 14em per row. Longer thoughts use normal word wrapping.
function setLine(copy:HTMLElement,line:string,incoming:boolean){
 const stop=line.search(/[.!?…] /)
 const end=(stop>=0?stop:line.indexOf(', '))+1
 const parts=[line.slice(0,end),line.slice(end+1)]
 const fits=(part:string)=>part.length-(part.split(' ').length-1)*.7<=14
 if(incoming||end<4||!parts.every(fits)){
  copy.textContent=line
  return
 }
 const [first,second]=parts.map(part=>{
  const phrase=document.createElement('span')
  phrase.textContent=part
  return phrase
 })
 copy.replaceChildren(first,' ',second)
}

export function mountDialogue(panel:HTMLElement,id:number,s?:Profile){
 const speaker=speakers[id]
 const street=panel.querySelector<HTMLElement>('.city-run')!
 const actor=street.querySelector<HTMLElement>('.pilot-unit')!
 const talk=document.createElement('button')
 talk.type='button'
 talk.className='pilot-talk'
 talk.setAttribute('aria-label',speaker.voice.name+'에게 말 걸기')
 talk.title='누르면 다른 이야기를 해요'
 const bubble=document.createElement('div')
 bubble.className='pilot-bubble'
 bubble.dataset.pilot=String(id)
 bubble.hidden=true
 bubble.id='lobby-dialogue'
 bubble.setAttribute('aria-atomic','true')
 const byline=document.createElement('b'),copy=document.createElement('span')
 byline.className='radio-name';copy.className='pilot-line'
 bubble.append(byline,copy)
 actor.append(talk)
 street.append(bubble)
 let hold=0,animation:Animation|undefined
 let answer:{pilot:number,line:string}|undefined
 function say(manual:boolean){
  const radio=s&&!manual?checkIn(s):undefined
  const point=radio?[id,radio.visit,+!!s?.run.stuck].join('/'):''
  const story=s&&radio&&point!==aired.get(s)
  let who=id,line:string
  if(answer&&!manual){
   who=answer.pilot;line=answer.line;answer=undefined
  }else if(s&&radio?.question&&heard.get(s)!==radio.key){
   heard.set(s,radio.key)
   aired.set(s,point)
   who=radio.question.pilot;line=radio.question.line;answer=radio.answer
   cue('key',.16,.2,1.2)
  }else{
   answer=undefined
   line=story?storyLine(s):speaker.next()
   if(story)aired.set(s,point)
  }
  bubble.setAttribute('aria-live',manual?'polite':'off')
  bubble.dataset.pilot=String(who)
  bubble.classList.toggle('incoming',who!==id)
  byline.textContent=who===id?'':voices[who].name+' '
  setLine(copy,line,who!==id)
  bubble.hidden=false
  talk.setAttribute('aria-describedby',bubble.id)
  hold=answer?3.6+line.length*.045:4.9+line.length*.05
  speaker.wait=answer?hold+.25:hold+12+chatterRandom()*8
  animation?.cancel()
  animation=play(bubble,[
   {opacity:.35,scale:'.94'},
   {opacity:1,scale:'1'}
  ],210)
 }
 talk.onclick=()=>{
  clearMoment()
  street.querySelector('.away-rewards')?.remove()
  say(true)
 }
 return (dt:number)=>{
  // A large celebration pauses both ends of the conversation. Leave enough
  // time to finish reading a line even if only its final instant was hidden.
  if((hold>0||speaker.wait<=dt)&&street.querySelector('.rush-award:not(.beside-dialogue),.away-rewards')){
   if(hold>0&&hold<2.25){
    speaker.wait+=2.25-hold
    hold=2.25
   }
   return
  }
  speaker.wait=Math.max(0,speaker.wait-dt)
  if(hold>0){
   hold-=dt
   if(hold<=0){
    bubble.hidden=true
    talk.removeAttribute('aria-describedby')
   }
  }
  if(automatic&&speaker.wait===0)say(false)
 }
}
