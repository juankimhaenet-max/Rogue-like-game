import tracks from '../data/score.json'

export type Track=keyof typeof tracks
export type Channel='music'|'fx'
type Mix={music:boolean,fx:boolean,musicLevel:number,fxLevel:number,home:Track}
const key='nr-audio'
const bounded=(n:number,otherwise:number)=>Number.isFinite(n)&&n>=1&&n<=100?Math.round(n):otherwise
function read():Mix{
 let s:Partial<Mix>={}
 try{s=JSON.parse(localStorage.getItem(key)||'null')||{}}catch{}
 return {
  music:s.music!==false,fx:s.fx!==false,
  musicLevel:bounded(s.musicLevel!,55),fxLevel:bounded(s.fxLevel!,70),
  home:typeof s.home==='string'&&Object.hasOwn(tracks,s.home)?s.home:'marquee'
 }
}
export const volume=read()
export const silent=()=>!volume.music&&!volume.fx
export const percentage=(k:Channel)=>volume[k]?volume[k==='music'?'musicLevel':'fxLevel']:0
const listeners=new Set<()=>void>()
export function onMix(fn:()=>void){
 listeners.add(fn)
 return ()=>listeners.delete(fn)
}
function commit(){
 for(const refresh of listeners)refresh()
 try{localStorage.setItem(key,JSON.stringify(volume));return true}catch{return false}
}
export function setSound(k:Channel|'all'){
 if(k==='all')volume.music=volume.fx=silent()
 else volume[k]=!volume[k]
 return commit()
}
export function setLevel(k:Channel,n:number){
 const field=k==='music'?'musicLevel':'fxLevel'
 volume[k]=n>0
 if(n>0)volume[field]=bounded(n,volume[field])
 return commit()
}
export function chooseHome(t:Track){
 volume.home=t
 return commit()
}
