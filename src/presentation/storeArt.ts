// A new hire's ID, a night-shift snack crate and a ticket. No relic silhouettes.
const illustrations=[
 `<g transform="rotate(-10 40 40)">
  <path fill="#943cff" d="M28 1h10l6 13L54 1h11L45 28l-8-2z"/>
  <rect x="9" y="15" width="59" height="54" rx="9" fill="#fa8561"/>
  <rect x="9" y="12" width="59" height="52" rx="9" fill="#fff7dd"/>
  <path fill="#ff596c" d="M9 27v-6q0-9 9-9h41q9 0 9 9v6z"/>
  <rect x="30" y="8" width="18" height="12" rx="4" fill="#ffd645"/>
  <rect x="16" y="33" width="23" height="24" rx="4" fill="#53defc"/>
  <path fill="#5849dd" d="M18 56q9-17 19 0z"/><circle cx="27" cy="42" r="6" fill="#fff0ad"/>
  <path d="M46 36h14m-14 8h9" stroke="#6454bf" stroke-width="4"/>
  </g>
  <circle cx="57" cy="58" r="16" fill="#f4871e"/><circle cx="58" cy="56" r="13" fill="#ffd43c"/>
  <path fill="#ff9020" stroke="#fffa9d" d="m60 46-10 11h7l-2 9 11-13h-7z"/>`,
 `<g transform="rotate(10 51 32)">
  <path fill="#7ef1f4" d="m36 12 3 48h24l4-48z"/>
  <rect x="33" y="7" width="37" height="10" rx="4" fill="#fff4de"/>
  <path fill="#5953d7" d="m36 23 2 23h27l2-23z"/>
  <path fill="#ffda39" d="m54 22-11 14h7l-1 8 10-14h-6z"/>
  </g>
  <path fill="#ffbd44" d="M5 35 18 9l17 6 5 27z"/>
  <path fill="#fff2ca" d="m9 29 5-11 22 8 4 12z"/>
  <rect x="9" y="37" width="62" height="34" rx="6" fill="#4680ef"/>
  <rect x="6" y="34" width="68" height="11" rx="4" fill="#88edff"/>
  <path stroke="#2446bc" d="M16 51h9m30 0h9M16 59h7m34 0h7" stroke-width="4"/>
  <path fill="#fffaca" d="M27 55q0-12 12-14-5 15 14 14-1 13-14 13-11 0-12-13z"/>`,
 `<g transform="rotate(-22 40 40)">
  <path fill="#ed7a29" d="M5 21h70v15a8 8 0 0 0 0 16v15H5V52a8 8 0 0 0 0-16z"/>
  <path fill="#ffdc53" d="M5 15h70v15a8 8 0 0 0 0 16v15H5V46a8 8 0 0 0 0-16z"/>
  <path fill="#c13be0" d="M13 21h40v34H13v-6q12-11 0-22z"/>
  <path d="M60 21v34" stroke-dasharray="4 6"/>
  <path fill="#ffce2f" stroke="#fff5ab" d="m33 25 4 9 11 1-8 7 3 9-10-5-10 5 3-10-8-6 11-1z"/>
  </g>
  <path fill="#45fff7" d="M54 46h11v9h9v11h-9v9H54v-9h-9V55h9z"/>`
]
export function packArt(i:number){
 return '<div class="pack-art box-'+i+'"><svg viewBox="0 0 80 80" aria-hidden="true" fill="none" stroke="#210f47" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">'+illustrations[i]+
 '<path stroke="none" fill="#fffbd1" d="m10 4 2 6 6 2-6 2-2 6-2-6-6-2 6-2zM70 4l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/></svg></div>'
}
