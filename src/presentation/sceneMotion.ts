import {clearMoment} from './celebrations'
import {lively,play,pop} from './motion'

// Watch only the panel boundary. The 60 Hz fight, damage counters and live
// wallets can update underneath it without restarting a page transition.
export function mountScenes(panel:HTMLElement){
 let scene='',tab='',sheet=false
 const enter=()=>{
  const view=panel.hidden?'field':panel.classList[0]||'entry'
  const key=view==='base'?view+panel.dataset.room:view
  const current=panel.querySelector('article>nav :is([aria-current=page],[aria-pressed=true],.selected)')
  const name=current?.textContent||''
  const details=!!panel.querySelector('.gear-cover')
  const moved=key!==scene,changed=moved||name!==tab
  const item=details&&!sheet
  if(moved)clearMoment(true)
  if(moved)panel.parentElement?.querySelectorAll(':scope>.rush-cue').forEach(e=>{
   if((e as HTMLElement).dataset.cue!=='pick'||key!=='field')e.remove()
  })
  scene=key;tab=name;sheet=details
  if(!lively()||panel.hidden)return
  if(item){
   play(panel.querySelector('.gear-summary'),[{opacity:.6,translate:'0 5px'},{opacity:1,translate:'none'}],185)
   pop(panel.querySelector('.gear-summary>:first-child'),1.08)
  }
  const order=panel.querySelector<HTMLElement>('.checkout')
  if(order&&order.dataset.state==='earned'){
   pop(order.querySelector('.order-head>:first-child'),1.24)
   play(order.querySelector('h3'),[{translate:'0 4px',opacity:.4},{translate:'none',opacity:1}],205)
  }
  if(!changed)return
  const heading=panel.querySelector('.menu-art h2,.sortie-banner h2,.preferences h2')
  if(moved){
   play(heading,[{translate:'-12px 0',opacity:.35},{translate:'2px 0',offset:.74},{translate:'0 0',opacity:1}],255)
   play(panel.querySelector('.wallet-line,.lobby-top'),[{opacity:.55},{opacity:1}],155)
   if(view==='home'){
    pop(panel.querySelector('.map-open h2'),1.045)
    panel.parentElement?.querySelectorAll('.town-dock .lobby-icon').forEach((e,i)=>
     play(e,[{translate:'0 3px',opacity:.48},{translate:'0 -1px',offset:.7},{translate:'none',opacity:1}],170,i*17))
   }
   if(view==='loot'||view==='skillpick'){
    pop(panel.querySelector('.pick-level'))
    panel.querySelectorAll('.pick .pick-art').forEach((art,i)=>{
     play(art,[{scale:'.84',rotate:'-6deg',opacity:.62},{scale:'1.06',rotate:'2deg',offset:.59},{scale:'1',rotate:'0deg',opacity:1}],260,i*48)
    })
   }
   if(view==='debrief'){
    panel.querySelectorAll('.receipt .pay-row>span').forEach((e,i)=>pop(e,1.13,75+i*72))
   }
  }
  if(current)play(current,[{filter:'brightness(1.38)'},{filter:'brightness(1)'}],260)
  // Only decorative art moves; targets remain fixed, including during rapid taps.
  const icons=panel.querySelectorAll('.goal-picture,.gear-hero img,.move-cell i,.relic-deck .relic-icon,.pack-art,.pass-step:not(.closed) .pay-row,.library-row .ability,.entries>div>.ability,.sortie-banner .crew-frame')
  let i=0
  for(const icon of icons){
   play(icon,[{scale:'.86',opacity:.55},{scale:'1',opacity:1,offset:.59},{scale:'.987',offset:.78},{scale:'1'}],210,i*26)
   if(++i===6)break
  }
 }
 const panels=new MutationObserver(enter)
 panels.observe(panel,{childList:true,attributes:true,attributeFilter:['class','hidden','data-room']})
 enter()
}
