import {openDetail} from './dock'
import {lobbyIcon} from './lobbyArt'

type Symbol='bag'|'relic'|'bolt'|'switch'
// Preview the actual, frozen selection. The caller revalidates its cost and
// inventory at commit. Closing a sheet by Escape or returning never confirms it.
export function decision(symbol:Symbol,title:string,body:string,action:string,confirm:()=>void){
 const sheet=document.createElement('dialog')
 sheet.className='decision'
 sheet.setAttribute('aria-label',title)
 sheet.innerHTML='<h2>'+lobbyIcon(symbol)+'</h2><div class="decision-body"></div><div class="decision-actions"><button data-decline>취소</button><button data-confirm></button></div>'
 sheet.querySelector('h2')!.append(title)
 sheet.querySelector('.decision-body')!.textContent=body
 const cancel=sheet.querySelector<HTMLButtonElement>('[data-decline]')!
 const apply=sheet.querySelector<HTMLButtonElement>('[data-confirm]')!
 apply.textContent=action
 cancel.onclick=()=>sheet.close()
 apply.onclick=()=>{
  if(!sheet.open||apply.disabled)return
  apply.disabled=true;sheet.close();confirm()
 }
 sheet.onclose=()=>sheet.remove()
 document.body.append(sheet)
 openDetail(sheet)
 cancel.focus({preventScroll:true})
}
