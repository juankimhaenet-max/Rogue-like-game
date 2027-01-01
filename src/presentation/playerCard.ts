import {crewGates} from '../domain/crewAccess'
import type {AccountSave} from '../cloud'
import {heroes,type Profile} from '../meta'
import {difficulties,level,rules} from '../domain/campaign'
import {avatarReady,frameReady,frames,highestClear,validName,type Identity} from '../domain/identity'
import {allCombos} from '../domain/arsenal'
import {records,weekOf} from '../domain/weekly'
import {kitIcon} from '../ability'
import {guardian} from './guardians'
import {weeklyBadge} from './weekly'
import {lockIcon} from './autoArt'
import './playerCard.css'

const names=heroes.map(h=>h.name)
const titles=[...names,'엔터 키보드','스플래시 붓','스타 기타',...rules.chapters.map(c=>c[1])]
const count=(n:number)=>Math.floor(n).toLocaleString('ko-KR')
const time=(n:number)=>Math.floor(n/60)+'분 '+Math.floor(n%60)+'초'
export function avatar(s:Profile,i=s.identity.avatar,frame=s.identity.frame){
 const hero=i<0?s.run.pilot:i
 const art=hero<3?'<div class="crew-frame" data-pilot="'+hero+'"></div>':hero<6?kitIcon(hero-3):guardian(hero-6)
 const f=frames[frame]
 return `<div class="avatar-art" data-frame="${frame}" style="--tone:${f.tone};--glint:${f.shine}">${art}</div>`
}
function connection(account:AccountSave|null,testing:boolean){
 if(testing)return '테스트 전용 · 계정 저장 꺼짐'
 if(!account)return '게스트 · 이 기기에만 저장'
 const mail=account.user.email?.split('@')
 const user=mail?.[1]?mail[0].slice(0,2)+'•••@'+mail[1]:'Google 계정'
 return user+' · '+(account.conflict?'저장 충돌':account.waiting||account.pending?'동기화 대기':'연동됨')
}
type Edit={name:string,avatar:number,frame:number,preview:number}
// Keep an unfinished edit in memory only, scoped to the active guest or account.
const drafts=new WeakMap<Profile,Edit>()
type Controls={preview:(frame:number)=>void,update:(value:Identity)=>boolean,account:()=>void,weekly:()=>void}

