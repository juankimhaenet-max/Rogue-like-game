import {Score,bearing,dist,shift,turn,type Point} from './spells'

// These routes keep the host skill's silhouette. The ingredient changes the
// attack path, timing and size. Colour alone never changes how a hit lands.
export function alternatePattern(s:Score,g:Point,at:Point){
 const a=bearing(g,at),d=Math.sqrt(dist(g,at)),side=a+turn/4
 switch(s.shape){
  case 'popup':
   s.pop(at,97)
   for(let i=0;i<4;i++)s.pop(shift(at,i*turn/4,97),69,.09+i*.06)
   break
  case 'mirrorguard':
   s.wave(g,140,0,.22)
   s.use('arc')
   s.link(shift(at,-turn/4,190),at,31,.08)
   for(const i of [-1,1])s.ray(at,side+(i<0?Math.PI:0),153,26,.17)
   break
  case 'frostcache':
   s.fly(g,a,d+147,33,0,.18)
   for(let i=-1;i<=1;i++)s.fly(at,a+i*.63,194,27,.16,.24)
   break
  case 'hotpatch':
   for(const i of [-1,1]){
    const wing=shift(shift(at,a,59),side,i*52)
    s.fly(g,bearing(g,wing),Math.sqrt(dist(g,wing)),37,0,.23)
    s.fly(wing,bearing(wing,g),Math.sqrt(dist(g,wing)),32,.26,.27)
   }
   s.pop(at,93,.21)
   break
  case 'sparkjump':
   s.link(g,at,27)
   for(let i=0;i<4;i++)s.ray(at,a+i*turn/4+.6,188,31,.13)
   s.pop(at,84,.24)
   break
  case 'sunray':
   s.sweep(g,a-.52,Math.min(555,d+174),1.04,0,.24)
   s.ray(g,a,d+130,58,.13)
   s.wave(at,152,.22,.31)
   break
  case 'cursorbolt':
   for(let i=-1;i<=1;i++){
    const p=shift(g,side,i*37)
    s.fly(p,bearing(p,at),Math.sqrt(dist(p,at))+174,29,(i+1)*.094,.23)
   }
   break
  case 'returnkey':
   s.fly(g,a,d+60,29,0,.18)
   s.use('blade')
   s.wheel(at,a,60,39,turn,.16,.34)
   s.fly(shift(at,a,60),a+Math.PI,d+60,31,.49,.18)
   break
  case 'zipwell':
   s.pull(at,151,0,.3)
   s.use('disc')
   for(const sign of [-1,1])s.fly(shift(at,side,sign*142),side+(sign===1?Math.PI:0),149,57,.25,.18)
   s.pop(at,92,.4)
   break
  case 'bitmine':
   s.use('flame')
   for(let i=-2;i<=2;i++)s.pop(shift(at,a+i*.67,67),76,(i+2)*.081)
   break
  case 'shadowcopy':
   for(let i=0;i<4;i++){
    const ghost=shift(shift(g,side,(-1)**i*47),a,i*d/5)
    s.ray(ghost,bearing(ghost,at),Math.sqrt(dist(ghost,at))+89,26,i*.106)
   }
   break
  case 'prismbeam':{
   let last=g
   for(let i=0;i<3;i++){
    const p=shift(shift(g,a,d*(i+1)/3),side,i===2?0:i?-46:46)
    s.link(last,p,26,i*.066);last=p
   }
   s.use('arc')
   s.link(shift(at,-turn/4,164),at,31,.22)
   s.wave(at,99,.26)
   break
  }
  case 'bassquake':
   for(let i=1;i<=3;i++)s.wave(shift(g,a,i*d/3),98+11*i,i*.081,.175)
   break
  case 'timestop':
   s.pop(at,151)
   s.sweep(at,-turn/4,172,turn,.07,.47)
   s.wheel(at,-turn/4,143,27,turn,.07,.47)
   break
  case 'portalgate':
   for(let i=-1;i<=1;i++){
    const gate=shift(shift(at,side,i*59),a,-196)
    s.ray(gate,a,392,32,.05+.08*Math.abs(i))
   }
   s.pop(at,68,.21)
   break
  case 'pixelsky':
   s.fly(shift(at,-1.24,207),Math.PI-1.24,207,43,0,.19)
   s.pop(at,109,.19)
   for(let i=0;i<5;i++)s.fly(at,a+turn*i/5,154,27,.21,.25)
   break
 }
 return s
}

