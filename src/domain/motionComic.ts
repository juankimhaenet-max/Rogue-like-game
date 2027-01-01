import episodes from '../data/motionComic.json'
import {chapters,chapterState} from './concert'
import {rules} from './campaign'
import type {Profile} from '../meta'

export type ComicFrame=typeof episodes[number][number]
export type ComicLine=ComicFrame['talk'][number]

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
 const limit=full?9:state.progress>=15?6:state.progress>=5?4:3
 let count=0
 const frames:ComicFrame[]=[]
 for(const scene of episodes[i+1]){
  const talk=scene.talk.slice(0,limit-count)
  if(!talk.length)break
  count+=talk.length
  frames.push({...scene,talk})
 }
 // If the ally came from a draw, acknowledge their presence in the scene.
 if(full&&i===4&&state.early)frames[2].talk[2]={who:'틴트',line:'여기까지 같이 왔잖아. 이번엔 내가 앞장설게. 물감 튄다!'}
 if(full&&i===9&&state.early)frames[1].talk[2]={who:'리프',line:'같이 여기까지 와 놓고, 내 첫 음을 저 녀석한테 맡길 거야?'}
 const nextGate=full?'':(i+1)+'-'+(state.progress<5?5:state.progress<15?15:rules.length)
 const beats=frames.flatMap((scene,k)=>scene.talk.map((line,j)=>({scene,k,line,j})))
 const closing=full&&!opening&&!final?state.note||
  (d===0?chapters[i].join?.[+state.early]:undefined):undefined
 return {i,chapter,title,region,full,frames,beats,nextGate,closing}
}
export type ComicIssue=NonNullable<ReturnType<typeof comicIssue>>
