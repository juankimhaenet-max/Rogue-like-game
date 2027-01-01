import type {Position as P,Strike} from './bossSkills'
type Kit={
 origin:P,target:P,a:number,side:number,d:number,sign:number,rage:boolean,
 at:(p:P,angle:number,d:number)=>P,
 create:(shape:Strike['shape'],p:P,delay:number,duration:number,r:number,angle?:number,length?:number)=>Strike,
 disc:(p:P,delay:number,r:number,ttl?:number)=>Strike,
 line:(p:P,angle:number,delay:number,r:number,length?:number,ttl?:number)=>Strike,
 dart:(p:P,a:number,delay:number,length?:number,speed?:number,r?:number)=>Strike,
 rush:(p:P,q:P,delay:number,duration:number)=>Strike,
 spread:(p:P,a:number,n:number,gap:number,delay:number)=>void
}

// All the follow-ups are scheduled when the cast begins. A strike that tracks
// movement freezes at the start of its own warning, including on AGI.
export function masteryPattern(id:string,kit:Kit){
 const {origin:o,target:p,a,side,d,sign:s,rage,at,create,disc,line,dart,rush,spread}=kit
 const pi=Math.PI,half=pi/2,slant=pi/4,twins=[-1,1]
 const flank=(q:P,k:number)=>at(q,side,k)
 const sweep=(q:P,angle:number,turn:number,t:number,length=406,duration=1.45)=>{
  create('sweep',q,t,duration,21,angle,length).turn=turn
 }
 const ripple=(q:P,dir:number,t:number,back=false,seconds=1.42)=>{
  const r=create('wave',q,t,seconds,21,dir,back?-387:387)
  r.inner=back?423:36;r.arc=rage?.44:.57
 }
 const halo=(q:P,dir:number,count:number,start:number,speed=242)=>{
  for(let j=0;j<count;j++)dart(q,dir+2*pi*j/count,start,396,speed,17)
 }
 const drop=(t:number,r:number)=>{disc(p,t,r).tracking=t>0}
 const fan=(dir:number,t:number,arc=.92)=>{create('fan',o,t,.33,Math.max(245,d+44),dir).arc=arc}
 switch(id){
  // 1 · Furnace
  case 'blastDoor':
   line(p,a,0,61,564,.38)
   for(const k of twins)line(flank(p,k*135),a,.96,69,564,.39)
   if(rage)disc(p,1.82,85)
   break
  case 'kiln':
   for(const k of twins)fan(a+k*.99,0,.63)
   for(const k of twins)line(p,a+slant*k,.79,34)
   disc(p,1.52,103);break
  case 'backdraft':
   fan(a,0,1.28)
   spread(o,a+pi,rage?6:4,.48,.76)
   sweep(o,a+s*.96,2.83*s,1.04);break
  case 'eruption':
   disc(o,0,157,.5)
   ripple(o,a-s*.72,.59)
   halo(o,a+slant,8,1.29);drop(2.08,78);break

  // 2 · Train
  case 'railGate':
   line(p,side,0,50)
   for(const k of twins)line(at(p,a,k*101),side,.8,53)
   if(rage)spread(o,a,3,.52,1.02)
   break
  case 'hailStop':{
   const point=at(p,a,58)
   rush(o,point,0,.38);disc(point,.44,99)
   halo(point,a,6,.8);break
  }
  case 'railFrost':
   for(let j=-1;j<=1;j++)line(flank(p,j*109),a,0,52,720,.6).fake=j===s
   for(let j=-1;j<=1;j++)line(flank(p,j*109),a,.98,49,720,.49).fake=!j
   line(p,side,1.84,35);break
  case 'terminal':{
   const depot=at(p,a,171)
   for(const k of twins)line(flank(p,k*142),a,0,63,685,.77)
   rush(o,depot,.88,.45);rush(depot,o,1.82,.49)
   for(const k of twins)dart(depot,a+pi+k*.42,1.69,406,258)
   break
  }

  // 3 · Forecast
  case 'blind':
   sweep(o,a-1.1*s,2.24*s,0)
   disc(p,.81,rage?88:71)
   break
  case 'forecast2':
   for(let j=0;j<3;j++)drop(j*.51,76)
   line(p,a+slant*s,1.65,35);break
  case 'parallax':
   for(const k of twins)line(flank(p,k*99),a,0,63).fake=k===s
   sweep(flank(o,-92*s),a-s*.64,s*2.77,.52,421,1.76)
   if(rage)drop(1.63,61)
   break
  case 'panopticon':
   for(let j=0;j<=2;j++)drop(j*.51,63)
   for(const k of twins)sweep(o,a+k*half-s*.75,2.22*s,1.06,431,1.89)
   break

  // 4 · Undersea
  case 'breakwater':
   ripple(o,a+s*.72,0);ripple(o,a-s*.45,.96)
   if(rage)disc(p,1.58,89)
   break
  case 'spiral':
   ripple(p,a+.35*s,0,true)
   line(p,side,1.63,43);if(rage)line(p,a,2.15,36)
   break
  case 'maelstrom':
   sweep(o,a-1.14*s,3.74*s,0,462,2.14)
   disc(o,1.18,120);disc(o,1.83,188)
   break
  case 'tsunami':
   ripple(o,a+s*.58,0,false,1.25);ripple(o,a-s*.66,1.17,true,1.26)
   for(const k of twins)disc(flank(p,k*95),2.29,68)
   drop(2.81,75);break

  // 5 · Chip press
  case 'conveyor':
   for(let j=-1;j<=1;j++)disc(at(p,a,j*110),.29*(1+s*j),75)
   line(p,side,1.26,34);break
  case 'solder':
   for(let j=0;j<3;j++)create('lane',p,0,.43,39,a+pi+j*2*pi/3,342)
   halo(p,a,6,.87);break
  case 'reject':
   for(const k of twins)line(flank(p,k*130),a,0,57,481,.36)
   line(p,a,.77,58,481,.37)
   for(const k of twins)line(flank(p,k*130),a,1.6,63,481,.4)
   break
  case 'circuit':
   for(const k of twins){
    line(flank(p,k*121),a,0,40,480,.79)
    line(at(p,a,k*121),side,.5,39,480,.78).fake=k===s
   }
   disc(p,1.54,112)
   line(p,a-slant*s,2.31,37);break

  // 6 · Text shredder
  case 'shred':
   for(const k of twins)sweep(o,a+k*1.05,-k*1.59,0,411,1.33)
   if(rage)disc(p,1.29,81)
   break
  case 'retake':
   for(let j=0;j<4;j++)drop(.42*j,68)
   disc(p,1.93,104);break
  case 'ash':
   for(let j=-1;j<=1;j++){
    const spot=at(p,a,j*127)
    for(const k of twins)disc(flank(spot,k*119),.21*(1+j*s),64,.67)
   }
   line(p,a+slant,1.46,47,668,.36);break
  case 'ellipsis':
   for(let j=0;j<=2;j++)drop(.5*j,84)
   sweep(o,a-s*1.21,3.02*s,1.31,495,1.68)
   line(p,a,2.47,35);break

  // 7 · Lost names
  case 'eclipse':
   disc(p,0,99)
   ripple(p,a+s*.56,.72);break
  case 'falseGrave':
   for(let k=-1;k<=1;k++)line(at(p,a,k*123),side,0,57,512,.74).fake=k===s
   disc(at(p,a,s*123),1.27,115)
   if(rage)disc(at(p,a,-s*123),1.4,82)
   break
  case 'funeral':
   for(let j=-2;j<=2;j++){
    const door=flank(at(p,a,j%2?241:-241),j*71)
    dart(door,j%2?a+pi:a,.21*(2+j*s),487,275,27)
   }
   disc(p,1.85,76);break
  case 'whiteout':
   disc(p,0,264,.86).inner=86
   ripple(p,a+s*1.4,1.04)
   for(let k=1;k<6;k++)dart(p,a+s*1.4+k*pi/3,1.58,382,245,17)
   break

  // 8 · Orbital station
  case 'meteor':
   for(let j=0;j<6;j++)disc(at(p,a+s*slant,(j-2)*78),j*.17,67,.34)
   if(rage)disc(p,1.57,76)
   break
  case 'pulse':{
   const pole=flank(p,128*s)
   rush(o,pole,0,.45);rush(pole,flank(p,-128*s),.82,.42)
   disc(p,1.47,122);break
  }
  case 'pulsar':
   for(let i=0;i<3;i++)sweep(o,a+s*(i*2*pi/3-.71),s*2.43,0,396,2.02)
   disc(o,.73,89,.94);break
  case 'blackout':{
   const moon=at(p,a,120)
   rush(o,moon,0,.49)
   disc(moon,.76,117)
   sweep(moon,a+pi/2*s,s*2.87,1.11,440,1.76)
   drop(2.43,69);break
  }

  // 9 · Synthetic audience
  case 'retweet':
   line(flank(p,s*73),a,0,79,565,.64)
   line(flank(p,-s*73),a,0,79,565,.64).fake=true
   line(flank(p,-s*73),a,1.35,79,565,.41)
   break
  case 'split':
   for(let j=0;j<2;j++){
    const dir=a+slant+j*half
    for(let k=-1;k<=1;k++)line(at(p,dir+half,k*121),dir,j*.91,50,525,.38).fake=k===(j?-s:s)
   }
   if(rage)disc(p,1.93,91)
   break
  case 'rewind':
   for(const k of twins){
    const q=flank(p,k*117)
    dart(at(q,a,-243),a,0,486,341,27)
    dart(at(q,a,243),a+pi,1.54,486,341,27)
   }
   line(p,side,1.07,37);break
  case 'ovation':
   for(const k of twins){
    line(at(p,a,k*154),side,0,66,648,.47)
    line(at(p,a,k*66),side,.65,64,648,.42)
   }
   for(const k of twins)line(at(p,a,k*152),side,1.82,69)
   line(p,a,2.44,28);break

  // 10 · Crown
  case 'decree':
   fan(a,0,1.14)
   ripple(o,a+1.4*s,.82)
   if(rage)disc(o,1,100)
   break
  case 'throne':
   for(const k of [0,1])line(p,a+k*half,0,30,566,.45)
   for(let j=0;j<4;j++)if(j!==(s>0?0:3))disc(at(p,a+slant+half*j,124),1,95)
   disc(p,1.73,102);break
  case 'usurp':
   disc(p,0,283,.68).inner=85
   fan(a,1.24,1.03)
   for(const k of twins)line(flank(p,k*133),a,2,55)
   break
  case 'lastWord':
   for(const k of [0,1])sweep(o,a+pi*k-.73*s,2.43*s,0,435,1.75)
   ripple(o,a+1.76*s,1.34,false,1.34)
   drop(2.5,112);break
  default:throw Error('Unknown guardian skill '+id)
 }
}