export function playerCard(s:Profile,account:AccountSave|null,testing:boolean,actions:Controls){
 const d=document.createElement('dialog')
 d.className='player-card'
 d.setAttribute('aria-label','내 프로필')
 let draft={...s.identity},sample=-1
 const on=(selector:string,handler:()=>void)=>{
  const el=d.querySelector<HTMLButtonElement>(selector)
  if(el)el.onclick=handler
 }
 function home(){
  draft={...s.identity};sample=-1
  const w=s.weekly,history=records(w,weekOf()),score=Math.max(0,...history.flat().map(card=>card?.points??0))
  const rows=[['최고 스테이지 돌파',highestClear(s.run.best)],['최고 기본 전투력',count(s.run.peak)],['전투 승리 / 정산',count(s.wins)+' / '+count(s.runs)],
   ['한 판 최다 처치',count(s.goals.record)],['전투 최장 생존',time(s.best)],['누적 처치',count(s.goals.total)],['발견한 진화',s.evolutionLog.found.length+' / '+allCombos.length],['환생',count(s.run.cycles)+'회']]
  const times=Object.entries(s.times).map(([key,r])=>{
   const n=Number(key),stage=n%rules.chapters.length,tier=Math.floor(n/rules.chapters.length)
   return '<li><b>'+difficulties[tier].name+' '+(stage+1)+'장</b><span>'+heroes[r.hero].name+' · 평균 +'+Number(r.average.toFixed(2))+'</span><strong>'+(r.ms/1000).toFixed(2)+'초</strong></li>'
  })
  d.innerHTML=`<div class="card-top"><h2>내 프로필</h2><button data-close aria-label="닫기">×</button></div>
   <div class="card-body">
   <div class="player-id"><button data-edit aria-label="프로필 사진 변경">${avatar(s)}</button>
   <div><small>Lv.${level(s.run)} · ${frames[s.identity.frame].title}</small><b></b></div>
   <button data-edit-text>편집</button></div>
   <div class="account-line"><div><b>${testing?'테스트 모드':account?'Google 계정':'계정 연동'}</b><small></small></div>
    ${testing?'':'<button data-connect>'+(account?'계정 관리':'연동하기')+'</button>'}</div>
   <div class="record-grid">${rows.map(([label,value])=>'<div><small>'+label+'</small><b>'+value+'</b></div>').join('')}</div>
   <details class="clear-times"><summary>최종 보스 최단 격파 · ${times.length} / ${difficulties.length*rules.chapters.length}</summary>
    <div class="time-guide">보스가 등장한 뒤 처치하기까지 걸린 시간과 당시 장비의 평균 강화 단계예요. 난이도와 챕터별로 가장 빠른 승리만 기록해요.</div>
    <ol>${times.join('')||'<li>이번 업데이트 이후 첫 승리부터 기록해요.</li>'}</ol></details>
   <button class="profile-week" data-week><div>주간 서버　›<small>${w.unlocked?'이번 주 최고 '+count(score)+'점 · 트리오 '+w.trios+'회':'영원 장비 1개 획득 시 개방'}</small></div>
   <div>${w.careers.map((r,i)=>weeklyBadge(i,r.badge)).join('')}</div></button>
   </div>`
  d.querySelector('.player-id b')!.textContent=s.identity.name||'신입 러너'
  d.querySelector('.account-line small')!.textContent=connection(account,testing)
  on('[data-edit]',edit);on('[data-edit-text]',edit)
  on('[data-close]',()=>d.close())
  on('[data-week]',()=>{d.close();actions.weekly()})
  on('[data-connect]',()=>{d.close();actions.account()})
 }
 function edit(){
  d.innerHTML=`<div class="card-top"><h2>프로필 편집</h2><button data-back aria-label="편집 취소">×</button></div>
   <div class="card-body">
   <div class="player-id"><div class="draft-art"></div><label>닉네임 · 2~12자
   <input aria-label="닉네임" type="text" autocomplete="off" maxlength="12" placeholder="신입 러너"></label></div>
   <div class="portrait-caption">프로필 사진 <span>출전 대원은 바뀌지 않아요</span></div>
   <div class="portrait-list">${[-1,...titles.map((_,i)=>i)].map(i=>{
    const ok=avatarReady(s,names,i)
    const title=i<0?'대원 연동':titles[i]
    return `<button data-avatar="${i}" aria-label="${title}" ${ok?'':'disabled'}>${avatar(s,i,0)}
     ${ok?'':lockIcon}<small>${ok?(i<0?'대원 연동':i>=6?(i-5)+'장 보스':title):i<3?crewGates[i].stage+' / 뽑기':(i-5)+'장 돌파'}</small></button>`
   }).join('')}</div>
   <div class="portrait-caption">테두리와 칭호</div>
   <div class="frame-list">${frames.map((f,i)=>{
    const ok=frameReady(s,i)
    return `<button data-frame-choice="${i}" ${ok?'':i===5?'disabled':'data-sample'}><i style="background:linear-gradient(110deg,${f.tone},${f.shine})"></i>${f.title}${ok?'':'<small>'+(i===5?'트리오 완성':i===4?'패스 미리보기':'미리보기')+'</small>'}</button>`
   }).join('')}</div>
   <div class="profile-alert" role="status"></div></div>
   <div class="frame-sample" hidden></div>
   <div class="profile-commit"><button data-cancel>취소</button><button data-save>변경 저장</button></div>`
  const input=d.querySelector('input')!
  input.value=draft.name
  const message=d.querySelector('.profile-alert')!
  function refresh(){
   const shown=sample>=0?sample:draft.frame
   d.querySelector('.draft-art')!.innerHTML=avatar(s,draft.avatar,shown)
   const preview=d.querySelector<HTMLElement>('.frame-sample')!
   preview.hidden=sample<0
   d.querySelector<HTMLButtonElement>('[data-save]')!.textContent=sample>=0?'미리보기 닫기':'변경 저장'
   if(sample>=0){
    preview.innerHTML=avatar(s,draft.avatar,sample)+'<div><b>'+frames[sample].title+'</b><small>미리보기 · 실결제 0원</small></div><button data-open-store>'+(sample===4?'패스 보기':'연출 보기')+' ›</button>'
    on('[data-open-store]',()=>{
     drafts.set(s,{name:input.value,avatar:draft.avatar,frame:draft.frame,preview:sample})
     d.close()
     actions.preview(sample)
    })
   }else preview.replaceChildren()
   for(const b of d.querySelectorAll<HTMLButtonElement>('[data-avatar],[data-frame-choice]')){
    b.setAttribute('aria-pressed',String(b.dataset.avatar!==undefined?Number(b.dataset.avatar)===draft.avatar:Number(b.dataset.frameChoice)===shown))
    b.onclick=()=>{
     if(b.dataset.avatar!==undefined)draft.avatar=Number(b.dataset.avatar)
     else if(b.hasAttribute('data-sample')){
      sample=sample===Number(b.dataset.frameChoice)?-1:Number(b.dataset.frameChoice)
     }else{
      draft.frame=Number(b.dataset.frameChoice);sample=-1
     }
     refresh()
    }
   }
  }
  refresh()
  on('[data-back]',home);on('[data-cancel]',home)
  on('[data-save]',()=>{
   if(sample>=0){sample=-1;refresh();return}
   if(!frameReady(s,draft.frame))return
   const name=input.value.trim()
   if(name&&!validName(name)){
    message.textContent='한글, 영문, 숫자, 공백, - 또는 _를 2~12자로 입력하세요.'
    input.setCustomValidity(message.textContent)
    input.reportValidity()
    input.oninput=()=>{input.setCustomValidity('');message.textContent=''}
    return
   }
   if(!actions.update({...draft,name})){
    message.textContent='저장하지 못했어요. 저장 공간과 계정 상태를 확인해 주세요.'
    message.scrollIntoView({block:'nearest'})
    return
   }
   home()
  })
 }
 const pending=drafts.get(s)
 if(pending){
  drafts.delete(s)
  const {name,avatar,frame,preview}=pending
  draft={...s.identity,name,avatar,frame:s.identity.frame===preview?preview:frame}
  edit()
 }else home()
 document.querySelector('main')!.append(d)
 d.addEventListener('close',()=>d.remove(),{once:true})
 d.showModal()
}
