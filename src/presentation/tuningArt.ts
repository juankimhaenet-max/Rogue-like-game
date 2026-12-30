// Tiny, high-contrast tools for the three stations. All paths are drawn here
// to keep the icons legible at 22px and usable in the offline build.
const badge=(body:string)=>`<svg class="tune-badge" viewBox="0 0 48 48" aria-hidden="true" stroke="#161038" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`
export const stationArt={
 upgrade:badge(`<path fill="#ffae24" d="M7 33 24 22l17 11v8L24 31 7 41Z"/><path fill="#fff788" stroke="none" d="m9 34 15-9 15 9v2L24 28 9 36Z"/>
  <path fill="#28b999" d="M4 23 24 3l20 20h-9v9l-11-7-11 7v-9Z"/>
  <path fill="#76ffbb" stroke="none" d="M8 21 24 6l16 15h-8v6l-8-5-8 5v-6Z"/>
  <path fill="none" stroke="#f7ffec" stroke-width="3" d="m15 19 9-9 5 5"/>
  <path fill="#ffed6f" stroke-width="1.6" d="m39 2 1.6 5L46 9l-5.4 1.6L39 16l-2-5.4L32 9l5-2Z"/>`),
 fusion:badge(`<path fill="#8551eb" d="M3 19 13 10l12 7 1 19-11 7L3 33Z"/>
  <path fill="#ee92fc" d="M3 19 13 10l12 7-10 9Z"/><path fill="#b383ff" d="m3 19 12 7v17L3 33Z"/>
  <path fill="#6172ef" d="m20 16 12-8 13 8v17l-13 9-12-9Z"/>
  <path fill="#90f8ff" d="m20 16 12-8 13 8-13 8Z"/><path fill="#5bcbf5" d="m20 16 12 8v18l-12-9Z"/>
  <path fill="#fff5a5" stroke-width="2.1" d="m23 1 2.6 9L34 13l-8.4 2.7L23 25l-3-9.3-8.5-2.7 8.5-3Z"/>
  <path stroke="#fff" stroke-width="2.8" d="m24 23 4 3v5"/>`),
 salvage:badge(`<path fill="#f38039" d="M6 26h36l-5 17H11Z"/>
  <path fill="#ffcc5f" d="M4 23h40v8H4Z"/>
  <path stroke="#fff4be" stroke-width="2.5" d="M8 26h18"/>
  <path fill="#9be5ff" d="M6 10 17 6l4 12-12 4Z"/><path fill="#ff8465" d="m28 4 13 6-6 12-10-7Z"/>
  <path fill="#d299ff" d="m18 17 8-6 6 9-9 5Z"/><path fill="none" stroke-width="2" d="M14 35h19m-16 4h13"/>
  <path stroke="#fff7cf" stroke-width="2" d="m10 12 5-2m15-2 6 3"/>`)
}
