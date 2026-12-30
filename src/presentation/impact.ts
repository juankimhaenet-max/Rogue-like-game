// A short physical hit and spray of fizz. Reuse the game's sound context
// and the existing effects switch. No loops, network assets or music changes.
let noise:AudioBuffer|undefined,last=-1
export function playImpact(ctx:AudioContext,weight:number){
 const t=ctx.currentTime
 if(t-last<.14)return
 last=t
 if(!noise){
  noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.36),ctx.sampleRate)
  const ch=noise.getChannelData(0)
  let seed=89
  for(let i=0;i<ch.length;i++){
   seed=seed*16807%2147483647
   ch[i]=seed/1073741824-1
  }
 }
 const thump=ctx.createOscillator(),bass=ctx.createGain()
 thump.frequency.setValueAtTime(330+weight*35,t)
 thump.frequency.exponentialRampToValueAtTime(65,t+.12)
 bass.gain.setValueAtTime(.0001,t)
 bass.gain.linearRampToValueAtTime(.07+weight*.022,t+.006)
 bass.gain.exponentialRampToValueAtTime(.0001,t+.17)
 thump.connect(bass).connect(ctx.destination)
 thump.start(t);thump.stop(t+.18)
 const spray=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
 spray.buffer=noise
 filter.type='bandpass';filter.Q.value=2.7
 filter.frequency.setValueAtTime(1420,t+.015)
 filter.frequency.exponentialRampToValueAtTime(7900,t+.21)
 gain.gain.setValueAtTime(.0001,t)
 gain.gain.linearRampToValueAtTime(.035+.01*weight,t+.035)
 gain.gain.exponentialRampToValueAtTime(.0001,t+.22+.06*weight)
 spray.connect(filter).connect(gain).connect(ctx.destination)
 spray.start(t)
}
