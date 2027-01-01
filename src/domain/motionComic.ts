import episodes from '../data/motionComic.json'
import aftershow from '../data/aftershow.json'
import {chapters,chapterState,encoreChapters,reprise} from './concert'
import {rules} from './campaign'
import type {Profile} from '../meta'

export type ComicLine={who:string;line:string;cue?:string;music?:string;hold?:number}
export type ComicFrame=Omit<typeof episodes[number][number],'talk'>&{talk:ComicLine[];postcard?:string}
type WrittenScene=Omit<ComicFrame,'talk'>&{split?:number;talk:(ComicLine&{together?:string})[]}

// The last panel is the payoff. Neither it nor its text belongs in a preview.
// Both formats and the auto reader consume this same filtered script.
export function comicIssue(s:Profile,d:number,i:number){
 const end=chapters.length
 if(!Number.isInteger(i)||i< -1||i>end)return
 const opening=i<0,final=i===end
 const state=chapterState(s,d,Math.max(0,Math.min(i,end-1)))
 if(!opening&&(!state.started||final&&!state.done))return
 const full=opening||final||state.done
 const title=opening?'첫 공연이 매진됐다고?':final?'일곱 초 늦은 첫 곡':chapters[i].title
 const chapter=opening?'프롤로그':final?'에필로그':(i+1)+'장'
 const region=opening?'세 사람의 마지막 퇴근':final?'7번지 첫 라이브':rules.chapters[i][0]
 const frames:ComicFrame[]=[]
 // Gates follow exchanges in the script. A reveal never moves forward when
 // more dialogue is written, and an incomplete scene can't expose its ending.
 for(const [cut,scene] of (episodes[i+1] as WrittenScene[]).entries()){
  if(!full&&(cut===2||cut===1&&state.progress<5))break
  const stop=!full&&cut===1&&state.progress<15?scene.split:scene.talk.length
  const talk=scene.talk.slice(0,stop).map(speech=>{
   const {who,line,cue,together,music,hold}=speech
   return {who,line:full&&state.early&&together?together:line,cue,music,hold}
  })
  if(!talk.length)break
  frames.push({...scene,talk})
 }
 // At the final server the encore belongs AFTER the premiere.
 const bonus=final?encoreChapters.length-1:encoreChapters.indexOf(i)
 const extra=full&&d>0&&bonus>=0&&i!==end-1?aftershow[d]?.[bonus]:undefined
 if(extra)frames.push({...extra,postcard:reprise[d].title,fx:'signal',sfx:'',talk:extra.talk})
 const nextGate=full?'':(i+1)+'-'+(state.progress<5?5:state.progress<15?15:rules.length)
 let music='whisper'
 const beats=frames.flatMap((scene,k)=>{
  // Preserve each balloon's side when it moves up into the history row.
  let side=Number(!['키온','틴트'].includes(scene.talk[0].who))
  return scene.talk.map((line,j)=>{
   if(j&&line.who!==scene.talk[j-1].who)side=1-side
   music=line.music||music
   return {scene,k,line,j,music,side}
  })
 })
 const closing=full&&!opening&&!final?state.note||
  (d===0?chapters[i].join?.[+state.early]:undefined):undefined
 return {i,chapter,title,region,full,frames,beats,nextGate,closing}
}
export type ComicIssue=NonNullable<ReturnType<typeof comicIssue>>
