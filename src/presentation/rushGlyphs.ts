// A crowned AI target distinguishes boss damage from the lightning on the skills tab.
export const bossBadge=`<svg aria-hidden="true" class="rush-badge rush-boss" viewBox="0 0 64 64" stroke="#101e3b" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#c42658" d="M15 32 4 16 5 37l12 10m32-15 11-16-1 21-12 10"/>
 <path fill="#ff4749" d="M10 33Q10 18 32 18t22 15v12L43 57H21L10 45Z"/>
 <path fill="#a60742" stroke="none" d="M12 39h40v5L42 55H22L12 44Z"/>
 <path fill="#ffcf27" d="M17 21 14 7l11 6 7-11 7 11 11-6-3 14Z"/>
 <path stroke="#fff6a0" stroke-width="2.6" d="M21 17h22"/>
 <path fill="#281333" d="M15 30q17-5 34 0v10l-6 6H21l-6-6Z" stroke-width="3"/>
 <path fill="#fffdb4" stroke="none" d="m18 31 12 5q-3 10-10 2Zm28 0-12 5q3 10 10 2Z"/>
 <path stroke="#f5fbff" stroke-width="3" d="M8 37H2m54 0h6M32 51v10"/>
 <path stroke="#111e35" stroke-width="3" fill="#fff" d="m32 11 3 4-3 4-3-4Z"/></svg>`

// One persistent return control. The roof, enamel highlights and tiny star
// follow the same illustrated shape language as the original navigation atlas.
export const lobbyReturn=`<svg class="home-beacon" viewBox="0 0 104 100" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
 <defs>
  <linearGradient id="nrHomeRoof" x2=".15" y2="1">
   <stop stop-color="#ffb04a"/><stop offset=".42" stop-color="#ff5161"/><stop offset=".8" stop-color="#f51a4c"/><stop offset="1" stop-color="#b9105e"/>
  </linearGradient>
  <linearGradient id="nrHomeIvory" x2=".24" y2="1">
   <stop stop-color="#ffe2a4"/><stop offset=".54" stop-color="#fff7d3"/><stop offset=".88" stop-color="#ffd38a"/><stop offset="1" stop-color="#ef9b4d"/>
  </linearGradient>
  <linearGradient id="nrHomeDoor" x2=".74" y2="1">
   <stop stop-color="#bbffff"/><stop offset=".4" stop-color="#39dfed"/><stop offset=".78" stop-color="#068dea"/><stop offset="1" stop-color="#1352c8"/>
  </linearGradient>
  <linearGradient id="nrHomeStar" x2=".25" y2="1">
   <stop stop-color="#fffde8"/><stop offset=".52" stop-color="#fff04d"/><stop offset="1" stop-color="#ff9800"/>
  </linearGradient>
 </defs>
 <g class="beacon-house" stroke="#140c2c" stroke-width="5">
  <path fill="#d47a3a" d="M17 41 51 17l37 27v37q0 9-9 9H25q-8 0-8-9Z"/>
  <path fill="url(#nrHomeIvory)" d="m18 42 32-25 32 25v36q0 7-7 7H25q-7 0-7-7Z" stroke="none"/>
  <path fill="#d56b36" stroke="none" d="m19 42 32-23 35 24v19L50 34 19 59Z"/>
  <path fill="#fff" stroke="none" d="M22 60h5v17q0 4 5 5h-6q-4 0-4-5Z"/>
  <path fill="#ffb14f" d="M67 30V14q0-3 3-3h11q3 0 3 3v30Z"/>
  <rect x="65" y="9" width="21" height="11" rx="4" fill="#fff2b3" stroke-width="4"/>
  <path d="M6 43 43 10Q51 3 60 10l37 33q6 5 0 12-4 6-11 1L52 27 17 56Q9 61 5 55q-5-7 1-12Z" fill="url(#nrHomeRoof)"/>
  <path fill="none" stroke="#ffb99a" stroke-width="4" d="M10 44 45 14q6-5 12 0l32 27"/>
  <path d="m20 36 13-11" stroke="white" stroke-width="5"/>
  <path d="m40 19 1-1" stroke="#fff" stroke-width="4"/>
  <path d="M37 88V68a15 15 0 0 1 30 0v20Z" fill="#126584"/>
  <path d="M41 86V68q0-11 11-11 10 0 10 11v18Z" fill="url(#nrHomeDoor)" stroke="none"/>
  <path d="M44 71v-4q0-5 6-6" fill="none" stroke="#ebfffd" stroke-width="3.2"/>
  <circle cx="57" cy="74" r="3.2" fill="#ffe978" stroke-width="1.9"/>
  <rect x="29" y="85" width="46" height="9" rx="4" fill="#c6ccff" stroke-width="4"/>
  <path d="M35 88h24" stroke="#fff" stroke-width="2.6"/>
  <path d="M51 28 56 36 65 38 59 45 60 54 51 50 43 54 44 45 37 38 46 36Z" fill="url(#nrHomeStar)" stroke-width="3.2"/>
  <path d="m87 58 3 9 9 3-9 4-3 9-4-9-9-4 9-3Z" fill="url(#nrHomeStar)" stroke="#803319" stroke-width="2"/>
 </g>
</svg>`

const tool=(body:string)=>`<svg class="bag-tool-art" viewBox="0 0 40 40" fill="none" aria-hidden="true" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.6">${body}</svg>`
export const bagMark=(expanded:boolean)=>tool(`
 <path d="M10 13V8q0-5 5-5h6q5 0 5 5v2M6 16q0-7 7-7h9q7 0 7 7v17q0 3-3 3H9q-3 0-3-3Z"/>
 <path d="M11 34v-9q0-3 3-3h7q3 0 3 3v9M13 15h9M16 27h3"/>
 <path stroke="var(--nr-aqua)" stroke-width="3.2" d="${expanded?'m26 5v8h8m-8 0L36 3':'M28 4h8v8m0-8L26 14'}"/>
`)
export const equipMark=tool(`
 <path d="M16 34H9V20l-4 1-3-10 10-5q5 9 12 0l9 4-2 6M9 29h6"/>
 <path fill="currentColor" stroke-width="1" d="M27 15h7l-6 8h8L21 38l3-11h-7Z"/>
 <path d="M33 2v6m-3-3h6" stroke-width="2.2"/>
`)
