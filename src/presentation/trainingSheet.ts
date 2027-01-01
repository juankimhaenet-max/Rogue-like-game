import {type Profile} from '../meta'
import {gearSpecs} from '../domain/gearSpecs'
import {training,previewTraining,statCap,nextTarget,type Mode} from '../domain/training'
import {upgradeIcon} from './lobbyArt'
import {openEconomy,num} from './economySheet'
import {goldPerMinute} from '../application/expedition'
import {amountLabel} from '../domain/amounts'
const buttons:[Mode,string][]=[['1','+1'],['10','+10'],['100','+100'],['max','최대'],['next','다음 목표']]
export function trainingSheet(s:Profile,i:number,buy:(i:number,count:number)=>void){
 const item=training[i],view=openEconomy(item.name+' 강화','train'),cap=statCap(i)
 let mode:Mode='1'
 const stat=(v:number)=>'+'+v.toLocaleString('ko-KR',{maximumFractionDigits:4})+item.unit
 const draw=(message='')=>{
  const lv=s.up[i],p=previewTraining(i,lv,s.gold,mode)
  const power=gearSpecs(s,s.run.pilot).power,up=s.up.slice()
  up[i]=p.after
  const proposed={...s,up}
  const next=gearSpecs(proposed,s.run.pilot).power
  const change=p.value-p.now
  const gain=i===2?goldPerMinute(proposed)-goldPerMinute(s):next-power
  const delta=p.now?num(100*change/p.now)+'%':'첫 투자'
  const heading='<div class="train-gain">'+upgradeIcon(i)+'<b>Lv.'+num(lv)+' → '+num(p.after)+'</b><small>'+(lv===cap?'최고 레벨':('다음 목표 Lv.'+num(p.target)+' · 최대 '+num(cap)))+'</small>'+
    '<progress max="'+Math.max(1,p.target)+'" value="'+p.after+'" aria-label="다음 강화 목표"></progress></div>'
  const choices='<div class="eco-tabs units">'+buttons.map(([key,label])=>'<button data-levels="'+key+'" aria-pressed="'+(key===mode)+'">'+label+'</button>').join('')+'</div>'
  const detail='<div class="eco-item">'+
   '<div class="eco-label"><b>로비 강화 효과</b><strong>'+stat(p.now)+' → '+stat(p.value)+'</strong></div>'+
   '<div class="eco-label"><small>증가량 · 기존 효과 대비</small><b>'+stat(change)+' · '+delta+'</b></div>'+
   '<div class="eco-label"><b>로비 전투력</b><strong>'+num(power)+' → '+num(next)+'</strong></div>'+
   '<div class="eco-label"><small>'+(i===2?'분당 골드 증가':'예상 상승')+'</small><strong>+'+num(gain)+(i===2?' G':'')+'</strong></div></div>'
  const cost='<div class="eco-item"><div class="eco-label"><b>보유 '+num(s.gold)+' G</b><strong>'+num(p.available)+'회 가능</strong></div>'+
   '<small>사용 '+num(p.price)+' G · '+(p.price<=s.gold?'남는 골드 '+num(s.gold-p.price):'부족한 골드 '+num(p.price-s.gold))+' G</small></div>'
  const actions='<div class="eco-actions"><button data-close>닫기</button><button data-pay-stat class="eco-main" '+(p.ready?'':'disabled')+'>'+(cap===lv?'최고 레벨':p.ready?'+'+num(p.n)+' 강화 · '+amountLabel(p.price)+' G':'골드 부족')+'</button></div>'
  view.draw(heading+choices+detail+cost+'<div class="eco-note">목표 레벨에 도달하면 해당 능력치에 보너스가 붙어요. 로비에만 적용됩니다.</div>'+actions,message)
  view.body.querySelectorAll<HTMLButtonElement>('[data-levels]').forEach(b=>b.onclick=()=>{mode=b.dataset.levels as Mode;draw()})
  view.body.querySelector<HTMLButtonElement>('[data-close]')!.onclick=()=>view.dialog.close()
  view.body.querySelector<HTMLButtonElement>('[data-pay-stat]')!.onclick=()=>{
   if(!p.ready||lv!==s.up[i]||p.price>s.gold)return draw('보유량과 레벨을 확인해 주세요.')
   buy(i,p.n)
   const gained=s.up[i]-lv
   draw(!gained?'저장이 완료되지 않았어요.':(s.up[i]>=nextTarget(i,lv)?'목표 달성! ':'강화 성공 · ')+item.name+' Lv.'+num(s.up[i])+' · '+(i===2?'분당 골드 +':'전투력 +')+num(gain))
  }
 }
 draw()
}
