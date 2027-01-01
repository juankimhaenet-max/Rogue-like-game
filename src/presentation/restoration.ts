import type {Profile} from '../meta'
import {growthRules} from '../domain/growth'
import {looks} from '../domain/identity'
import {rules} from '../domain/campaign'
import {district,restoreDistrict,restorationPrice,restorationQuote} from '../application/restoration'
import {num} from './economySheet'
import {cue} from './audio'

const cfg=growthRules.restoration
const blocks=rules.chapters.length
const dialogue=[
 '사무실에서 가져온 멀티탭, 여기서 쓰게 될 줄은 몰랐네. 자, 불 들어간다!',
 '간판은 내가 칠할게. 옆 가게까지 환해지게.',
 '첫 공연은 여기서 하자. 이번엔 사람들 목소리도 녹음하고 싶어.'
]
export function restoration(s:Profile,save:()=>boolean,changed:()=>void,container:HTMLElement,
 draw:(message:string,content:string)=>void){
 let busy=false
 function render(message='',requested=0){
  const at=s.growth.restored,n=at%blocks,span=Math.min(cfg.batchMax,Math.floor(s.gold/restorationPrice))
  const q=restorationQuote(s,requested)
  if(q){
   const gifts=looks.filter(v=>q.gifts.includes(v.id)).map(v=>v.name).join(' · ')
   draw('','<div class="eco-bill"><small>도시 복구 · '+num(q.from)+' → '+num(q.from+q.count)+'곳</small>'+
    '<h3>'+num(q.price)+' G 사용</h3><div>남은 골드 '+num(s.gold-q.price)+' G</div><p>'+
    (gifts?'새 외형 · '+gifts+'<br>':'')+'기록과 외형만 바뀝니다. 완료하면 되돌릴 수 없어요.</p></div>'+
    '<div class="eco-actions"><button data-city-back>취소</button><button data-city-confirm class="eco-main">'+q.count+'곳 복구 확정</button></div>')
   container.querySelector<HTMLButtonElement>('[data-city-back]')!.onclick=()=>render()
   container.querySelector<HTMLButtonElement>('[data-city-confirm]')!.onclick=()=>{
    if(busy||!container.isConnected)return
    busy=true
    try{
     const paid=restoreDistrict(s,q,save)
     if(!paid){render('저장 상태와 보유 골드를 확인해 주세요.');return}
     changed();cue('collect',.5,.46)
     render('불을 켠 곳 '+num(s.growth.restored)+'곳'+(gifts?' · '+gifts+' 해금!':''))
    }finally{busy=false}
   }
   return
  }
  const lit=at>0&&!n?blocks:n
  const city=rules.chapters.map((_,i)=>'<i class="'+(i<lit?'lit':i===n?'next':'')+'" style="height:'+(34+(i*13)%35)+'px"></i>').join('')
  const list=looks.map((look,i)=>'<div class="eco-label"><span style="color:'+look.tone+'">'+look.name+'</span><strong>'+
   (s.beta.claims.includes(look.id)?'보유 중':cfg.giftAt[i]+'곳 복구')+'</strong></div>').join('')
  draw(message,'<div class="eco-item city-status"><b>도시 복구 · '+num(at)+'곳'+(lit===blocks?'　✦ '+num(at/blocks)+'거리 완성':'')+'</b><div class="city-lights" aria-hidden="true">'+city+'</div>'+
   '<div class="eco-label"><b>'+district(at)+'</b><strong>다음 '+(n+1)+' / '+blocks+'</strong></div>'+
   '<small>'+dialogue[s.run.pilot]+'</small></div><div class="eco-item">'+list+
   '<small>외형은 상점의 꾸미기에서 적용해요. 10곳마다 새 거리를 밝힙니다. 한 번 연 외형은 계속 유지돼요.</small></div>'+
   '<div class="eco-actions city-actions"><div><small>보유 '+num(s.gold)+' G</small><b>1곳 '+num(restorationPrice)+' G</b></div>'+
   (span>1?'<button data-city="1">1곳 보기</button>':'')+'<button class="eco-main" data-city="'+span+'" '+(!span?'disabled':'')+'>'+
   (span>1?'한 번에 '+span+'곳 보기':span?'1곳 복구 보기':'골드 부족')+'</button></div>')
  container.querySelectorAll<HTMLButtonElement>('[data-city]').forEach(b=>b.onclick=()=>render('',Number(b.dataset.city)))
 }
 render()
}
