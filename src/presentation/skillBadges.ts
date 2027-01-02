import {colors,skillRanks} from '../domain/ranks'
import './skillBadges.css'

// Keep element and character art distinct from the equipment-grade frame.
const shadow=['#32384f','#13503b','#12397f','#431076','#872f0d']
export const skillFrame=(rank:number)=>'--rim:'+colors[rank]+';--shade:'+shadow[rank]
export const gradeChip=(rank:number)=>'<span class="skill-grade" data-grade="'+skillRanks[rank]+'" style="'+skillFrame(rank)+'">'+skillRanks[rank]+'</span>'
export const newBadge='<span class="skill-new">NEW</span>'
// Keep the focused button (and its scroll position) when a detail sheet opens.
export function clearNewBadge(button:HTMLElement,caption=''){
 button.querySelector('.skill-new')?.replaceWith(caption)
 const label=button.getAttribute('aria-label')
 if(label)button.setAttribute('aria-label',label.replace(', NEW',''))
}
export const rankedIcon=(art:string,rank:number)=>'<span class="ranked-icon">'+art+gradeChip(rank)+'</span>'
