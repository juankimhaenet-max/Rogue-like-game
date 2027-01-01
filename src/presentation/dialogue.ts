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
  bubble.textContent=who===id?line:voices[who].name+'  ·  '+line
  bubble.hidden=false
  talk.setAttribute('aria-describedby',bubble.id)
  hold=answer?3.6+line.length*.045:4.9+line.length*.05
  speaker.wait=answer?hold+.25:hold+12+chatterRandom()*8
  animation?.cancel()
  animation=play(bubble,[
   {opacity:.6,scale:'.95',translate:'0 2px'},
   {opacity:1,scale:'1.015',translate:'0 0',offset:.65},
   {scale:'1',translate:'0 0'}
  ],210)
 }
 talk.onclick=()=>{clearMoment();say(true)}
 return (dt:number,notice:boolean)=>{
  speaker.wait=Math.max(0,speaker.wait-dt)
  if(hold>0){
   hold-=dt
   if(hold<=0){
    bubble.hidden=true
    talk.removeAttribute('aria-describedby')
   }
  }
  if(automatic&&!notice&&speaker.wait===0)say(false)
 }
}
