import training from '../data/autoTraining.json'
import {bossBadge} from './rushGlyphs'
import {keyboardHit} from './keyboardHit'
// The menu and the field share one transparent, four-by-four icon sheet.
const cells=['keyboard','heart','coins','shoe','magnet','shield','cup','bag','bolt','relic','book','clock','map','gear','cross','switch'] as const
type LobbyIcon=typeof cells[number]|'boss'|'critical'
// Tiny silhouettes, also used at 16 px on the stat sheet.
const badges={
 cross:`<g transform="rotate(37 24 24)" stroke-width="2.7">
 <rect x="3" y="13" width="42" height="24" rx="4" fill="#416bbd"/>
 <rect x="3" y="11" width="42" height="22" rx="4" fill="#b0f8ff"/>
 <path d="M7 16h4m4 0h4m4 0h4m4 0h4m-26 5h4m4 0h4m4 0h4m4 0h4M9 27h3m4 0h17" stroke="#1b315f" stroke-width="3"/>
 <path d="M38 16h2v5h-3" fill="none" stroke="#e94e7b" stroke-width="3.6"/></g>
 <path d="M31 2 11 26h10L10 46l30-28H29L43 2Z" fill="#ff9426" stroke-width="3.4"/>
 <path d="M32 4 16 24h8l-6 12 16-16h-9L38 4Z" stroke="none" fill="#ffe554"/>
 <path d="M32 6 20 21" stroke="white" stroke-width="2.1"/>`,
 critical:`<path d="M24 3l5 11 14-7-7 13 10 5-13 4 5 15-14-10-13 10 3-13-12-2 10-10L5 8l14 6Z" fill="#ff7359" stroke-width="3"/>
 <circle cx="23" cy="24" r="12" fill="#ffd239" stroke-width="2.5"/>
 <path d="M22 13h5l-2 13h-4ZM21 29h4v4h-4Z" fill="#3f1631" stroke="none"/>
 <path d="M31 11 35 5M37 16l7-3" stroke="#fff9b1" stroke-width="3"/>`
}
export function lobbyIcon(name:LobbyIcon){
 if(name==='cross'||name==='critical')return `<i class="lobby-icon art-${name}" aria-hidden="true"><svg class="rush-badge" viewBox="0 0 48 48" stroke="#091328" stroke-linejoin="round" stroke-linecap="round">${badges[name]}</svg></i>`
 if(name==='boss')return '<i class="lobby-icon art-boss" aria-hidden="true">'+bossBadge+'</i>'
 if(name==='keyboard')return '<i aria-hidden="true" class="lobby-icon signature-art"></i>'
 const n=cells.indexOf(name)
 return '<i aria-hidden="true" class="lobby-icon art-'+name+'" style="background-position:'+n%4*100/3+'% '+Math.floor(n/4)*100/3+'%"></i>'
}
const trainingArt:Record<string,string>={
 crit:'<circle cx="24" cy="24" r="17" fill="#ff5789"/><circle cx="24" cy="24" r="11" fill="#fff6bf"/><circle cx="24" cy="24" r="4" fill="#ff3f76"/><path stroke="#fee867" d="M24 1v10M24 37v10M1 24h10M37 24h10"/>',
 restore:'<path fill="#56f0af" d="M16 5h16v11h11v16H32v11H16V32H5V16h11z"/><path stroke="#dcffdc" d="M22 11v11H11"/><path fill="#ffdc54" d="m38 3 2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>',
 armor:'<path fill="#83b7ff" d="M15 4q9 12 18 0l12 10-7 10v17H10V24L3 14z"/><path fill="#4678cf" d="M11 24h26v9H11z"/><path fill="#9ff8ff" d="m24 15 9 8-9 15-9-15z"/>'
}
export const upgradeIcon=(n:number)=>{
 const icon=training[n].icon,art=trainingArt[icon]
 return art?'<i class="lobby-icon" aria-hidden="true" style="background:none"><svg class="rush-badge" viewBox="0 0 48 48" stroke="#10112b" stroke-width="3" stroke-linejoin="round">'+art+'</svg></i>':lobbyIcon(icon as LobbyIcon)
}
export function railIcon(tab:number,ready:boolean){
 if(tab===7)return '<i class="lobby-icon draw-machine" aria-hidden="true"></i>'
 if(tab===3&&ready)return keyboardHit
 return lobbyIcon((['cup','bag','cross','bolt','relic'] as const)[tab-1])
}
export const walletGem='<svg aria-hidden="true" viewBox="0 0 44 40"><path d="M2 13 11 2H33L42 13 22 38Z" stroke="#100e30" stroke-width="3" stroke-linejoin="round" fill="#2c76fc"/><path d="M4 13 12 4H32L40 13Z" fill="#9ff8ff"/><path d="M4 13H40L22 35Z" fill="#4179ff"/><path d="M4 13 22 35 14 13ZM31 13 22 35 40 13Z" fill="#66d6ff"/><path d="M14 13 22 4 31 13Z" fill="white"/><path d="M14 13 22 35 31 13Z" fill="#14b4ff"/><path d="M12 4 14 13 22 4ZM32 4 31 13 22 4Z" fill="#3eaaff"/><path d="M13 9 16 13 13 18 10 13Z" fill="white"/></svg>'
