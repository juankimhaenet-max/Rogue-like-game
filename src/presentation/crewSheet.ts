import {crewGates,crewProgress} from '../domain/crewAccess'
import {drawConfig} from '../domain/summons'
import {rewardMoment} from './celebrations'
import {play,pop} from './motion'
import {voices} from '../domain/dialogue'
import {calc,fmt,heroes,type Profile,balance,train} from '../meta'
import {basePower} from '../domain/campaign'
import {traitText} from '../domain/traits'
import {stageGoal,reached} from '../domain/progression'
import {autoKits,crewPrice,unlockedCount,upcoming,weaponDamage} from '../domain/pilotGrowth'
import {amount,payout} from './menuHeader'
import {moveArt} from './autoArt'
import weapons from '../data/weapons.json'
import signatures from '../data/signatures.json'
import {equipmentDialog} from './gearStudio'
import {openDetail} from './dock'
import {portrait} from '../render'
import './crewSheet.css'

export function crewCompare(s:Profile,current:number,i:number){
 const d=heroes[i],locked=!s.characters.includes(d.name),gateData=crewGates[i]
 // Show the new recruit's real starting stats and auto skills without
 // touching the player's saved roster or gear.
 const preview=locked?{...s,
  crew:s.crew.map((c,h)=>i===h?{...c,lv:Math.max(c.lv,gateData.startLevel)}:c)}:s
 const c=preview.crew[i]
 const stats=(index:number)=>{
  const p=index===i?preview:s,sortie=calc(p,index,'sortie')
  return [basePower(p.run,calc(p,index),p.up),Math.min(balance.maxHP,Math.round(sortie.hp)),unlockedCount(p,index)]
 }
 const after=stats(i),before=i===current?after:stats(current)
 const compare=(k:number,title:string,unit:string,note:string)=>{
  const delta=after[k]-before[k]
  const diff=!delta?'동일':(delta>0?'▲ ':'▼ ')+amount(Math.abs(delta))
  const tone=current===i||!delta?'same':delta>0?'up':'down'
  return `<div>${title}<b>${amount(after[k])}${unit}</b><small class="${tone}">${current===i?note:diff}</small></div>`
 }
 const n=s.armory.levels[i],next=upcoming(preview,i)
 const needs=next?[next.left?'Lv.'+next.level:'',!reached(preview,next.stage)?stageGoal(next.stage):''].filter(Boolean).join(' + '):''
 const gate=next?'다음 · '+next.name+'　'+needs:'자동 스킬 6종 모두 해금'
 return `<div class="crew-summary">
  <div class="bio-title"><h3>${d.name} <i>${d.alias}</i></h3><b>${d.job} · ${locked?'합류 시':'★'+c.star} Lv.${c.lv}</b></div>
  <div class="crew-focus"><b>${weapons[i].name}</b>　${traitText[i]}</div>
  <div class="crew-impact">${i?(locked?'합류 시 ':'')+'전 대원 최종 피해 +'+drawConfig.crew.impact[i]+'%　':''}승성마다 개인 +${drawConfig.crew.starImpact[i]}%</div>
  <div class="crew-numbers">${compare(0,'기본 전투력','','출전 중')}
   ${compare(1,'전투 체력','','유물 포함')}${compare(2,'자동 스킬',' / 6','고유 무기 +'+n)}</div></div>`+
   `<div class="crew-info"><div class="crew-tech">${moveArt(d.id,0)}<div><b>전투 · ${d.skill}　${(6-.28*c.star).toFixed(2)}초</b><br>${signatures[i].summary}</div></div>
   <div class="crew-next"><b>로비 · 고유 무기 +${n} · 피해 +${weaponDamage(n)}%</b><br>${gate}</div></div>`
}
export function trainingActions(s:Profile,h:number){
 const c=s.crew[h],fee=crewPrice(c.lv)
 const action=(key:string,title:string,effect:string,gold:number,blue:number,red:number,condition='',done=false)=>{
  const label=done?'완료':condition||[s.gold<gold?'골드':null,s.alloy<blue?'다이아':null,s.core<red?'레드다이아':null].filter(Boolean).join(' · ')
  const hint=label?label+(!done&&!condition?' 부족':''):effect
  return {key,disabled:!!label,label:`<div><b>${title}</b><small>${hint}</small></div>${done?'':'<div class="pay-row">'+payout(gold,blue,red)+'</div>'}`}
 }
 const lv=10*(c.awake+1),star=4+3*c.awake
 return [
  action('lv',c.lv>=20?'최고 레벨':'Lv.'+c.lv+' → '+(c.lv+1),'체력 +1 · 공격 +0.65%',fee.gold,fee.blue,0,'',c.lv>=20),
  action('awake',c.awake>=2?'최종 각성':'각성 '+(c.awake+1)+'단계',fmt(heroes[h].awake),250,20,3,
   c.lv<lv||c.star<star?'Lv.'+lv+' · ★'+star+' 필요':'',c.awake>=2)
 ]
}

