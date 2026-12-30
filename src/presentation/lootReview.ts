import {reportNames,type LootReport,type ReportKind} from '../domain/lootReport'
import {gear,sets,slots,grades,colors,type Profile,type Gear} from '../meta'
import {gearArt} from '../gearArt'
import {equipmentDialog} from './gearStudio'

const kinds=Object.keys(reportNames) as ReportKind[]
export function lootLinks(report?:LootReport){
 if(!report)return ''
 return '<div class="loot-links">'+kinds.map(k=>'<button data-loot="'+k+'" '+(!report[k].length?'disabled':'')+'>'+reportNames[k]+'<b>'+report[k].length+' ›</b></button>').join('')+'</div>'
}
export function bindLoot(panel:HTMLElement,report:LootReport|undefined,s:Profile,open:(uid:number)=>void){
 if(!report)return
 for(const b of panel.querySelectorAll<HTMLButtonElement>('[data-loot]'))b.onclick=()=>{
  const k=b.dataset.loot as ReportKind
  const d=equipmentDialog(reportNames[k]+' · '+report[k].length)
  d.classList.add('loot-review','menu-detail')
  const list=document.createElement('div')
  list.className='loot-list'
  d.append(list)
  const pieces=new Map(s.bag.map(piece=>[piece.uid,piece]))
  function tile(id:number,piece?:Gear,hint=''){
   const line=document.createElement('button'),item=gear[id]
   line.innerHTML=gearArt(id)+'<div><strong>'+item.name+'</strong><small>'+sets[item.set].name+' · '+slots[item.slot]+'</small></div>'+
    (piece?'<b style="color:'+colors[piece.rank]+'">'+grades[piece.rank]+' +'+piece.lv+'<small>'+hint+'</small></b>':'<small>도감 등록<br>가방에 없음</small>')
   if(piece)line.onclick=()=>{d.close();open(piece.uid)}
   else line.disabled=true
   list.append(line)
  }
  if(k==='better'){
   list.insertAdjacentHTML('beforeend','<p>정산 당시 한 부위씩 교체했을 때의 기본 전투력 변화예요.</p>')
   for(const r of report.better)tile(r.id,pieces.get(r.uid),'+'+r.gain.toLocaleString('ko-KR'))
  }
  if(k==='discovered'){
   const fresh=new Set(report.ids)
   for(const id of report.discovered)tile(id,s.bag.find(g=>fresh.has(g.uid)&&g.id===id))
  }
  if(k==='outfits')for(const i of report.outfits){
   list.insertAdjacentHTML('beforeend','<p>'+sets[i].name+' · 8부위 장착 시 발동</p>')
   const family=s.bag.filter(g=>gear[g.id].set===i).sort((a,b)=>b.rank-a.rank||b.lv-a.lv)
   slots.forEach((_,slot)=>{
    const g=family.find(g=>gear[g.id].slot===slot)
    if(g)tile(g.id,g)
    else list.insertAdjacentHTML('beforeend','<p>'+slots[slot]+' · 가방에 없음</p>')
   })
  }
  d.showModal()
 }
}
