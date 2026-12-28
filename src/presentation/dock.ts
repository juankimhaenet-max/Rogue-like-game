const art=[
 '<path fill="#b46738" d="M5 19h38v22H5z"/><path fill="#ffb735" d="M4 26V15Q4 8 12 8h24q8 0 8 7v11Z"/><path fill="#fff296" d="M11 9h5v31h-5zm21 0h5v31h-5z"/><path fill="#ffec62" d="M19 22h10v10H19z"/>',
 '',
 '<path fill="#ff734a" d="M7 41V22Q7 9 24 9t17 13v19Z"/><path fill="none" d="M18 10V5h12v5"/><path fill="#ffa633" d="M11 28h26v13H11z"/><path fill="#ffe776" d="m24 12 3 5 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1Z"/>',
 '<path fill="#fff9d2" d="M5 6 15 8 40 34 34 40 8 15Z"/><path fill="#ff6142" d="m26 37 11-11 4 4-11 11Z"/><path fill="#b1eaf8" d="M43 6 33 8 7 35 13 41 40 15Z"/><path fill="#ff6142" d="M9 26 23 40 18 44 5 30Z"/>',
 '<path fill="#83d545" d="M4 26 24 5 44 26H34V41H14V26Z"/><path fill="#faffaa" d="m15 21 9-10 9 10-9-4Z" stroke="none"/><path d="M16 34h16"/>',
 '<path fill="#b78bff" d="M4 17 13 7H35L44 17 24 42Z"/><path fill="#ffceff" d="M4 17H44L34 7H14Z"/><path fill="#78e4fe" d="m24 7 8 10-8 25-8-25Z"/><path fill="white" stroke-width="1.8" d="m36 1 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/>',
 '<path fill="#5bb6ff" d="M4 11H44V41H4Z"/><path fill="#fff6ce" d="M24 12Q17 6 6 7V34Q17 33 24 38Q31 33 42 34V7Q31 6 24 12Z"/><path d="M24 12V37M11 16l8 2m-8 5 8 2m10-6 8-2m-8 9 8-2"/>'
]
export function dockIcon(i:number,face:string,play:boolean){
 if(i===1)return '<img alt="" src="'+face+'">'
 const shape=i===3&&play?'<path fill="#fff9da" d="M13 8Q13 4 18 7L42 22Q45 24 42 27L18 42Q13 45 13 40Z"/>':art[i]
 return '<svg viewBox="0 0 48 48" aria-hidden="true" stroke="#3c2229" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round">'+shape+'</svg>'
}
// Keep the navigation available while blocking the content behind a detail view.
export function openDetail(dialog:HTMLDialogElement){
 const panel=document.querySelector('section')!
 panel.inert=true
 dialog.classList.add('menu-detail')
 dialog.addEventListener('keydown',e=>{if(e.key==='Escape')dialog.close()})
 dialog.addEventListener('close',()=>{panel.inert=!!document.querySelector('.menu-detail[open]')})
 dialog.show()
}