// A linked route needs two different draw cards. Pairings are directional:
// only the Lv.3 host cycles to this form; its partner still casts normally.
export function linkedPattern(s:Score,g:Point,at:Point){
 const a=bearing(g,at),d=Math.sqrt(dist(g,at)),side=a+turn/4
 switch(s.shape){
  case 'popup':
   s.pop(at,115)
   s.use('frost')
   for(let i=0;i<8;i++)s.fly(at,turn*i/8,147,19,.17,.23)
   break
  case 'mirrorguard':
   s.wave(g,167,0,.26)
   s.use('heart')
   for(let i=0;i<3;i++)s.wheel(g,a+turn*i/3,102,32,turn*.82,.07,.48)
   break
  case 'frostcache':
   for(const i of [-1,1]){
    const angle=-turn/4+i*.73
    s.fly(shift(at,angle,178),angle+Math.PI,178,38,0,.26)
   }
   s.pop(at,144,.24)
   s.wave(at,174,.31,.27)
   break
  case 'hotpatch':
   for(let i=0;i<3;i++)s.wave(at,90+27*i,.16*i,.24)
   s.use('frost')
   s.sweep(at,a,134,-turn,.02,.49)
   break
  case 'sparkjump':{
   const p=[0,1,2].map(i=>shift(at,a+turn*i/3,82))
   p.forEach((v,i)=>s.link(v,p[(i+1)%3],25,.066*i))
   s.use('rocket')
   p.forEach((v,i)=>s.pop(v,89,.18+.07*i))
   break
  }
  case 'sunray':
   s.link(g,at,36)
   for(let i=0;i<6;i++)s.ray(at,a+.33+turn*i/6,244,24,.15+.026*(i%2))
   break
  case 'cursorbolt':
   for(let i=0;i<3;i++){
    const angle=a+turn*i/3
    s.fly(shift(at,angle,182),angle+Math.PI,240,28,.07,.27)
   }
   s.pop(at,79,.28)
   break
  case 'returnkey':{
   const bend=shift(at,side,117)
   s.fly(g,a,d,27,0,.18)
   s.fly(at,side,117,27,.18,.13)
   s.fly(bend,bearing(bend,g),Math.sqrt(dist(bend,g)),27,.31,.2)
   s.use('arc')
   s.link(g,at,19,.17);s.link(at,bend,19,.3);s.link(bend,g,19,.41)
   break
  }
  case 'zipwell':
   s.pull(at,184,0,.31)
   s.use('flame')
   for(let i=0;i<4;i++)s.pop(shift(at,a+turn*i/4,81),67,.17+.04*i)
   s.pop(at,104,.4)
   break
  case 'bitmine':
   s.use('void')
   s.pull(at,137,0,.29)
   s.use('rocket')
   s.pop(at,74,.19);s.pop(at,138,.37)
   break
  case 'shadowcopy':
   for(const i of [-1,1])s.ray(shift(g,side,i*42),a,d+174,36,.064)
   s.use('blade')
   s.pop(at,98,.22)
   break
  case 'prismbeam':{
   const gate=Array.from({length:6},(_,i)=>shift(at,a+turn*i/6,121))
   for(let i=0;i<3;i++)s.link(gate[i],gate[i+3],21,.068*i)
   s.use('void')
   gate.forEach((v,i)=>s.link(v,gate[(i+1)%6],17,.14+.031*i))
   break
  }
  case 'bassquake':
   for(let i=0;i<3;i++)s.wave(g,161+40*i,.12*i,.31)
   s.use('disc')
   s.pop(at,87,.24)
   break
  case 'timestop':
   s.pop(at,139)
   s.use('disc')
   for(const i of [-1,1])s.wheel(at,a,101+i*34,34,turn*i*1.15,.05,.58)
   break
  case 'portalgate':
   for(const i of [-1,1]){
    const p=shift(at,side,i*116)
    s.link(p,at,25)
    s.use('note');s.wave(p,144,.08,.23)
   }
   s.wave(at,212,.31,.27)
   break
  case 'pixelsky':
   for(let i=0;i<4;i++){
    const p=shift(at,a,(i-1)*72)
    s.use('key');s.link(g,p,12,.081*i,.5)
    s.use('flame');s.fly(shift(p,-1.23,174),Math.PI-1.23,174,27,i*.081+.035,.16)
    s.pop(p,83,.19+i*.081)
   }
   break
 }
 return s
}
