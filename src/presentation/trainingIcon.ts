const marks=[
 '<path fill="#b8eeff" d="M14 29 32 5 43 4 42 16 20 35Z"/><path stroke="white" d="m23 26 14-15"/><path stroke="#ec8742" stroke-width="6" d="m7 41 11-12"/><path fill="#ffce37" d="m6 26 5-5 16 16-5 5Z"/>',
 '<path fill="#ff4969" d="M24 42Q3 28 3 17C3 5 17 2 24 13 31 2 45 5 45 17Q45 28 24 42Z"/><path stroke="#ffcecc" d="M10 17q1-5 5-5"/>',
 '<circle fill="#ff9b19" cx="24" cy="24" r="20"/><circle fill="#ffde45" stroke="#ca7111" cx="24" cy="24" r="14"/><path fill="#fffac0" stroke="#e28b21" d="m24 13 8 11-8 11-8-11Z"/>',
 '<path fill="#77ebff" d="M3 15h15L28 4h15l-8 20-18 15H6l11-12H6l10-6Z"/><path fill="#fefcef" d="M21 43 36 24h9L32 43Z"/>',
 '<path fill="#ff5770" d="M4 7h13v19a7 7 0 0 0 14 0V7h13v19a20 20 0 0 1-40 0Z"/><path fill="#bdeffe" d="M4 6h13v10H4zM31 6h13v10H31z"/>',
 '<path fill="#7898ff" d="M24 3 44 11Q44 36 24 45 4 36 4 11Z"/><path fill="#bcefff" stroke="none" d="M24 9 10 15Q11 31 24 38Z"/><path fill="none" stroke="white" d="m16 23 6 6 11-12"/>'
]
export function trainingIcon(i:number){
 return '<svg class="training-icon" viewBox="0 0 48 48" aria-hidden="true" stroke="#1c1730" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round">'+marks[i]+'</svg>'
}
