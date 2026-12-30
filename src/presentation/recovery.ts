import type {recoverRun} from '../application/sortie'
import {lobbyIcon,walletGem} from './lobbyArt'
import './recovery.css'

export function showReceipt(result:NonNullable<ReturnType<typeof recoverRun>>,written:boolean){
 const {receipt:a,gains:r}=result
 const d=document.createElement('dialog')
 d.className='run-receipt'
 d.setAttribute('aria-labelledby','return-title')
 const count=(n:number)=>n.toLocaleString('ko-KR')
 d.innerHTML=`<div class="receipt-tag">${lobbyIcon('clock')}전투 기록 복구</div>
 <h2 id="return-title">중단한 전투 정산</h2>
 <div class="receipt-stats">${Math.floor(a.t/60)}분 ${Math.floor(a.t%60)}초 · ${count(a.kills)}마리 처치</div>
 <dl>
  <dt>${lobbyIcon('bolt')}경험치</dt><dd>+${count(r.xp)}</dd>
  <dt>${lobbyIcon('bag')}장비</dt><dd>${count(r.items)}개</dd>
  <dt>${lobbyIcon('coins')}골드</dt><dd>+${count(r.gold)}</dd>
  <dt>${walletGem}다이아</dt><dd>+${count(r.blue)}</dd>
  <dt class="receipt-red">${walletGem}레드다이아</dt><dd>+${count(r.red)}</dd>
 </dl>
 <div class="receipt-status">${written?'마지막 저장 시점까지 보상을 받았어요.':'저장하지 못했어요. 저장 공간과 다른 탭을 확인하세요.'}</div>
 <button type="button">로비로</button>`
 d.querySelector('button')!.onclick=()=>d.close()
 d.onclose=()=>d.remove()
 document.querySelector('main')!.append(d)
 d.showModal()
}
