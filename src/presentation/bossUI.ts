import {bossSkills,bounded,type Cast} from '../domain/bossSkills'
import {rules} from '../domain/campaign'
import {grid} from '../domain/powerGrid'
import {guardian} from './guardians'
import {skillIcon} from './skillArt'
import './boss.css'

export function castLabel(c:Cast|undefined,t:number){
 if(!c)return ''
 const age=t-c.started
 if(age>=c.ends)return ''
 const charge=age<c.wind,theme=grid.stations[c.chapter]
 const fraction=charge?age/c.wind:1-(age-c.wind)/(c.ends-c.wind)
 return '<div class="cast-label" data-skill="'+c.skill.id+'" data-phase="'+(charge?'wind':'active')+
  '" style="--tint:'+theme.color+';--light:'+theme.light+'">'+skillIcon(c.chapter)+
  '<div>'+(c.rage?'<em>폭주</em> ':'')+c.skill.name+'</div><small>'+
  (charge?'시전 '+Math.max(.1,c.wind-age).toFixed(1)+'초':'발동')+
  '</small><i style="width:'+100*bounded(fraction)+'%"></i></div>'
}
export function guardianBook(chapter:number){
 return bossSkills.map((_,i)=>(i+chapter)%bossSkills.length).map(i=>{
  const item=grid.stations[i]
  return '<div class="guardian-note" style="--light:'+item.light+';--tint:'+item.color+'">'+
   '<header>'+guardian(i)+'<b>'+rules.chapters[i][1]+'</b><small>'+ (i+1)+'장 · '+rules.chapters[i][0]+'</small>'+skillIcon(i)+'</header>'+
   bossSkills[i].map((skill,j)=>'<button class="guardian-skill" data-chapter="'+i+'" data-index="'+j+'" aria-label="'+skill.name+' 회피 연습"><strong>'+skill.name+'</strong>'+skill.hint+'</button>').join('')+'</div>'
 }).join('')
}
