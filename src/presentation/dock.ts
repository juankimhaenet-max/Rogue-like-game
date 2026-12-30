const art=[
 '',
 '',
 '<path fill="#ff734a" d="M7 41V22Q7 9 24 9t17 13v19Z"/><path fill="none" d="M18 10V5h12v5"/><path fill="#ffa633" d="M11 28h26v13H11z"/><path fill="#ffe776" d="m24 12 3 5 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1Z"/>',
 '<path fill="#fff9d2" d="M5 6 15 8 40 34 34 40 8 15Z"/><path fill="#ff6142" d="m26 37 11-11 4 4-11 11Z"/><path fill="#b1eaf8" d="M43 6 33 8 7 35 13 41 40 15Z"/><path fill="#ff6142" d="M9 26 23 40 18 44 5 30Z"/>',
 '<path fill="#ffb322" d="M20 3H39L28 20H42L12 46L19 28H6Z"/><path stroke="none" fill="#fff799" d="M22 6H33L22 22H13Z"/>',
 '<path fill="#b78bff" d="M4 17 13 7H35L44 17 24 42Z"/><path fill="#ffceff" d="M4 17H44L34 7H14Z"/><path fill="#78e4fe" d="m24 7 8 10-8 25-8-25Z"/><path fill="white" stroke-width="1.8" d="m36 1 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/>',
 '<path fill="#5bb6ff" d="M4 11H44V41H4Z"/><path fill="#fff6ce" d="M24 12Q17 6 6 7V34Q17 33 24 38Q31 33 42 34V7Q31 6 24 12Z"/><path d="M24 12V37M11 16l8 2m-8 5 8 2m10-6 8-2m-8 9 8-2"/>'
]
export function dockIcon(i:number,play:boolean){
 if(i===1)return '<svg viewBox="0 0 48 48" aria-hidden="true" stroke="#291c30" stroke-width="3" stroke-linejoin="round"><path fill="#ffac35" d="M13 10H3Q3 26 18 25M35 10H45Q45 26 30 25M21 28h6v10h-6z"/><path fill="#ffda53" d="M10 5h28q0 26-14 26T10 5Z"/><path fill="#e37426" d="M12 44v-6h24v6Z"/><path fill="#fffcbd" stroke-width="1.5" d="m24 9 3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1Z"/></svg>'
 const shape=i===3&&play?'<path fill="#fff9da" d="M13 8Q13 4 18 7L42 22Q45 24 42 27L18 42Q13 45 13 40Z"/>':art[i]
 return '<svg viewBox="0 0 48 48" aria-hidden="true" stroke="#3c2229" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round">'+shape+'</svg>'
}
// Keep the bottom return key available and dismiss stacked details individually.
export function openDetail(dialog:HTMLDialogElement){
 const panel=document.querySelector('section')!
 panel.inert=true
 const top=()=>Array.from(document.querySelectorAll<HTMLDialogElement>('.menu-detail[open]')).at(-1)
 const parent=top()
 if(parent)parent.inert=true
 dialog.classList.add('menu-detail')
 dialog.addEventListener('keydown',e=>{if(e.key==='Escape')dialog.close()})
 dialog.addEventListener('close',()=>{
  const next=top()
  panel.inert=!!next
  if(next)next.inert=false
 })
 dialog.show()
}
