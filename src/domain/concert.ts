import radio from '../data/radio.json'
import story from '../data/concert.json'
import {rules,endStage,difficulties,clearedAt,sector} from './campaign'
import type {Profile} from '../meta'

export const {chapters,acts,reprise,voices}=story
export const encoreChapters=[2,5,8,9]
export const emptyAlbum=()=>({intro:false,early:0,read:0})
export function restoreAlbum(value:Partial<ReturnType<typeof emptyAlbum>>|undefined,legacy:boolean){
 // Progress itself grants all previous chapters. No rewards live in the reader.
 const valid=(n:unknown,max:number)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0&&n<=max?n:0
 return {intro:legacy||value?.intro===true,early:valid(value?.early,3),read:valid(value?.read,difficulties.length*chapters.length)}
}
export function chapterState(s:Profile,d:number,c:number){
 const count=clearedAt(s.run,d),base=c*rules.length
 const started=count>=base&&(d===0||s.run.best>=d*endStage)
 const progress=Math.min(rules.length,Math.max(0,count-base))
 const archive=s.journey.chapters[d*chapters.length+c]
 const cuts=archive?.cuts??0,done=progress===rules.length
 const branch=c===4?1:c===9?2:0
 const early=!!branch&&!!(s.album.early&branch)
 const bonus=encoreChapters.indexOf(c)
 const note=done&&d>0&&bonus>=0?reprise[d]?.entries[bonus]:''
 return {started,progress,cuts,done,early,note}
}
export function recordDebut(s:Profile,priorMember:number){
 if(priorMember===1||priorMember===2)s.album.early|=priorMember
}
export const latestChapter=(s:Profile)=>Math.floor(s.run.best/rules.length)
export function streetSignal(s:Profile){
 const {n,chapter:c}=sector(s.run),d=s.run.difficulty
 const current=chapterState(s,d,c)
 const last=latestChapter(s)
 // The milestone is a link, never a blocking stop during automatic play.
 const fresh=last>s.album.read
 const id=fresh?(last-1)%chapters.length:c
 const diff=fresh?Math.floor((last-1)/chapters.length):d
 const data=chapters[id]
 const text=fresh?data.post:current.done?data.loot:current.progress>=15?data.beats[1]:current.progress>=5?data.beats[0]:data.hint
 return {id,diff,text,fresh,current:c,lit:current.done||fresh,recovered:fresh?id:c,part:n}
}
export function storyLine(s:Profile){
 const {chapter,part}=sector(s.run)
 const c=chapters[chapter],h=s.run.pilot
 if(s.run.stuck)return c.retry
 if(s.run.best>=endStage)return c.encore[h]
 // The speaker is always the runner on screen, never a boss or narrator.
 if(part===1||chapter>0)return c.radio[h]
 return voices[h][1]
}

// Follow the current part, not a higher record from an earlier climb.
export function checkIn(s:Profile){
 const {chapter,part}=sector(s.run)
 const gate=part>15?2:part>5?1:0
 const visit=[s.run.difficulty,chapter].join('/'),key=visit+'/'+gate
 const exchange=gate&&!s.run.stuck&&s.run.best<endStage?radio[chapter]?.[gate-1]:undefined
 if(!exchange)return {key,visit}
 const {from,ask,reply}=exchange
 const to=s.run.pilot!==from?s.run.pilot:from===0?2:0
 return {key,visit,question:{pilot:from,line:ask},answer:{pilot:to,line:reply}}
}
