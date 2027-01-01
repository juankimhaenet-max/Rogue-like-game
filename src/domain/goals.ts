import {huntGoal} from './hunt'
import {dayKey,recordedDay,validTime} from './growth'
import {goldPerMinute} from './income'
import {level,difficulties,endStage,rules} from './campaign'
import type {Profile} from '../meta'

export const freshGoals=()=>({day:'',daily:[] as number[],claimed:[] as number[],auto:0,time:0,kills:0,total:0,record:0})
export function recordBattle(s:Profile,kills:number,seconds?:number){
 const g=s.goals,day=dayKey()
 if(!validTime(s)||recordedDay(g.day)>day){g.total+=kills;if(seconds!==undefined)g.record=Math.max(g.record,kills);return}
 if(day!==recordedDay(g.day))Object.assign(g,{day,daily:[],auto:0,time:0,kills:0})
 if(seconds===undefined)g.auto+=kills
 else {g.time+=seconds;g.record=Math.max(g.record,kills)}
 g.kills+=kills
 g.total+=kills
}
export const groups=['일일','누적','돌파','처치','수집']
export function goals(s:Profile){
 const g=s.goals,day=dayKey(),today=recordedDay(g.day)===day,active=validTime(s)&&recordedDay(g.day)<=day
 const per=goldPerMinute(s),timeValue=(_:Profile,t:number)=>Math.floor(per*t/60)
 const seen=new Set(s.seen).size
 const tasks:{id:number,group:number,name:string,value:number,target:number,gold:number,blue:number,red:number,boxes:number,paid:boolean,ready:boolean}[]=[]
 function add(id:number,group:number,name:string,value:number,target:number,gold=0,blue=0,red=0,boxes=0){
  const paid=id<4?s.ach.includes(id):group===0?(id===13?recordedDay(s.free)>=day:today&&g.daily.includes(id)):g.claimed.includes(id)
  value=paid?target:Math.min(target,Math.floor(value))
  if(group===0&&gold)gold=Math.max(gold,timeValue(s,id===10?240:360))
  tasks.push({id,group,name,value,target,gold,blue,red,boxes,paid,ready:!paid&&value>=target&&(group!==0||active)})
 }
 add(10,0,'로비 사냥 20마리 처치',today?g.auto:0,20,100)
 add(11,0,'전투 누적 60초 생존',today?g.time:0,60,0,4)
 add(12,0,'모든 전투 200마리 처치',today?g.kills:0,200,150,2)
 add(13,0,'일일 임무 모두 달성',tasks.filter(t=>t.value>=t.target).length,3,0,6,2,3)
 add(2,1,'한 판에 2분 생존',s.best,120,0,0,1,3)
 add(3,1,'최종 보스 첫 승리',s.wins,1,0,0,1,3)
 ;[5,30,120,600].forEach((n,i)=>add(20+i,1,'전투 누적 '+n+'분',s.seconds/60,n,200*(i+1),5*(i+1)))
 ;[1,5,15,30,60,90,120,150,180,210,240,270,300].forEach((n,i)=>add(30+i,2,n%30?n+'구역 돌파':n/30+'장 해방',s.run.best,n,100*(i+1),3,i<3?0:2))
 // The permanent frontier spans every difficulty and survives map revisits
 // and rebirth. Reserve a new ID range so old claimed rewards stay claimed.
 difficulties.slice(1).forEach(({name},i)=>{
  const start=(i+1)*endStage
  for(const [step,n,label] of [[0,1,'첫 돌파'],[1,5*rules.length,'5장 해방'],[2,endStage,'10장 해방']] as const)
   add(100+i*3+step,2,name+' '+label,s.run.best-start<0?0:s.run.best-start,n,500*(i+2)*(step+1),5*(step+1),2+step,step)
 })
 add(0,3,'한 번의 전투에서 100마리',g.record,100,0,0,1,3)
 add(1,3,'한 번의 전투에서 '+huntGoal.toLocaleString('ko-KR')+'마리',g.record,huntGoal,0,0,1,3)
 ;[500,2500,10000,50000,200000,1000000].forEach((n,i)=>add(50+i,3,'누적 '+n.toLocaleString('ko-KR')+'마리 처치',g.total,n,250*(i+1),5*(i+1)))
 ;[1,5,10,20,30,40,50,58,66,74,82].forEach((n,i)=>add(60+i,4,'장비 '+n+'종 발견',seen,n,100*(i+1),3+i,1))
 ;[10,25,50,100,200,300,400,500,750,1000].forEach((n,i)=>add(200+i,1,'계정 Lv.'+n,level(s.run),n,timeValue(s,900),15,5))
 ;[2,3].forEach((n,i)=>add(220+i,4,'대원 '+n+'명 합류',s.characters.length,n,timeValue(s,1200),30,15))
 ;[3,6,9,12].forEach((n,i)=>add(230+i,4,'유물 '+n+'종 진열',s.vault.filter(v=>v.copies>0).length,n,timeValue(s,1200),25,10))
 return tasks
}
