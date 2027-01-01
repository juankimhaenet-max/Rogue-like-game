import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {names,labels,currencies,round} from './analysis.mjs'

const q=v=>v==null?'':/[",\r\n]/.test(v)?'"'+String(v).replaceAll('"','""')+'"':String(v)
function csv(out,name,rows){
 const columns=rows[0].length
 const text=rows.map((line,i)=>{
  if(line.length!==columns)throw Error(name+' row '+i+' has '+line.length+' instead of '+columns)
  if(line.some(x=>typeof x==='number'&&!Number.isFinite(x)))throw Error(name+' invalid result in '+i)
  return line.map(q).join(',')
 }).join('\r\n')
 writeFileSync(join(out,name+'.csv'),'\ufeff'+text+'\r\n')
}
export function saveTables(m,root,out,{report:r,sets}){
 const paired={
  n:'돌파 표본수',enter:'첫 진입 전투력 중앙값',power:'첫 승리 전투력 중앙값',attack:'승리 공격 보너스 %',hp:'승리 HP',armor:'승리 방어',level:'계정 Lv',hero:'대원 Lv',rank:'착용 평균 등급 인덱스',tuned:'부위 강화 합',training:'로비 강화 합',
  lv:'공격력 강화 Lv',next:'다음 공격력 골드',rate:'획득 골드/분',minutes:'다음 공격력 소요 분',fight:'승리 전투 게임초',seconds:'구간 체류 초',p90:'체류 P90 초',online:'구간 접속 초',wait:'접속 사이 간격 초',
  timeTotal:'누적 접속 초',days:'누적 경과 일',failures:'패배 횟수',p90loss:'패배 P90',failPct:'패배 경험 %',gold:'구간 투자 골드',cumulative:'누적 투자 골드',intel:'승리 분석 %',study:'방치 분석 %',cuts:'승리 전원 차단 수'
 }
 const detail=['방치','병행'].flatMap(title=>Object.values(paired).map(key=>title+' '+key))
 const drops=['로비','전투'].flatMap(title=>m.grades.slice(0,5).map(g=>title+' '+g+' %'))
 const stage=[['유형','전역 구역','스테이지','지역','보스','첫 적 HP','기본 공격력','권장 전투력','권장 등급','권장 부위 +Lv','다음 단계 등급 상승 필요','돌파 후 기본 골드/분','기본 방치 골드/시간','첫 클리어 기본 골드','첫 EXP','권장 부위 다음 골드','필요 다이아','필요 스크롤','부위 +1 골드 환산 분(방치 그룹)','방치 12시간 기본 골드','기존 실수식 12h 오차 G',...drops,...detail]]
 for(const s of r.stages){
  const values=[s.idle,s.mixed].flatMap(row=>Object.keys(paired).map(k=>row[k]))
  stage.push(['플레이 가능',s.n,s.name,s.area,+s.boss,s.hp,s.hit,s.required,s.pieces,s.lv,+s.nextNeedsFusion,s.base,s.hour,s.bonus,s.exp,
   s.changes.gold,s.changes.alloy,s.changes.scrolls,s.gearMinutes,m.timeGold(m.milliMinute(s.n),Math.round(12*3600*m.income.awayRate)),null,...s.idleDrops,...s.manualDrops,...values])
 }
 for(const v of r.virtual)stage.push(['가상 · AGI 최종 보스 외삽',v.stage,'미구현',null,null,v.hp,v.hit,null,null,null,null,v.gold,v.hourly,null,null,null,null,null,null,v.capped,v.drift,...Array(detail.length+drops.length).fill(null)])
 csv(out,'stages',stage)
 const actions=[['실험','그룹','시드','일','최고 구역','누적 접속 초','누적 실제 부재 초','누적 방치 인정 초','누적 라운드','누적 패배','대원 Lv','로비 강화 합','부위 강화 합','유물 누적 보유','골드/분',...['획득','소비','잔액'].flatMap(k=>currencies.map(c=>k+' '+c))]]
 const ledger=[['실험','그룹','시드','측정 일수','방향','출처/소비처',...currencies]]
 const field=[['실험','그룹','시드','횟수','구역','조작 유형','승리','시간초과','전체 초','남은 체력','최대 체력','전원 차단','전투 Lv','부위 강화 합','처치','장비 수','골드']]
 const scenarios={main:'본 실험',old:'이전 버전',attack:'공격 단일 투자',hours:'시간 패키지',short:'저빈도·보상 생략',tail:'540일 연장'}
 const timeline=[['실험','그룹','표본','일','평균 최고 구역','P10','P50','P90','최저','최고','접속 시간','접속 시간당 총 공급 골드','달력 시간당 총 공급 골드','누적 패배','누적 전투','승리','대원 Lv','전투력(기본)','평균 등급(0~8)','강화 합','로비 강화 합','누적 골드 획득','통장 잔액 G']]
 for(const [key,group] of Object.entries(sets))for(const [style,rows] of Object.entries(group)){
  const prefix=[scenarios[key],names[style]]
  for(const snap of r[key][style].snaps){
   const s=snap
   timeline.push([...prefix,rows.length,s.day,s.best,s.low,s.p50,s.high,s.min,s.max,s.online,s.perHour,s.per24,s.failed,s.runs,s.won,s.hero,s.power,s.grade,s.gear,s.train,s.earned,s.after[0]])
  }
  for(const y of rows){
   const id=[...prefix,y.seed]
   for(const a of y.dailyLog)actions.push([...id,a.day,a.best,a.online,key==='old'?null:a.offered,key==='old'?null:a.awaySeconds,a.rounds,a.failed,a.pilot,a.train,a.gear,a.vault,a.rate,...a.gain,...a.spent,...a.after])
   for(const kind of ['source','sink'])for(const [origin,values] of Object.entries(y[kind]))if(values.some(Boolean))ledger.push([...id,y.days,kind==='source'?'공급':'소비',labels[origin]??origin,...values])
   for(const [i,v] of y.entry.entries())field.push([...id,i+1,v.stage,v.tone,+v.won,+v.timeout,v.seconds,v.hp,v.hpTotal,v.cuts,v.level,v.gearLevel,v.kills,v.gear,v.gold])
  }
 }
 csv(out,'days',actions);csv(out,'ledger',ledger);csv(out,'sorties',field);csv(out,'curves',timeline)
 const {auto,manual}=JSON.parse(readFileSync(join(root,'main','controls.json'),'utf8'))
 const pilots=m.heroes.map(h=>h.name)
 csv(out,'controls',[['전투 방식','구역','계정','난수','대원','조건','승리','초','초당 진행률 %','전원 차단'],...auto.map(a=>['자동',a.stage,a.account,a.seed,pilots[a.hero],a.assist,+a.won,round(a.seconds),round(a.rate,3),null]),
  ...manual.map(a=>['직접',a.stage,a.account,a.seed,pilots[a.hero],a.build,+a.won,a.seconds,null,a.cuts])])
 const upgrades=[['능력치','해금 최고 구역','최대 레벨','현재 레벨','현재 효과','다음 가격','누적 투자 골드','다음 단계 효과','이정표']]
 for(let k=0;k<m.training.length;k++){
  const cap=m.statCap(k)
  let total=0
  for(let i=0;i<cap;i++){
   const c=m.quote(i,1,k)
   upgrades.push([m.training[k].name,m.unlockAt(k),cap,i,round(m.bonus(k,i),5),c.price,total,round(m.bonus(k,i+1),5),+m.milestone(k,i+1)])
   total+=c.price
  }
 }
 csv(out,'training',upgrades)
 csv(out,'migration',[['구역','구 강화 Lv','장비 등급 0~8','부위 Lv','장비 수','압축','보유 골드','구 공격력 가격','신 공격력 가격','구 부위 다음 골드','새 부위 다음 골드','기존 유저 보호가','구 납입액','보존액','구 1시간 골드','신 1시간 골드','구 전투력','신 전투력'],
  ...r.migration.rows.map(a=>[a.best,a.level,a.rank,a.lv,a.items,+a.packed,a.gold,a.attack,a.afterAttack,a.beforeFee,a.afterFee,a.protectedFee,a.beforePaid,a.afterPaid,a.beforeHourly,a.afterHourly,a.oldP,a.newP])])
 csv(out,'endgame',[['그룹','시드','전체 강화 완료 일차','장비 +45 완료 일차','540일차 금고 G','복구 선택 시 누적 지역','복구 선택 시 잔액 G'],...Object.entries(r.endgame.groups).flatMap(([k,v])=>v.rows.map(y=>[names[k],y.seed,y.cap,y.equipment,y.gold,y.rebuilt,y.left]))])
 const stages=r.stages
 writeFileSync(join(out,'summary.json'),JSON.stringify({...r,stages:undefined,curves:'stages.csv',description:'가상 수치는 정밀도 보존을 위해 문자열. 기준은 REPORT.md 참조.'},null,2))
 writeFileSync(join(out,'stages.json'),JSON.stringify({playable:stages,virtual:r.virtual}))
}
