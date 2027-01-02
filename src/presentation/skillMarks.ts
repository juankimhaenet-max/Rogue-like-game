// The silhouette and key colour belong to the skill, not its position in a list.
// All coordinates share a 64px canvas. No fragment IDs or external SVG assets.
import {allCombos,fieldSkills} from '../domain/arsenal'

const ink='#161234',white='#fffdf2',ice='#b5ffff',gold='#ffda48',pink='#ff5899'
const swatches={
 key:['#3ff3ff','#2987fe','#153780'],ink:['#ffd43d','#ff7b39','#8e282e'],
 sound:['#ff8be2','#ed3b97','#781c70'],hot:['#ff8650','#ff364d','#911b44'],
 chill:['#88faff','#35b5f3','#194fa9'],heal:['#84ffc1','#00cb92','#096478'],
 toxic:['#ceff50','#62d954','#1b6662'],pulse:['#c9a1ff','#9261ff','#4720a6'],
 steel:['#cce9ff','#7c90ff','#313478']
} satisfies Record<string,[string,string,string]>
type Theme=keyof typeof swatches
const path=(d:string,c:string=white,w=0,s=ink)=>'<path d="'+d+'" fill="'+c+'" stroke="'+(w?s:'none')+'" stroke-width="'+w+'"/>'
const solid=(d:string,c:string,w=3.6)=>path(d,c,w)
const line=(d:string,c=white,w=3.5)=>path(d,'none',w,c)
const dot=(x:number,y:number,r:number,c=white,w=0)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+ink+'" stroke-width="'+w+'"/>'
const move=(g:string,x:number,y:number,k=1,deg=0)=>'<g transform="translate('+x+' '+y+') rotate('+deg+') scale('+k+') translate(-32 -32)">'+g+'</g>'
const shine=(x:number,y:number,k=1)=>move(path('M32 22L35 29 42 32 35 35 32 42 29 35 22 32 29 29Z'),x,y,k)
const star=(c:string)=>solid('M32 6 40 22 58 25 45 38 48 56 32 48 15 56 18 38 6 25 24 22Z',c)+path('M32 10 33 32 11 27 26 25Z','#ffffff8a')
const bolt=(c=gold)=>solid('M32 7H51L37 25H54L19 58 27 37H12Z',c)+path('M34 10H43L30 28H22Z')
const heart=(c=pink)=>solid('M32 56 11 34C-1 16 19 4 32 19C45 3 66 17 53 34Z',c)+path('M12 27Q12 15 25 19L19 22 15 30Z')
const cross=(c=white)=>solid('M25 8H39V24H55V39H39V55H25V39H9V24H25Z',c,3.8)
const shield=(a:string,b:string)=>solid('M32 6Q43 13 55 12L52 37Q49 48 32 58Q14 49 11 36L8 12Q21 13 32 6Z',a)+path('M32 10 32 53Q48 42 48 36L51 16Q42 17 32 10',b)+line('M14 25L13 17 25 14',white,3)
const key=(a:string,b:string,s:string)=>solid('M10 17Q10 11 17 11H47Q54 11 54 17L57 45Q58 53 48 53H16Q6 53 7 45Z',b)+solid('M14 16Q14 10 20 10H44Q50 10 50 16L52 36Q52 42 45 42H19Q12 42 12 36Z',a,3)+line('M17 23V18Q17 14 22 14H31',white,3)+s
const enter=(a:string,b:string)=>key(a,b,solid('M39 18H45V30H29V35L19 27 29 19V24H39Z',white,2.5))
const target=(a:string)=>dot(32,32,20,a,4)+dot(32,32,11,ink)+dot(32,32,6,pink,1)+line('M32 7V17M32 47V57M7 32H17M47 32H57',ink,7)+line('M32 7V17M32 47V57M7 32H17M47 32H57',white,3)
const flame=(a:string,b:string)=>solid('M30 57C11 55 5 37 16 21L20 31Q32 19 26 5Q45 10 44 29L50 19C65 39 51 57 30 57Z',b)+path('M32 54Q12 50 24 33L28 37Q36 29 34 20Q51 39 40 50Z',a)+path('M30 51Q24 49 32 37Q40 46 34 51Z')
const drop=(c:string)=>solid('M31 6C29 17 10 27 13 42C18 63 50 61 51 40Q50 29 31 6Z',c)+path('M17 39Q18 29 30 23Q24 29 23 39Q21 45 17 39')
const note=(a:string,b:string)=>solid('M23 17 53 8V39C54 53 30 55 34 41Q36 35 45 35V23L30 27V46C28 58 5 59 10 46Q13 40 23 41Z',a)+line('M27 21L48 15',white,3)+path('M13 52Q23 52 27 45Q26 55 13 52M37 46Q47 45 50 38Q51 49 37 46',b)
const speaker=(a:string,b:string)=>solid('M16 6H48Q53 6 53 11V52Q53 58 47 58H17Q11 58 11 52V12Q11 6 16 6Z',b)+dot(32,17,6,a,3)+dot(32,39,14,a,3.2)+dot(32,39,7,ink)+dot(30,36,2)
const wings=(a:string)=>solid('M39 22L59 7Q62 24 51 28L58 27Q53 41 39 39ZM25 22L5 7Q2 24 13 28L6 27Q11 41 25 39Z',a)
const cursor=(a:string,b:string)=>solid('M14 8 54 30 37 34 48 51 38 57 27 39 15 53Z',a)+path('M18 15 24 19 19 42Z')+path('M30 30 48 30 36 33 45 49 40 52Z',b)
const chip=(a:string,b:string)=>line('M21 7V57M32 7V57M43 7V57M7 21H57M7 32H57M7 43H57',ink,7)+line('M21 7V57M32 7V57M43 7V57M7 21H57M7 32H57M7 43H57',gold,3)+solid('M13 13H51V51H13Z',b,3)+solid('M20 20H44V44H20Z',a,3)+path('M23 23H39L23 34Z')
const paper=(a:string,b:string)=>solid('M5 25 58 7 39 56 28 40 18 49 17 34Z',a)+path('M18 33L51 13 28 38 20 45Z',b,2)+path('M10 25 45 14 17 29Z')
const brush=(a:string,b:string)=>solid('M20 36Q16 33 22 27L47 8Q55 3 57 12Q57 15 54 18L34 41Z',a)+path('M24 29L50 10 32 32Z')+solid('M25 24 41 38 33 46 17 32Z',white,2.8)+solid('M19 29C5 32 17 43 6 49Q27 61 36 44Z',b)+path('M15 45Q19 41 17 36L24 40 22 47Z')
const wave=(a:string)=>line('M7 34H16L22 19 30 49 38 11 45 34H57',ink,9)+line('M7 34H16L22 19 30 49 38 11 45 34H57',a,4.5)
const disc=(a:string,b:string)=>solid('M31 12L43 6 43 17 56 19 49 29 58 37 47 42 49 55 36 51 27 59 22 48 9 49 14 37 5 30 16 24 16 11 27 17Z',a)+dot(32,32,13,b,3)+dot(32,32,6,ink)+path('M12 29 20 26 17 33ZM37 16 40 11 41 18Z')
const arrow=(a:string)=>solid('M9 24H32V12L56 32 32 52V40H9Z',a)
const lines=(a:string)=>line('M6 19H23M9 30H18M6 43H21',a,4)
const ring=(a:string)=>line('M12 29A21 21 0 1 1 17 47',ink,11)+line('M12 29A21 21 0 1 1 17 47',a,6)+solid('M4 24L13 39 26 23Z',a,3)
const burst=(a:string,b:string)=>solid('M9 9 27 17 35 4 41 21 58 15 49 32 60 41 40 42 39 59 26 46 9 53 15 37 4 28 20 25Z',b)+move(star(a),32,33,.6,13)
type Mark=[Theme,(a:string,b:string,c:string)=>string]
const icons:Record<string,Mark>={
 cursorbolt:['key',(a,b)=>move(target(gold),45,17,.63)+move(cursor(a,b),27,37,.91,63)+line('M8 28L15 25M36 55L39 48',white,3)],
 returnkey:['heal',(a,b)=>dot(32,32,22,b,3.7)+dot(32,32,16,a)+dot(32,32,8,ink)+solid('M13 37Q22 58 46 38L39 32 60 28 55 50 50 45Q29 66 13 37Z',gold,2.6)+line('M18 26Q21 15 35 17',white,3.5)],
 zipwell:['pulse',(a,b)=>solid('M7 12Q48 13 57 34T27 51Q12 40 23 24Q8 28 7 44Q-1 20 30 13Q40 12 49 6L43 17L57 14Z',a,3)+dot(32,31,18,b,3.2)+dot(32,31,11,ink)+line('M9 34Q27 51 52 31M40 19L33 26',white,3)+shine(47,20,.82)],
 bitmine:['hot',(a,b)=>line('M14 15L50 50M9 32H55M15 50L49 17',ink,8)+dot(32,34,21,b,4)+solid('M9 33H55L57 42H7Z',a,3)+dot(32,31,12,gold,3)+dot(32,31,6,ink)+line('M23 15V9H42V15',ink,5)+shine(41,19,.64)],
 shadowcopy:['steel',(a,b)=>move(chip(a,b),20,24,.64,-8)+move(chip(ice,b),42,35,.73,14)+move(arrow(white),25,43,.6,12)],
 prismbeam:['pulse',(a,b)=>line('M7 36H33M38 34L58 18M34 36H59M37 37L55 51',ink,8)+line('M7 36H33',white,4)+line('M38 34L58 18',gold,4)+line('M34 36H59',ice,4)+line('M37 37L55 51',pink,4)+solid('M28 6 47 48 8 53Z',b,3.4)+path('M28 11 27 40 12 49Z',ice)+path('M27 40 43 46 29 14Z',a)+shine(29,37,.83)],
 bassquake:['sound',(a,b)=>move(speaker(a,b),32,31,.86,-9)+line('M8 27Q1 37 12 49M53 17Q63 29 56 40',ice,4)+move(note(gold,b),45,43,.57,9)],
 timestop:['chill',(a,b)=>solid('M24 5H40V14H24Z',gold,3)+dot(32,35,24,gold,4)+dot(32,35,18,b,3)+line('M32 21V35L43 42',ink,7)+line('M32 21V35L43 42',white,3)+dot(32,35,4,a,2)+shine(14,18)+shine(50,45,.72)],
 portalgate:['pulse',(a,b)=>solid('M20 6Q39 9 26 50Q17 65 7 50Q-1 21 20 6Z',ice,3)+solid('M45 7Q71 28 55 53Q43 62 37 48Q26 16 45 7Z',a,3)+path('M15 47Q6 30 21 15Q25 26 15 47M45 15Q62 36 49 48Q39 40 45 15Z',ink)+move(arrow(gold),32,32,.79,-16)+shine(40,12,.79)],
 pixelsky:['hot',(a,b)=>solid('M7 37Q5 20 32 12L29 20 59 4 51 38 46 32Q39 66 12 51Z',b,3.5)+path('M11 32 30 20 24 29 52 11 36 37Z',gold)+move(star(gold),24,39,.72,7)+shine(12,14,.73)+shine(51,49,.67)],
 popup:['hot',(a,b)=>move(solid('M6 10H57V51H6Z',ice)+solid('M6 10H57V22H6Z',b)+dot(14,16,2.4)+dot(21,16,2.4),31,31,.94,-9)+move(burst(gold,a),39,40,.8)+line('M33 34L45 45M45 34L33 45',ink,4)],
 mirrorguard:['heal',(a,b)=>move(shield(ice,b),22,32,.78,-13)+move(shield(a,b),39,32,.88,8)+move(bolt(white),39,31,.52,6)+shine(16,9)],
 frostcache:['chill',(a,b)=>solid('M9 23 35 9 55 19 53 42 29 55 9 43Z',b)+path('M10 24 35 11 53 19 28 32Z',ice)+path('M11 26 27 34 28 52 11 42Z',a)+line('M18 29 29 36 40 29 M18 42 29 36 40 43 M29 24V49',white,3.6)+shine(48,18)],
 hotpatch:['sound',(a,b)=>move(heart(pink),30,32,.98,-8)+move(cross(white),38,36,.64)+shine(51,12)+line('M10 38H5M14 45H9',a,3)],
 sparkjump:['pulse',(a,b)=>solid('M9 35 18 9 51 22 46 53Z',b)+line('M7 36 18 9 51 22 46 53 7 36',a,4)+dot(10,36,6,ice,3)+dot(51,22,6,ice,3)+move(bolt(gold),31,32,.94,7)],
 sunray:['ink',(a,b)=>solid('M40 13 51 25 13 59 4 51Z',b,3)+path('M43 16 48 22 8 55Z',white)+move(solid('M4 24H59V40H4Z',a)+solid('M19 20H44V44H19Z',b)+dot(32,32,9,white,3.3),42,21,.83,44)+move(star(gold),14,48,.54)+shine(48,44)],
 attack:['hot',(a,b)=>move(arrow(b),32,36,.97,-90)+move(arrow(gold),32,23,.78,-90)+shine(47,13,.66)],
 haste:['key',(a,b)=>move(key(a,b,move(bolt(gold),32,26,.54)),33,32,.98,-9)],
 crit:['key',a=>target(a)+shine(47,15,.8)],
 power:['sound',(a,b)=>wave(a)+move(star(gold),46,19,.5,12)],
 hp:['heal',(a,b)=>solid('M13 12H51V52H13Z',b)+line('M19 6V13M30 6V13M43 6V13M19 51V58M30 51V58M43 51V58',a,5)+move(heart(),32,32,.6)+move(cross(white),33,31,.28)],
 speed:['key',(a,b)=>lines(ice)+solid('M17 23 29 9 40 25 55 30 59 41 53 48 14 48 12 37 23 36Z',b)+path('M15 41Q45 46 56 35L54 45H16Z',white)+line('M27 23L34 31M35 27L39 32',a,3)],
 armor:['steel',(a,b)=>shield(a,b)+solid('M17 25H47V37H17Z','#5364ae',2.5)+line('M20 31H44M26 26V30M37 32V35',white,2)],
 evade:['pulse',(a,b)=>lines(a)+move(cursor(b,a),31,34,.87,47)+move(cursor(white,a),42,31,.8,47)],
 extra:['key',(a,b)=>move(key(a,b,line('M21 26H43M32 15V37',ink,5)),31,33,.94,-10)+shine(49,12,.75)],
 burst:['key',(a,b)=>move(cursor(b,a),23,35,.81,-5)+move(cursor(white,a),40,31,.83,-5)+line('M25 5V12M40 6L36 12M48 15L42 19',gold,3)],
 pierce:['ink',(a,b)=>solid('M8 54 16 24 40 14 50 23 39 47Z',a)+solid('M31 15 42 6 58 21 49 33Z',b)+line('M9 54L29 34',ink,3)+dot(29,34,5,white,2.5)+path('M19 27 32 21 14 43Z')],
 chain:['key',a=>dot(14,17,9,a,3.5)+dot(50,46,9,a,3.5)+line('M18 20L44 43',ink,9)+move(bolt(a),32,32,.95,6)],
 splash:['toxic',(a,b)=>burst(a,b)+move(drop(white),33,32,.47,9)],
 track:['key',(a,b)=>line('M13 47Q36 55 45 19',white,3)+dot(13,47,6,b,3)+move(paper(a,b),40,24,.75,1)+shine(12,18,.66)],
 range:['ink',(a,b)=>line('M10 22V10H22M42 10H54V22M10 42V54H22M42 54H54V42',a,5)+move(arrow(white),31,33,.84,-45)+dot(21,44,6,b,3)],
 boom:['hot',(a,b)=>burst(gold,b)+path('M24 24H35V35H24ZM36 34H42V40H36ZM31 17H38V22H31Z')],
 fire:['hot',(a,b)=>flame(gold,b)+path('M8 12H15V19H8ZM49 5H55V11H49Z',a)],
 cold:['chill',a=>line('M32 8V56M11 20L53 44M53 20L11 44',ink,10)+line('M32 8V56M11 20L53 44M53 20L11 44M24 12L32 19 40 12M24 52L32 45 40 52M11 30L19 25 18 16M53 30L45 25 46 16M11 34L19 39 18 48M53 34L45 39 46 48',a,4)+dot(32,32,7,white,2.5)],
 bolt:['chill',(a,b)=>line('M11 15H25M42 48H56',ice,4)+bolt(gold)+shine(48,34,.6)],
 poison:['toxic',(a,b)=>move(drop(a),32,31,1.02)+path('M17 37L28 41Q25 51 17 42ZM46 37L35 41Q38 51 46 42ZM29 49H35L32 45Z',ink)+dot(45,12,5,b,2.5)],
 bleed:['hot',(a,b)=>solid('M6 26 39 7 56 32 23 51Z',white)+solid('M6 26 39 7 13 37Z',a,2)+line('M12 43L48 20',b,5)+move(drop(pink),46,44,.56)],
 curse:['toxic',(a,b)=>solid('M12 35 24 26 20 15Q20 4 32 4T44 15L40 26 52 35V44H12Z',b)+solid('M8 41H56V52H8Z',a)+path('M17 37L29 29 25 13H30L34 30Z')+move(heart(pink),41,20,.46)],
 leech:['heal',(a,b)=>move(heart(pink),28,30,.87,-10)+move(drop(a),44,41,.73,8)],
 regen:['heal',(a,b)=>move(heart(a),32,30,1.03)+move(wave(white),32,34,.78)],
 shield:['heal',(a,b)=>dot(32,32,24,b,4)+dot(32,32,20,a)+dot(33,33,17,'#3875b5')+path('M16 30Q17 15 33 15L30 20Q23 21 21 29Z')+move(shield(white,ice),35,35,.48)+shine(52,16,.7)],
 phase:['pulse',(a,b)=>solid('M6 40 32 27 58 40 32 54Z',b)+solid('M6 29 32 15 58 29 32 43Z',a)+solid('M6 19 32 6 58 19 32 33Z',white)+path('M13 19L32 10V28Z',a)],
 revive:['heal',a=>ring(a)+move(heart(),32,31,.5)],
 harvest:['heal',(a,b)=>ring(b)+move(drop(a),32,31,.88)+move(cross(white),32,35,.36)+shine(49,14,.8)],
 thorns:['steel',(a,b)=>shield(a,b)+move(arrow(white),32,30,.67,-146)+line('M35 35L42 43',ink,3)],
 pet:['chill',(a,b)=>wings(b)+solid('M7 45L32 4 57 45 32 36Z',a)+path('M32 10 38 30 26 30Z',white)+line('M26 44V54M38 44V54',gold,4)],
 drone:['steel',(a,b)=>wings(white)+move(shield(a,b),32,34,.81)+path('M20 28H43V36L32 38 20 36Z',ink)+line('M24 32H29M37 32H40',ice,3)],
 medic:['heal',(a,b)=>wings(a)+solid('M17 17H47L52 37 32 52 12 37Z',white)+move(cross(pink),32,32,.66)+line('M14 10H50',b,4)],
 elemental:['hot',(a,b)=>move(flame(gold,b),21,44,.66,-145)+move(paper(white,a),36,26,.86)],
 orbit:['ink',(a,b)=>disc(a,b)+shine(46,14,.62)],
 fury:['hot',(a,b)=>chip(a,b)+move(bolt(gold),31,31,.8)],
 rush:['pulse',(a,b)=>lines(a)+move(arrow(b),25,32,.72)+move(arrow(white),40,32,.78)],
 assassin:['key',(a,b)=>move(target(a),29,35,.91)+move(burst(gold,b),45,19,.58)],
 stack:['hot',(a,b)=>move(flame(a,b),20,37,.66,-11)+move(flame(a,b),45,36,.63,18)+move(flame(gold,a),31,30,.79)],
 surge:['hot',(a,b)=>dot(32,32,22,a,4)+dot(32,32,17,ink)+line('M17 29L21 30M31 16V20M44 25L47 22',gold,4)+line('M32 34L44 18',white,4)+dot(32,34,5,b,2)],
 reset:['pulse',(a,b)=>ring(a)+solid('M31 24 20 32 31 40ZM43 24 32 32 43 40Z',white,2.5)],
 push:['key',(a,b)=>solid('M22 11H56V52H22L4 32Z',b)+solid('M23 11H55V44H23L8 29Z',a,2.6)+line('M26 19L43 36M43 19L26 36',ink,6)+line('M26 19L43 36M43 19L26 36',white,3)],
 repeat:['key',(a,b)=>move(enter(white,b),24,24,.77,-12)+move(enter(a,b),41,41,.76,8)],
 coat:['ink',(a,b)=>line('M7 44L40 10M16 52L48 18',pink,7)+move(brush(a,'#65fbff'),35,34,.94,9)],
 twin:['ink',(a,b)=>move(brush(a,pink),25,26,.8,-8)+move(brush(a,'#6efbff'),41,40,.8,-8)],
 bass:['sound',(a,b)=>move(speaker(a,b),32,31,.86)+line('M8 25Q3 34 9 44M56 25Q61 34 55 44',ice,3.2)],
 solo:['sound',(a,b)=>move(star(gold),22,41,.78,-15)+solid('M18 36L45 10 55 19 29 45Z',b)+line('M23 39L49 14',white,2.7)+solid('M38 13L51 5 59 17 49 24Z',a,2.7)],
 hunter:['key',(a,b)=>target(a)+solid('M17 7L26 13 32 4 38 13 47 7 44 21H20Z',gold,3)],
 execute:['toxic',(a,b)=>solid('M12 18H52L47 56H17Z',b)+solid('M8 10H23V6H41V10H56V20H8Z',a)+line('M24 29L40 45M40 29L24 45',ink,6)+line('M24 29L40 45M40 29L24 45',white,3)],
 reserve:['steel',(a,b)=>solid('M14 13H24V7H40V13H50V57H14Z',b)+path('M18 32H46V53H18Z',a)+move(bolt(gold),32,34,.77)]
}
// The three careers have their own silhouettes even at the 24px lobby scale.
const auto:Record<string,Mark>={
 enter:['key',(a,b)=>move(enter(a,b),31,32,1,-12)+shine(47,13,.8)],
 twin:['key',(a,b)=>move(key(white,b,line('M23 26H41M32 17V35',ink,5)),22,24,.74,-14)+move(enter(a,b),42,41,.71,15)],
 back:['key',(a,b)=>move(icons.push[1](a,b,ink),33,32,.88,-8)+lines(ice)],
 guard:['key',(a,b)=>shield(a,b)+move(bolt(gold),31,30,.62)],
 keys:['key',(a,b)=>move(enter(a,b),39,16,.58,20)+move(enter(white,b),21,32,.64,-13)+move(enter(a,b),44,46,.58,-24)],
 crash:['key',(a,b)=>burst(a,b)+move(enter(gold,'#ff714f'),32,32,.69,-6)],
 brush:['ink',(a,b)=>move(drop('#56f3ff'),17,18,.48,-30)+move(drop(pink),49,43,.5,28)+brush(a,pink)],
 drops:['ink',a=>move(drop(a),17,26,.62,-22)+move(drop('#47faff'),48,26,.62,22)+move(drop(pink),31,39,.74)],
 mark:['ink',(a,b)=>burst(a,b)+line('M19 32L28 42 46 23',ink,10)+line('M19 32L28 42 46 23',white,5)],
 rain:['ink',a=>solid('M11 30Q3 17 18 14Q23 2 38 10Q54 7 57 24Q56 30 51 30Z',white)+[pink,'#51ffff',a].map((c,i)=>move(drop(c),14+i*16,44,.44,18)).join('')],
 bomb:['ink',(a,b)=>dot(29,36,21,pink,4)+path('M10 36Q18 41 24 30T48 34Q40 57 22 53Z','#59efff')+solid('M27 14L40 9 44 18 30 22Z',a,2.6)+move(burst(a,b),48,12,.44)+dot(21,25,4)],
 prism:['ink',(a,b)=>move(line('M8 48V27M16 55V23M24 55V24M32 53V23',pink,7)+line('M16 55V23M32 53V23',a,7)+line('M24 55V24',ice,7)+solid('M8 12H47V24H8Z',pink)+line('M12 15H38',white,3)+line('M49 17H55V33H43V51',ink,7)+line('M49 17H55V33H43V51',white,3)+solid('M39 38H48V55H39Z',b,2),33,31,.94,14)],
 star:['sound',(a,b)=>move(star(a),28,31,1,-10)+move(note(gold,b),38,32,.75)+shine(47,12,.76)],
 notes:['sound',(a,b)=>note(a,b)+move(star(gold),14,18,.44,-9)],
 bass:['sound',(a,b)=>speaker(a,b)+move(bolt(gold),46,40,.65)],
 heart:['sound',(a,b)=>heart(a)+move(cross(ice),32,32,.54)+shine(48,15,.55)],
 loop:['sound',(a,b)=>ring(a)+move(note(white,b),31,33,.61)],
 meteor:['sound',(a,b)=>solid('M10 34L43 4 39 16 59 7 45 37 53 33 34 55Z',b)+move(star(gold),25,38,.77,-19)+shine(45,21,.67)]
}
function face(key:string,mark:Mark,kind:string,pair?:Mark){
 const [main,draw]=mark,colors=swatches[main],a=colors[0],b=colors[1]
 const second=pair?swatches[pair[0]]:colors
 const c=pair?gold:a,figure=draw(...colors)
 const art=pair?move(figure,26.5,27,.87,-7)+dot(46,46,15.5,ink,1.5)+dot(46,46,14,second[0])+dot(46,46,11.8,'#221951')+move(pair[1](...second),46,46,.45)+
  path('M6 48 16 53 26 48 26 54 16 59 6 54Z',gold)+shine(51,12,.8):figure
 return '<svg aria-hidden="true" class="'+kind+' skill-mark" data-glyph="'+key+'" viewBox="0 0 64 64" style="--mark:'+a+';--mix:'+second[0]+'" stroke-linecap="round" stroke-linejoin="round">'+
  '<rect x="1" y="1" width="62" height="62" rx="14" fill="#100c30"/><rect x="3" y="3" width="58" height="58" rx="12" fill="'+colors[2]+'" stroke="'+c+'" stroke-width="3"/>'+
  path('M5 44L43 5H54L6 54ZM17 59L57 19V27L25 59Z','#ffffff18')+
  path('M5 48Q30 33 59 38V49Q58 59 48 59H16Q6 59 5 48',ink+'62')+
  path('M6 24V15Q6 6 16 6H43Z','#ffffff24')+
  (pair?path('M15 60L60 14V50Q60 60 50 60Z',second[1]+'79'):'')+
  art+(pair?'':shine(52,11,.53))+
  line('M6 14Q8 6 16 6H25','#fffbeaa8',2.2)+'</svg>'
}
const get=(id:number)=>icons[fieldSkills[id].stat]
const compiled=new Map<string,string>()
function lazy(k:string,make:()=>string){
 let html=compiled.get(k)
 if(html===undefined){html=make();compiled.set(k,html)}
 return html
}
export const skillColor=(id:number)=>swatches[get(id)[0]][0]
export const skillMark=(id:number)=>lazy('s'+id,()=>face(fieldSkills[id].stat,get(id),'ability talent-art'))
export const moveMark=(art:string)=>lazy('m'+art,()=>face('auto-'+art,auto[art],'ability auto-glyph'))
export const evolvedMark=(id:number)=>lazy('c'+id,()=>{
 const {a,b}=allCombos[id]
 return face('pair-'+a+'-'+b,get(a),'combo-emblem ability',get(b))
})