const hint=(i:number)=>crewGates[i].stage
export function crewDialog(s:Profile,hero:number,change:(index:number,msg:string)=>void,focus=hero,drawCrew?:()=>void){
 const sheet=equipmentDialog('대원 선택 · 성장')
 sheet.classList.add('crew-room')
 sheet.insertAdjacentHTML('beforeend','<div class="catalog"></div><div class="detail"></div><div class="crew-hint" role="status"></div>')
 const list=sheet.querySelector<HTMLElement>('.catalog')!,side=sheet.querySelector<HTMLElement>('.detail')!
 let who=focus,stamp='',msg=''
 const key=()=>[s.run.best,s.gold>=crewPrice(s.crew[who].lv).gold,s.gold>=250,s.alloy,s.core,s.armory.levels[who]].join('/')
 function draw(reset=false){
  const top=reset?0:side.scrollTop
  const story=!reset&&side.querySelector<HTMLDetailsElement>('.crew-growth')?.open
  list.replaceChildren()
  heroes.forEach((d,i)=>{
   const joined=s.characters.includes(d.name),b=document.createElement('button')
   b.setAttribute('aria-pressed',String(i===who))
   b.style.setProperty('--pilot',d.color)
   b.innerHTML=' <img src="'+portrait(i)+'" alt=""><b>'+d.name+'</b><small>'+(joined?'★'+s.crew[i].star+' Lv.'+s.crew[i].lv:hint(i))+'</small>'+(hero===i?'<em class="on-duty">출전</em>':'')
   b.classList.toggle('missing',!joined)
   b.onclick=()=>{if(i!==who){who=i;msg='';draw(true);list.children[i].scrollIntoView({block:'nearest'})}}
   list.append(b)
  })
  const d=heroes[who],c=s.crew[who],own=s.characters.includes(d.name)
  side.innerHTML='<div class="crew-bio">'+crewCompare(s,hero,who)+'</div>'
  const select=document.createElement('button')
  select.className=own?'crew-select':'crew-select crew-gate'
  select.disabled=hero===who||!own
  if(!own){
   const {gate,remaining,done}=crewProgress(s,who)
   side.querySelector('.crew-summary')!.insertAdjacentHTML('beforeend',
    '<div class="recruit-progress"><b>이지 '+done+' / '+gate.required+'구역</b><div>남은 '+remaining+'구역</div>'+
    '<progress aria-label="'+d.name+' 합류 진행도" max="'+gate.required+'" value="'+done+'"></progress></div>')
  }
  select.textContent=own?(hero===who?'현재 전투 대원':d.name+' 선택'):hint(who)+' 완료 시 합류'
  select.onclick=()=>{
   if(hero===who||!s.characters.includes(d.name))return
   hero=who;msg=d.name+' 선택 완료';change(hero,msg);draw()
  }
  side.querySelector('.crew-summary')!.after(select)
  if(own)for(const a of trainingActions(s,who)){
   const act=document.createElement('button')
   act.className='crew-raise';act.dataset.upgrade=a.key;act.disabled=a.disabled;act.innerHTML=a.label
   act.onclick=()=>{
    const count=unlockedCount(s,who)
    if(!train(s,who,a.key)){msg='재화와 조건을 다시 확인하세요.';draw();return}
    msg=d.name+' · '+(a.key==='lv'?'레벨 상승':'각성 완료')
    change(hero,msg);draw()
    const unlock=count<unlockedCount(s,who)
    if(unlock||a.key!=='lv'||c.lv%5===0){
     const title=unlock?'자동 스킬 해금!':a.key==='lv'?d.name+' Lv.'+c.lv:d.name+' 각성!'
     rewardMoment({key:unlock?'auto-unlock':'crew',area:'sheet',title,tone:d.color,size:unlock||a.key==='awake'?2:1,
      art:unlock?moveArt(who,count):'<img src="'+portrait(who)+'" alt="">',
      detail:unlock?d.name+' · '+autoKits[who][count].name:a.key==='awake'?fmt(d.awake):'대원 레벨 상승'})
    }
   }
   side.append(act)
  }
  const cap=c.star>=drawConfig.crew.maxStars
  const path=own?(cap?'최고 ★'+c.star+' · 중복 시 레드다이아 +'+drawConfig.crew.refund:'중복 시 ★'+c.star+' → ★'+(c.star+1)+' · 전용기 대기 −0.28초'):'뽑기로도 즉시 합류 · 최초 돌파 시 중복 보상'
  const hintBox=sheet.querySelector<HTMLElement>('.crew-hint')!
  hintBox.textContent=msg||path
  if(drawCrew&&!cap){
   const go=document.createElement('button')
   go.className='crew-pick-link';go.textContent='캐릭터 뽑기 ›'
   go.onclick=()=>{sheet.close();drawCrew()}
   hintBox.append(go)
  }
  const legacy=crewGates[who].desc||fmt(d.pass)
  side.insertAdjacentHTML('beforeend','<details class="crew-growth"><summary>대원 이야기와 성장 효과 · 각성 '+c.awake+'/2</summary><div class="crew-quote">“'+d.line+'”</div><p>'+d.story+'</p><p class="crew-voice"><strong>'+voices[who].persona+'</strong>'+voices[who].bio+'</p>'+legacy+'<br>기본 체력 '+d.hp+' · 레벨마다 체력 +1 / 공격 +0.65%<br>Lv.5 치명 +3% · Lv.10 전원 공격 +1% · Lv.15 회피 +3%<br>4성 차폐 · 5성 후광 · 각성 '+fmt(d.awake)+'<br>전원 공격 보너스 +'+s.crew.slice(0,heroes.length).filter(x=>x.lv>=10).length+'%</details>')
  if(story)side.querySelector<HTMLDetailsElement>('.crew-growth')!.open=true
  side.scrollTop=top
  if(reset||msg){
   play(list.children[who].querySelector('img'),[
    {scale:'.86',rotate:'-7deg'},{scale:'1',rotate:'3deg',offset:.6},{scale:'1',rotate:'0deg'}
   ],225)
   play(side.querySelector('.crew-focus'),[{opacity:.4,translate:'-5px 0'},{opacity:1,translate:'0 0'}],190)
   if(msg)pop(side.querySelector('.bio-title b'),1.04)
  }
  stamp=key()
 }
 draw();openDetail(sheet)
 return ()=>{if(!sheet.open)return false;if(stamp!==key())draw();return true}
}
