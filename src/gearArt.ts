import gear from './data/gear.json'
export const palette=['#ff6740','#42caff','#ab83ff','#ff77a5','#85d84b','#ffbd46']
const ink='#38212a',cream='#fff4d5',gold='#ffbd32',red='#ff4847',leaf='#7fd447',blue='#51d9ff',pink='#ff82ad',dark='#514062',brown='#cf713a'
const p=(d:string,f:string,w=2.6)=>'<path d="'+d+'" fill="'+f+'" stroke-width="'+w+'"/>'
const line=(d:string)=>p(d,'none',2)
const o=(x:number,y:number,r:number,f:string,h=r,w=2.4)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+h+'" fill="'+f+'" stroke-width="'+w+'"/>'
const group=(t:string,s:string)=>'<g transform="'+t+'">'+s+'</g>'
const at=(x:number,y:number,k:number,s:string)=>group('translate('+x+' '+y+') scale('+k+')',s)
const star=p('M0 -10 3 -4 10 -3 5 2 6 9 0 6 -6 9 -5 2 -10 -3 -3 -4Z',gold)
const heart=p('M0 9Q-15 -1 -8 -7Q-4 -10 0 -5Q5 -11 9 -6Q14 0 0 9',red)
const fish=p('M-8 0Q0 -11 9 -3L14 -7V7L9 3Q0 11 -8 0Z',blue)+o(-2,-1,1,ink)
const bow=p('M0 0Q-14 -15 -11 0Q-14 14 0 2Q14 14 11 0Q14 -15 0 0Z',red)+o(0,0,4,gold)
const carrot=p('M-3 -6Q-11 -15 -4 -15L0 -10Q4 -19 6 -14L4 -8Q13 -11 9 -6L3 -3Z',leaf)+p('M-9 -4Q0 -11 9 -4Q2 22 -2 13Z','#ff8b28')+line('M-7 0H-2M3 4H6')
const paw=o(0,4,8,pink,6)+[-8,0,8].map((x,i)=>o(x,i===1?-7:-4,3,pink,4,1.8)).join('')
const toast=p('M-10 10V-2Q-17 -12 0 -12Q17 -12 10 -2V10Z',brown)+p('M-7 7V-4Q-11 -9 0 -9Q11 -9 7 -4V7Z',cream,0)+p('M-4 -3 3 -5 5 1 -2 3Z',gold,1)
const egg=p('M-13 3Q-13 -3 -7 -5Q0 -16 7 -7Q17 1 11 7Q7 12 -6 10Q-14 10 -13 3Z',cream)+o(0,0,5,gold,5,1.6)
const berry=p('M-10 -5Q0 -10 10 -5Q12 3 0 12Q-13 3 -10 -5Z',red)+p('M-10 -6 -5 -11 0 -8 5 -11 10 -6 3 -6 0 -2 -4 -6Z',leaf,2)+line('M-5 0v1M5 0v1M0 5v1')
const faces=[egg,fish,paw,berry,star,toast]
const eyes=o(-5,0,1.6,ink,2.5,0)+o(5,0,1.6,ink,2.5,0)+line('M-2 3Q0 6 2 3')
function mascot(i:number){
 const c=palette[i]
 return [
 p('M-7 -6Q-12 -17 -4 -13Q0 -21 4 -13Q14 -17 7 -5',red)+o(0,0,13,cream,11)+eyes+p('M-4 2H4L0 6Z',gold,1.6),
 p('M-12 4Q-14 -6 -5 -8L-4 -16 5 -9Q15 -7 13 5Q0 17 -12 4',c)+p('M-10 4L-5 8 0 4 4 8 10 4Q0 17 -10 4',cream,1.5)+eyes,
 p('M-13 2 -11 -13 -4 -8H4L11 -13 13 2Q13 11 0 11Q-13 11 -13 2',dark)+o(-5,0,2,gold)+o(5,0,2,gold)+p('M-2 4H2L0 6Z',pink,1),
 p('M-9 -5C-17 -23 -4 -24 -2 -8H2C4 -24 17 -23 9 -5Q21 12 0 11Q-21 12 -9 -5',cream)+eyes,
 o(0,1,14,c,10)+[-6,6].map(x=>o(x,-6,6,cream)+o(x,-6,2,ink)).join('')+line('M-6 4Q0 9 6 4'),
 toast+eyes][i]
}
const drum=p('M18 31 9 39Q2 39 4 45Q5 48 9 47Q10 55 16 51Q20 49 16 44L25 36Z',cream)+p('M14 29Q13 16 27 8Q45 -2 51 17Q56 36 28 41Q14 42 14 29Z','#e67a2c')+p('M19 22Q25 9 37 10Q25 16 23 24Z',gold,0)+line('M32 30l3 -2M41 22l2 -2')
const stick=p('M6 45 30 19 38 26 14 53Z',brown)+line('M10 41l8 7M15 36l8 7')
function icon(id:number,i:number,c:string){
 const mark=faces[i],face=mascot(i)
 if(id>=48)return [
 drum+at(37,14,1.25,p('M-12 -7 -5 -1 0 -10 5 -1 12 -7 9 6H-9Z',gold)+o(0,1,2,red)),
 p('M18 10H38L52 48 28 42 4 48Z',blue)+p('M6 21Q6 10 16 11Q18 0 30 6Q44 2 45 14Q56 21 45 26L28 21Q10 33 6 21Z',cream)+at(28,26,.95,berry),
 p('M8 42 4 13 18 24 28 6 38 24 52 13 48 42Q28 50 8 42Z',gold)+line('M8 38H48')+at(28,30,.86,face),
 p('M8 48 11 29 25 44Z',gold)+group('rotate(43 30 26)',p('M15 41 8 48 11 28 20 23H40L48 48 37 40Z',red)+p('M18 41Q9 19 30 3Q50 19 41 41Z','#ff8e29')+o(30,26,7,blue)+line('M23 13H34')),
 p('M9 10 40 4 48 44 16 51Z',cream)+at(28,24,1.18,face)+at(34,41,.85,bow),
 o(28,31,20,brown)+p('M22 12V5H34V12Z',gold)+o(28,31,15,cream)+line('M28 19V31L36 34')+at(42,15,.84,toast),
 p('M24 31Q5 30 3 10L15 17 12 4 32 18Z',gold)+p('M15 14H34V24Q55 24 51 39H12Z',red)+o(20,44,6,blue)+o(42,44,6,blue)+at(26,26,.8,star),
 p('M6 30Q7 11 30 13Q42 16 42 31Q49 29 47 20L39 15 47 10 54 11Q56 41 38 45Q5 54 6 30',blue)+p('M7 34Q16 42 42 37Q40 49 18 46Q8 44 7 34Z',cream)+o(15,27,2,ink)+line('M20 11Q14 4 10 8M24 10Q25 2 30 5'),
 p('M14 35 45 4 52 11 20 43Z',gold)+p('M4 51 10 22 19 31 34 21 30 36 40 46Z',red)+at(20,39,.7,star)+line('M35 16l5 5M40 11l5 5'),
 p('M6 22H50V47H6Z',gold)+p('M6 32H50V39H6Z',pink)+p('M6 29Q1 15 28 14Q54 14 50 28Q46 35 40 28Q32 38 26 26Q18 36 15 26Q11 34 6 29Z',cream)+at(28,14,1,berry)
 ][id-48]
 if(id<6)return [drum,p('M5 16H45V32H27L20 48H9L14 31H5Z',blue)+p('M11 10H33V19H11ZM43 13H51V35H43Z',gold)+o(25,26,4,cream),stick+at(34,21,1.55,paw),stick+group('rotate(-53 33 21)',at(33,21,1.55,carrot)),stick+p('M18 17 31 4 52 23 38 37Z',leaf)+line('M23 13l20 19M27 9l20 19M24 22l13 -12M30 28l14 -12M35 33l14 -12'),stick+at(34,21,1.5,toast)+line('M7 28l20 19')][i]
 if(id<12)return [
 '',
 '',
 o(28,14,17,dark,10)+p('M11 14 10 3 23 9M45 14 46 3 33 9',c),
 '',p('M12 20Q12 -5 36 6Q47 8 44 22Z',gold),''][i]+p(['M6 15 19 8Q28 20 37 8L51 15 46 28 41 26 42 49H14L15 26 8 28Z','M3 18 20 6 28 16 36 6 53 18 47 30 41 26 43 49H13L15 26 9 30Z','M3 39 9 18 19 12 28 22 37 12 47 18 53 39 42 44 41 49H15L14 44Z','M11 7H19V16H37V7H45V25L51 49H5L11 25Z','M4 37 11 18 21 11 28 20 35 11 45 18 52 37 44 40 48 49H8L12 40Z','M9 11 19 6 28 24 37 6 47 11Q40 23 46 28V46L33 51 28 45 23 51 10 46V28Q16 23 9 11'][i],c)+at(28,32,.95,mark)+line('M17 44H39')

 if(id<18)return at(28,i===3?34:30,1.65,face)+p('M6 42Q27 38 50 42Q25 53 6 47Z',c)
 if(id<24)return p(['M12 42V16Q13 3 25 4Q39 4 39 23Q51 12 50 26L40 43Z','M12 42 4 13 17 18 22 4 31 16 42 7 41 26 52 20 39 43Z','M12 42Q2 27 7 17Q9 10 17 13Q20 0 29 10Q42 4 43 18Q56 18 39 43Z','M11 41Q4 8 23 6Q38 4 38 22Q55 12 47 32L38 43Z','M13 41 6 15Q9 9 15 17Q14 4 21 10Q25 0 30 9Q38 4 39 22Q53 11 48 28L39 43Z','M18 47 4 13 13 5 27 35 40 5 51 12 36 47Z'][i],c)+p('M11 40H41V51H11Z',cream)+at(25,25,.93,mark)
 if(id<30)return p('M6 5H14L28 26 42 5H50L32 35H24Z',c)+o(28,29,6,gold)+at(28,37,1.36,[egg,p('M-6 8Q-19 -6 -9 -6Q-5 -15 0 -9Q6 -15 9 -6Q19 -6 6 8Z',pink)+line('M0 7V-5M-3 6L-7 -3M3 6L7 -3'),o(0,0,11,gold)+line('M-4 -6H4M0 10V4')+o(0,3,2,ink),heart,[0,90,180,270].map(a=>group('rotate('+a+')',o(0,-6,5,leaf,6,1.5))).join('')+o(0,0,3,gold),o(-5,0,8,brown,10)+o(5,0,8,brown,10)+line('M-8 6L6 -6M8 6L-6 -6')][i])
 if(id<36)return o(28,30,21,c,19)+o(28,30,11,cream,10)+line('M11 34l4 -1M20 42l-2 4M36 42l3 4M42 33l4 1')+at(28,17,1.14,[p('M-8 5 -6 -6 -2 -2 1 -12Q17 4 3 10Q-5 12 -8 5',red),face,fish,bow,face,o(0,0,12,pink)+o(0,0,5,cream)+line('M-6 -5l1 -2M7 3l1 -2')][i])
 if(id<42)return p(['M10 8H32V30L49 34 53 43 40 41 36 50 25 43 9 48Z','M8 8H28L32 25 53 36 48 50 36 46 28 51 9 44Z','M8 17 25 10 34 28Q52 25 52 46H6Z','M6 29Q22 38 28 23Q44 10 52 42L47 48H7Z','M8 6H34L31 29Q53 28 51 47H8Z','M6 24Q18 14 26 23Q43 11 52 38L47 47H9Z'][i],c)+p(i<2?'M8 8H31V16H8Z':'M6 40H52L49 48H6Z',cream)+at(i===3?36:21,i===3?25:26,.84,i===3?carrot:mark)
 return line('M18 14Q18 -4 38 11')+p(['M5 14H51V48H5Z','M7 48Q3 17 22 14L24 4 35 13Q52 17 49 48Z','M9 49V19L8 5 21 13H35L48 5 47 49Z','M6 26Q28 -9 50 26L45 49H11Z','M7 43 11 18Q28 2 45 18L49 43Q28 55 7 43','M9 49V24Q-1 5 28 7Q57 5 47 24V49Z'][i],c)+p('M12 29Q28 25 44 29V44H12Z',cream)+at(28,27,1.05,i===2?fish:i===3?carrot:face)
}
const pictures=gear.map(({id,set})=>'<svg class="gear-art" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 56 56" stroke="'+ink+'" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">'+icon(id,set,palette[set])+'</svg>')
export const gearArt=(id:number)=>pictures[id]

