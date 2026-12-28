const drawings={
 settings:'<path fill="#fff3d5" d="M18 4h12l1 6 6 3 5-1 4 10-6 4v5l3 5-8 7-6-4-6 2-4 5-10-5 1-7-4-6-4-1 1-12 7-1 5-5Z"/><circle cx="24" cy="24" r="8" fill="#6999bb"/>',
 shirt:'<path fill="#ff7647" d="M16 5L3 13l4 12 6-2v20h22V23l6 2 4-12L32 5Q24 16 16 5Z"/><path fill="#ffe958" stroke-width="2" d="M25 16l3 6 7 1-5 5 1 7-6-4-7 4 2-7-6-5 7-1Z"/>',

 base:'<path fill="#9df6ff" d="M5 20 24 6l19 14v22H5Z"/><path fill="#538bdc" d="M16 42V26h16v16"/><path fill="#ffb241" d="M2 20 24 3l22 17-4 6L24 13 6 26Z"/>',
 up:'<path fill="#93ec55" d="M15 43V25H4L24 3l20 22H33v18Z"/><path stroke="#f6ffb8" d="M16 19l8-9 8 9"/>',
 book:'<path fill="#ffab45" d="M6 7h34v34H6z"/><path fill="#fff9d7" d="M4 5q10-4 20 3 10-7 20-3v32q-10-4-20 3-10-7-20-3Z"/><path d="M24 8v32M10 14l8 2m-8 6 8 2m12-8 8-2m-8 10 8-2"/>',
 user:'<circle cx="24" cy="24" r="21" fill="#97defe"/><circle cx="24" cy="18" r="9" fill="white"/><path fill="white" d="M8 37Q24 17 40 37Q24 53 8 37Z"/>',
 test:'<path fill="#b997ff" d="M14 4h20v6h-4v9l13 20q1 5-5 5H10q-6 0-5-5l13-20v-9h-4Z"/><path fill="#87fff4" d="M14 28h20l7 12H7Z"/>',
 coin:'<circle cx="24" cy="24" r="21" fill="#ffad23"/><circle cx="24" cy="24" r="15" fill="#ffeb56" stroke="#d88318"/><path fill="#ffab22" stroke="none" d="M24 11 34 24 24 37 14 24Z"/>'
}
export function icon(key:keyof typeof drawings){
 return '<svg aria-hidden="true" viewBox="0 0 48 48" stroke="#132140" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" fill="none">'+drawings[key]+'</svg>'
}
// Two skyline layers share the same perspective across viewport sizes.
export function skyline(){
 const blocks=[75,94,58,65,32,41,68,48,104,78]
 return '<svg class="skyline" viewBox="0 0 400 250" preserveAspectRatio="none" aria-hidden="true"><path fill="#ffffff99" d="M0 35h24q12-33 42-6 16-6 26 12h35l10 6H0ZM400 70h-22q-17-44-52-12-25-1-31 17h-50l-8 6h163Z"/>'+
 [0,1].map(layer=>blocks.map((height,i)=>{
 const h=layer?height:blocks[9-i]+35
 return '<g transform="translate('+(i*43-14-layer*10)+' '+(250-h)+')" fill="'+(layer?'#32599a':'#699edd')+'"><path d="M0 0h46v150H0zM8 0v-8h22V0M15 0v-25h2V0"/><path fill="#1b396c55" d="M32 0h14v150H32z"/><path stroke="'+(layer?'#85dcff':'#b2eaff')+'" stroke-width="5" stroke-dasharray="7 4" d="M5 12h25M5 23h25M5 34h25M5 45h25M5 56h25"/></g>'
 }).join('')).join('')+'</svg>'
}
