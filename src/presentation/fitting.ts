import {mockEnabled} from '../application/growth'
import {Game} from '../game'
import {heroes,type Profile} from '../meta'
import {looks} from '../domain/identity'
import {paintPilot} from './runner'
import {fieldMotion} from './fieldMotion'
import {avatar} from './playerCard'

export function displayLook(s:Profile,h:number,on:boolean){
 const look=looks[h],hero=heroes[h],owned=s.beta.claims.includes(look.id)
 const equipped=s.identity.effects[h]
 return `<div class="look-stage" style="--tone:${look.tone};--spark:${look.shine}">
  <div class="look-pilots">${heroes.map((v,i)=>`<button data-look="${i}" aria-pressed="${h===i}">${v.name}</button>`).join('')}</div>
  <div class="runway">
   <div class="look-tile"><small>${look.job} · ${hero.name}</small><b>${look.name}</b></div>
   <canvas class="look-demo" width="600" height="400" role="img" aria-label="${look.name} 연출 미리보기"></canvas>
   <button class="try-effect" aria-pressed="${on}" data-try>${on?'기본과 비교':'연출 미리보기'}</button>
  </div>
  <div class="look-description">${avatar(s,h,h+1)}<div><b>${look.title}</b><span>${look.effect}</span>
  <small>전용 연출 + 테두리와 칭호 · 능력치 동일</small></div></div>
  ${!s.characters.includes(hero.name)?'<div class="try-note">연출은 '+hero.name+' 합류 후 사용할 수 있어요.</div>':''}
  ${owned?`<div class="equip-look"><button data-effects="${h}" aria-pressed="${equipped}">${equipped?'연출 끄기':'연출 켜기'}</button>
   <button data-style="${h}" ${equipped&&s.identity.frame===h+1?'disabled':''}>${equipped&&s.identity.frame===h+1?'모두 적용 중':'연출과 칭호 적용'}</button></div>`:
   `<button class="primary" data-offer="${look.id}" ${mockEnabled()?'':'disabled'}>${look.name} · ${mockEnabled()?'0원 체험':'준비 중'}</button>`}
 </div>`
}

// Preview the same limbs, equipment and trail as the real game on a disposable clock.
export function startPreview(canvas:HTMLCanvasElement,s:Profile,h:number,on:boolean){
 const ctx=canvas.getContext('2d')!
 const identity={...s.identity,effects:[on,on,on]}
 const g=new Game([],()=>{},h,0,{...s,identity,run:{...s.run}})
 const start=performance.now()
 const calm=matchMedia('(prefers-reduced-motion: reduce)')
 let last=-100
 function frame(now:number){
  if(!canvas.isConnected)return
  if(!calm.matches)requestAnimationFrame(frame)
  if(now-last<32)return
  last=now
  const t=calm.matches?2:(now-start)/1000,phase=t%3.7
  g.t=t;g.distance=t*190;g.facing=1;g.moveX=1
  g.strideWeight=Math.min(1,Math.max(0,(1.75-phase)*8),phase*8)
  const beat=phase<2.41?1.81:2.75
  const age=phase-beat
  g.cd[h]=Math.max(0,-age)
  g.signature.aiming=age<0?t:-1
  g.signature.backhand=beat>2
  g.signature.last=age<0?-10:t-age
  g.signature.burstAt=beat>2&&age>=0?t-age:-Infinity
  paintPilot(ctx,g,fieldMotion(g,calm.matches),2)
 }
 frame(start)
}
