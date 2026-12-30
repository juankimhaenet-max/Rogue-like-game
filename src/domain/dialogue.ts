import keyon from '../data/dialogue/keyon.json'
import tint from '../data/dialogue/tint.json'
import riff from '../data/dialogue/riff.json'

export const voices=[keyon,tint,riff]

// Use a separate draw so talking to a pilot never consumes a combat or loot roll.
export function chatterRandom(){
 return crypto.getRandomValues(new Uint32Array(1))[0]/2**32
}
export function makeDeck(pilot:number,random=chatterRandom){
 const {facts,personal}=voices[pilot]
 function shuffle(lines:string[]){
  for(let i=lines.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1)),line=lines[i]
   lines[i]=lines[j];lines[j]=line
  }
  return lines
 }
 let deck:string[]=[],last=''
 return ()=>{
  if(!deck.length){
   const notes=shuffle(Object.values(facts).flat())
   const asides=shuffle([...personal])
   // Open each group with a personal aside. Two separated facts in five
   // keep the voice conversational even when the player taps repeatedly.
   if(asides[0]===last)asides.push(asides.shift()!)
   for(let i=0;i<asides.length;i+=3){
    const [a,b,c]=asides.slice(i,i+3),d=notes.pop()!,e=notes.pop()!
    const order=Math.floor(random()*3)
    deck.push(...(order===0?[a,d,b,e,c]:order===1?[a,d,b,c,e]:[a,b,d,c,e]))
   }
  }
  last=deck.shift()!
  return last
 }
}
