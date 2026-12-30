import training from '../data/autoTraining.json'
// The menu and the field share one transparent, four-by-four icon sheet.
const cells=['keyboard','heart','coins','shoe','magnet','shield','cup','bag','bolt','relic','book','clock','map','gear','cross','switch'] as const
export function lobbyIcon(name:typeof cells[number]){
 if(name==='keyboard')return '<i aria-hidden="true" class="lobby-icon signature-art"></i>'
 const n=cells.indexOf(name)
 return '<i aria-hidden="true" class="lobby-icon art-'+name+'" style="background-position:'+n%4*100/3+'% '+Math.floor(n/4)*100/3+'%"></i>'
}
export const upgradeIcon=(n:number)=>lobbyIcon(training[n].icon as typeof cells[number])
export function railIcon(tab:number,ready:boolean){
 if(tab===3&&ready)return '<svg aria-hidden="true" class="rush-go" viewBox="0 0 64 46" stroke-linejoin="round" stroke-linecap="round"><path d="M6 14h15M1 23h19M8 32h11" fill="none" stroke="#d7700c" stroke-width="5"/><path d="M23 6Q23 2 28 4L59 22Q62 24 58 27L28 44Q23 46 23 41Z" fill="#df6b1a" stroke="#33162c" stroke-width="4"/><path d="M22 4Q22 1 26 3L57 20Q60 22 56 24L26 41Q22 43 22 39Z" fill="#fffef1" stroke="#33162c" stroke-width="4"/><path d="M26 26 50 22 26 36Z" fill="#ffe8a3"/></svg>'
 return lobbyIcon((['cup','bag','cross','bolt','relic'] as const)[tab-1])
}
export const walletGem='<svg aria-hidden="true" viewBox="0 0 44 40"><path d="M2 13 11 2H33L42 13 22 38Z" stroke="#100e30" stroke-width="3" stroke-linejoin="round" fill="#2c76fc"/><path d="M4 13 12 4H32L40 13Z" fill="#9ff8ff"/><path d="M4 13H40L22 35Z" fill="#4179ff"/><path d="M4 13 22 35 14 13ZM31 13 22 35 40 13Z" fill="#66d6ff"/><path d="M14 13 22 4 31 13Z" fill="white"/><path d="M14 13 22 35 31 13Z" fill="#14b4ff"/><path d="M12 4 14 13 22 4ZM32 4 31 13 22 4Z" fill="#3eaaff"/><path d="M13 9 16 13 13 18 10 13Z" fill="white"/></svg>'
