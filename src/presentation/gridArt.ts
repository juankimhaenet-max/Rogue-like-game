import {grid} from '../domain/powerGrid'

// Shared vector art for the map markers, the HUD and the mission recap.
export function stationArt(i:number,part='device'){
 const {kind,color,light,metal}=grid.stations[i]
 const ink='#121329'
 const path=(d:string,fill:string,w=5,stroke=ink)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+(w?stroke:'none')+'" stroke-width="'+w+'"/>'
 const gloss=(d:string,fill=light)=>path(d,fill,0)
 const line=(d:string,fill=light,w=4)=>path(d,'none',w,fill)
 const ring=(x:number,y:number,r:number,fill:string,w=5)=>path('M'+(x-r)+' '+y+'a'+r+' '+r+' 0 1 0 '+2*r+' 0a'+r+' '+r+' 0 1 0 -'+2*r+' 0Z',fill,w)
 const energy='M54 28 32 55H48L42 74 68 45H53Z'
 const diamond='M50 13 84 50 50 87 16 50Z'
 const pins=path('M28 40V10H39V40ZM61 40V10H72V40Z','#fff8df')
 let s=''
 switch(part==='device'?kind:part){
  case 'plug':case 'mirror':
   s=pins+path('M40 89V72Q21 68 20 47H80Q79 70 60 72V89Z',metal)+
    path(kind==='plug'?'M14 32H86V47L75 64 50 74 25 64 14 47Z':'M22 32H78L88 46 70 68 50 76 30 68 12 46Z',color)+
    line('M22 40H77M43 80H57')+path(energy,light,3)
   break
  case 'rail':
   s=path('M12 50 23 39H78L89 50V82L79 91H22L12 81Z',metal)+
    path('M13 50H87V76H13Z',color)+path('M38 65 44 28H56L63 65Z','#d8f4ff')+
    path('M23 10H78L85 20 78 32H23L16 20Z',color)+gloss('M25 14H74V20H25Z')+
    line('M22 59 29 64 22 69M77 59 70 64 77 69',ink,5)
   break
  case 'scan':
   s=path('M10 20H25L33 10H68L76 20H90V80H76L66 90H34L24 80H10Z',metal)+
    path('M4 50Q50-10 96 50Q50 110 4 50Z',light)+ring(50,50,21,color)+ring(50,50,9,ink,3)+ring(58,42,6,'#fff',0)
   break
  case 'valve':
   s=path('M24 23 36 11H66L79 24V81H24Z',metal)+ring(50,50,40,color)+ring(50,50,28,ink,3)+
    line('M26 26 74 74M26 74 74 26M16 50H84M50 16V84',color,8)+ring(50,50,13,light)+line('M20 34Q33 11 61 16')
   break
  case 'belt':
   s=path('M6 23H94V34H6ZM6 45H94V56H6ZM6 66H94V77H6Z','#defffe',4)+
    path('M18 13H82V87H18Z',metal)+path('M27 25H73V75H27Z',color,4)+
    path('M50 31 66 52 50 70 34 52Z',light,3)+gloss('M26 17H54V21H26Z')
   break
  case 'erase':
   s=path('M6 63 57 10 94 46 50 90H32Z',color)+path('M6 63 29 40 64 76 50 90H32Z','#fff9da')+
    line('M39 40 59 20 78 39')+line('M65 88H88M76 76H91',light,6)
   break
  case 'word':
   s=path('M20 9H62L84 30V90H20Z',metal)+path('M62 9V31H84Z',color,4)+line('M33 38H52M33 51H66M33 66H59',light,6)
   break
  case 'memory':
   s=path('M9 84 18 57Q15 12 50 12Q85 12 82 57L91 84 65 75 50 91 35 75Z',light)+
    path('M27 38Q51 29 73 38V58Q50 68 27 58Z',metal)+line('M42 42V53M59 42V53',light,6)+ring(79,24,8,color,3)
   break
  case 'tomb':
   s=path('M18 76V41Q18 11 50 11Q82 11 82 41V76Z',metal)+path('M12 75H88V88H12Z',color)+
    line('M35 42H65M50 28V60',light,9)
   break
  case 'orbit':
   s=path('M6 29H94V70H6Z',metal)+line('M10 50H90M19 34V66M81 34V66',light,3)+
    path('M26 32 51 13 73 32V70L51 87 26 70Z',color)+ring(50,51,15,metal,4)+ring(48,48,7,light,0)
   break
  case 'seal':
   s=path(diamond,metal)+path('M50 24 73 50 50 76 27 50Z',color,3)+path(energy,light,2)
   break
  case 'crown':
   s=path('M7 20 33 37 50 8 67 37 93 20 81 77 50 89 19 77Z',metal)+
    line('M12 26 34 44 50 17 66 44 88 26M22 69 50 79 78 69','#ffd66b',6)+
    path('M50 31 68 53 50 74 32 53Z',color,3)+gloss('M50 40 56 52 49 62 42 53Z','#fff')
   break
 }
 return '<svg viewBox="0 0 100 100" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">'+s+'</svg>'
}
