import {boardSize} from '../domain/ranking'

// Render only after a successful authenticated read. These rows have no
// player, score, rank calculation, click handler or backing document.
export function vacancies(used:number,weekly=false){
 let html=''
 for(let n=used+1;n<=boardSize;n++){
  html+='<div class="rank-vacant" data-slot-number="'+n+'" aria-label="'+n+'위 빈자리"><em>'+n+(weekly?'위':'')+'</em><b>-</b><strong>-</strong></div>'
 }
 return html
}
