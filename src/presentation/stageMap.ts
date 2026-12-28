import {rules,sector,endStage,type Run} from '../domain/campaign'
import {sprite} from './monsters'

export function stageMap(dialog:HTMLDialogElement,run:Run){
 const current=sector(run)
 let chapter=current.chapter
 dialog.classList.add('stage-map')
 dialog.setAttribute('aria-label','스테이지 맵')
 const view=document.createElement('div')
 dialog.append(view)
 function draw(){
  const [name,boss,,color]=rules.chapters[chapter]
  const start=chapter*rules.length
  const count=Math.max(0,Math.min(rules.length,run.cleared-start))
  const nodes=Array.from({length:rules.length},(_,i)=>{
   const id=start+i+1,row=Math.floor(i/5),col=row%2?4-i%5:i%5
   return {id,x:10+20*col,y:8+16*row}
  })
  const points=nodes.map(n=>n.x+','+n.y)
  const path=(n:number,c:string)=>'<polyline points="'+points.slice(0,n).join(' ')+'" stroke="'+c+'" stroke-width="2.4" stroke-linejoin="round" fill="none"/>'
  view.innerHTML='<div class="map-summary landscape" data-area="'+chapter+'"><span>스테이지 맵　'+run.cleared+' / '+endStage+'</span></div>'+
   '<div class="map-title"><button aria-label="이전 챕터">‹</button><div>CH. '+(chapter+1)+'　'+name+'<br><small>'+count+' / '+rules.length+' 구역 해방</small></div><button aria-label="다음 챕터">›</button></div>'+
   '<div class="trail"><svg viewBox="0 0 100 96" preserveAspectRatio="none">'+path(nodes.length,'#ceb08b')+path(count+1,'#54b873')+'</svg>'+
   nodes.map(({id,x,y},i)=>{
    const state=id<=run.cleared?'해방':id===current.n?'현재':'잠김'
    return '<div style="left:'+x+'%;top:'+y+'%" data-state="'+state+'" aria-label="'+(i+1)+'구역 '+state+(id%5?'':' 보스')+'">'+(i+1)+(id%5?'':'<svg class="boss-pin" viewBox="0 0 24 20"><path fill="#ffce38" stroke="#71233b" stroke-width="2" d="M4 17 1 4 8 9 12 2 16 9 23 4 20 17Z"/></svg>')+'</div>'
   }).join('')+'</div><div class="map-key">🟢 해방　🟡 현재　⚪ 잠김　♛ 보스</div>'+
   '<div class="map-boss">'+sprite(chapter,false,color)+sprite(chapter,true,color)+'<div>챕터 보스<br>'+boss+'</div><button>내 위치</button></div>'
  const [prev,next,here]=view.querySelectorAll('button')
  prev.disabled=chapter===0;next.disabled=chapter===rules.chapters.length-1
  prev.onclick=()=>{chapter--;draw()}
  next.onclick=()=>{chapter++;draw()}
  here.onclick=()=>{chapter=current.chapter;draw()}
 }
 draw()
}
