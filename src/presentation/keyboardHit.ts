// Bold outlines keep the keys on the lobby launch icon readable at phone sizes.
const keys=(y:number,inks:string[])=>inks.map((ink,i)=>
 `<rect x="${6+i*11}" y="${y}" width="8.5" height="6.8" rx="1.6" fill="${ink}"/>`
).join('')
const keyboardBody=(id:string)=>`
 <defs>
  <linearGradient id="${id}Case" x2="1" y2=".7">
   <stop stop-color="#49e8fb"/><stop offset=".27" stop-color="#277fe9"/><stop offset=".56" stop-color="#7441e5"/><stop offset="1" stop-color="#dd3a95"/>
  </linearGradient>
  <linearGradient id="${id}Light">
   <stop stop-color="#ff5066"/><stop offset=".28" stop-color="#ffeb5c"/><stop offset=".56" stop-color="#53ffc5"/><stop offset="1" stop-color="#42ceff"/>
  </linearGradient>
 </defs>
   <rect x="0" y="8" width="77" height="36" rx="6" stroke="#100b2b" stroke-width="5" fill="#43205d"/>
   <rect x="2" y="32" width="73" height="9" rx="3" fill="url(#${id}Light)"/>
   <rect x="0" y="3" width="77" height="33" rx="5" stroke="#100b2b" stroke-width="4.4" fill="url(#${id}Case)"/>
   <rect x="4" y="6" width="69" height="27" rx="2.5" fill="#121337"/>
   ${keys(7,['#ff4565','#fff6d8','#fff','#fff','#fff','#5bffff'])}
   ${keys(16,['#89f5ff','#c6ebff','#e6f5ff','#fff','#e6f6ff','#d68fff'])}
   <rect x="6" y="25" width="11" height="6.5" rx="1.5" fill="#5bdaff"/>
   <rect x="19" y="25" width="39" height="6.5" rx="1.5" fill="#fff"/>
   <rect x="60" y="25" width="11" height="6.5" rx="1.5" fill="#ffbc32"/>
   <path d="M5 4H31" fill="none" stroke="#c9ffff" stroke-width="2"/>`

export const keyboardHit=`<svg class="rush-go keyboard-hit" viewBox="0 0 158 74" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
 <defs>
  <linearGradient id="nrBotCase" x2=".34" y2="1">
   <stop stop-color="#fff"/><stop offset=".44" stop-color="#d5f8ff"/><stop offset=".81" stop-color="#689aef"/><stop offset="1" stop-color="#47468e"/>
  </linearGradient>
  <linearGradient id="nrBotScreen" x2=".24" y2="1">
   <stop stop-color="#432650"/><stop offset=".55" stop-color="#14142b"/><stop offset="1" stop-color="#280e37"/>
  </linearGradient>
 </defs>
 <g fill="none" stroke-linecap="round">
  <path d="M4 41Q24 61 60 65" stroke="#0f2657" stroke-width="9"/>
  <path d="M5 40Q24 59 60 64" stroke="#35eafd" stroke-width="5"/>
  <path d="M14 59q10 8 24 10" stroke="#2b8cec" stroke-width="4"/>
 </g>
 <g class="bot-recoil">
  <g transform="rotate(10 121 45)" stroke="#100c2c" stroke-width="5">
   <path d="M121 28V12" fill="none"/><circle cx="121" cy="11" r="6.3" fill="#ff4872"/>
   <path d="M97 36h-4q-5 0-5 7v10q0 5 7 5h3m45-22h4q5 0 5 7v10q0 5-7 5h-3" fill="#48c9ed"/>
   <rect x="93" y="21" width="54" height="45" rx="14" fill="url(#nrBotCase)"/>
   <rect x="98" y="30" width="44" height="29" rx="10" fill="url(#nrBotScreen)" stroke-width="3.7"/>
   <path d="M105 39l9 9m-9 0 9-9m12 0 9 9m-9 0 9-9" fill="none" stroke="#ff4977" stroke-width="6.4"/>
   <path d="m107 26 16-1" fill="none" stroke="white" stroke-width="4"/>
   <path d="M116 55q4-6 8 0" fill="none" stroke="#ffd9c3" stroke-width="2.5"/>
  </g>
 </g>
 <g class="key-impact">
  <path fill="#ff6727" stroke="#421726" stroke-width="3.8" d="M60 42 51 16l23 7L83 2l7 19 20-10-12 24 12 8-17 7 1 22-15-14-20 13 6-18-13-4Z"/>
  <path fill="#ffed37" d="m65 43-6-20 16 8 8-19 4 16 15-10-11 18 12 6-15 5 2 16-11-12-14 13 8-17Z"/>
  <path fill="#fffdeb" d="m71 37 8-2 4-12 2 12 10-7-7 11 7 4-11 2 1 9-6-8-8 1Z"/>
  <path fill="#ffed6e" stroke="#952e0c" stroke-width="2" d="m144 4 3 8 7 3-7 3-3 8-3-8-7-3 7-3Z"/>
 </g>
 <g class="key-swing">
  <g transform="translate(13 2) rotate(15) scale(1.045 1.07)">
    ${keyboardBody('nrKey')}
  </g>
 </g>
</svg>`
