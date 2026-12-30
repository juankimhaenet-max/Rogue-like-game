export const clamp=(n:number)=>Math.max(0,Math.min(1,n))
export const ease=(n:number)=>{const x=clamp(n);return x*x*(3-2*x)}
// All coordinates are local to the feet. Grip is the handle for the keyboard and
// brush, and the bridge for the guitar. The strumming hand moves across that bridge.
export type Pose=[hipX:number,hipY:number,lean:number,nod:number,gripX:number,gripY:number,angle:number,stance:number,pick:number]
const key:Pose=[0,-26,.06,-.05,9,-33,-.57,13,0]
const tint:Pose=[0,-26,-.04,.06,11,-38,-.93,12,0]
const riff:Pose=[0,-26,-.07,.07,-3,-31,-.41,15,-4]
export const ready=[key,tint,riff]
type Stroke=[wind:Pose,hit:Pose,follow:Pose]
// Downbeat, return stroke, signature. The character's hips lead each swing.
export const strokes:Stroke[][]=[
 [
  [[-6,-23,-.22,.16,-16,-39,-2.28,16,0],[8,-22,.28,-.22,29,-34,-.12,19,0],[9,-21,.33,-.19,25,-30,.26,19,0]],
  [[-4,-21,.19,-.12,0,-25,.3,15,0],[7,-26,.13,-.16,28,-32,-.26,18,0],[6,-28,-.13,.16,21,-44,-.88,17,0]],
  [[-9,-20,-.39,.25,-21,-43,-2.34,18,0],[12,-21,.36,-.3,33,-34,-.05,22,0],[11,-18,.44,-.26,30,-26,.29,23,0]]
 ],[
  [[-6,-25,-.24,.13,-13,-43,-2.06,13,0],[5,-24,.21,-.13,27,-36,-.15,16,0],[8,-21,.29,-.18,24,-28,.34,17,0]],
  [[-5,-20,.14,-.04,-1,-26,.38,16,0],[5,-25,-.04,.06,26,-36,-.21,17,0],[3,-30,-.18,.04,18,-47,-.82,15,0]],
  [[-7,-21,-.28,.16,-13,-38,-2.62,16,0],[7,-31,.24,-.21,29,-41,-.16,19,0],[11,-24,.31,-.14,28,-30,.37,20,0]]
 ],[
  [[-4,-28,-.21,.04,-6,-34,-.49,15,-16],[2,-23,.19,.04,0,-30,-.24,18,3],[4,-21,.28,.09,2,-30,-.21,19,13]],
  [[1,-22,.16,.14,0,-29,-.18,18,14],[-1,-26,-.15,.03,-4,-32,-.42,16,-3],[-3,-29,-.23,-.01,-4,-35,-.56,16,-14]],
  [[-6,-22,.18,.21,-5,-32,-.18,17,-19],[0,-29,-.32,-.04,-4,-36,-.57,21,2],[3,-25,-.19,-.14,-2,-32,-.67,22,16]]
 ]
]
export function blend(a:Pose,b:Pose,t:number):Pose{
 if(t<=0)return a
 if(t>=1)return b
 return a.map((n,i)=>n+(b[i]-n)*t) as Pose
}
