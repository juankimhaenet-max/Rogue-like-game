// Menu history is local to a lobby visit. Re-open screens against the live
// profile, never a snapshot of a purchase, reward or battle.
type Screen={id:string,show:()=>void}
export function menuTrail(panel:HTMLElement,lobby:()=>void){
 const path:Screen[]=[]
 function clear(){path.length=0}
 function enter(id:string,show:()=>void,origin?:()=>void){
  if(origin){clear();path.push({id:'origin',show:origin})}
  if(path.at(-1)?.id===id)return
  path.push({id,show})
  if(path.length>24)path.shift()
 }
 function previous(){
  // Closing one sheet must not dismiss its parent or accept an order.
  const sheet=Array.from(document.querySelectorAll<HTMLDialogElement>('dialog.menu-detail[open]')).at(-1)
  if(sheet){sheet.close();return}
  const cancel=panel.querySelector<HTMLButtonElement>('.checkout [data-cancel],.prize-report [data-dismiss]')
  if(cancel){cancel.click();return}
  path.pop()
  const back=path.at(-1)
  if(!back){lobby();return}
  if(back.id==='origin')clear()
  back.show()
 }
 return {enter,clear,previous}
}

// Curved return arrow with the same dark ink and bright edge as the lobby icons.
export const returnArrow=`<svg class="return-arrow" viewBox="0 0 52 44" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round">
 <path d="M21 6 4 21l17 15v-9h10q10 0 15 11c2-17-3-25-21-25h-4Z" fill="#1777b3" stroke="#071530" stroke-width="5"/>
 <path d="M21 5 4 19l17 14v-9h10q11 0 15 11C47 18 40 12 26 12h-5Z" fill="#40efd9" stroke="#071530" stroke-width="3.4"/>
 <path d="M19.4 8.8 7.5 19h13v-3.6h6q11 0 15 6.5c-3-6.5-7-8.4-16.5-8.4h-5.6Z" fill="#e3ffff"/>
 <path d="m13 18 5-4" stroke="#fff" stroke-width="2"/>
</svg>`
