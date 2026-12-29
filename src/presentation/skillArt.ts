import {grid} from '../domain/powerGrid'

// Readable at HUD size. The same paths are stamped onto projectile and impact sprites.
export function skillIcon(chapter:number){
 const {color,light,metal}=grid.stations[chapter]
 const ink='#15132e'
 const path=(d:string,fill:string,w=4,stroke=ink)=>'<path d="'+d+'" fill="'+fill+'" stroke-width="'+w+'" stroke="'+(w?stroke:'none')+'"/>'
 const gleam=(d:string)=>path(d,light,0)
 const white=(d:string)=>path(d,'#fff',0)
 const line=(d:string,stroke:string,w=4)=>path(d,'none',w,stroke)
 let s=''
 switch(chapter){
  case 0:
   s=path('M9 88 58 29 68 38 18 95Z',metal)+path('M14 41Q38 40 49 14L61 22 73 9 84 19 74 34 89 41Q94 66 67 86L62 69 32 43Z',color)+
    gleam('M29 39Q44 34 50 18L55 25 47 38ZM84 42Q91 64 69 79L68 72Q81 58 78 40Z')+path('M43 37 63 20 76 33 61 53Z',metal,3)+
    white('M57 29 63 25 70 32 62 39Z')+line('M25 79 40 61',light)
   break
  case 1:
   s=path('M16 88 35 56 26 36 90 7 67 75 46 68Z',color)+
    path('M28 35 90 7 50 51Z',light,3)+path('M49 52 67 75 44 69 20 82Z',metal,3)+
    gleam('M84 18 65 67 54 53Z')+white('M36 36 73 18 51 40Z')+line('M8 52 19 42M52 93 63 83',light)
   break
  case 2:
   s=path('M6 50Q49-7 94 50Q49 107 6 50Z',light)+path('M25 50A25 25 0 1 0 75 50A25 25 0 1 0 25 50Z',color)+
    path('M50 29 59 50 50 70 41 50Z',ink,2)+white('M32 42 42 32 50 38 40 48Z')+
    line('M12 32V15H29M71 15H88V32M88 68V85H71M29 85H12V68',color,6)
   break
  case 3:
   s=path('M9 82 29 60 41 71 19 94Z',metal)+path('M27 51 68 10 93 6 87 32 46 73Z',color)+
    gleam('M35 50 71 14 87 11 45 56Z')+white('M50 57 86 14 76 31Z')+
    path('M5 41 31 45 56 68 60 94 36 71 27 76 24 63Z',light)+path('M33 53 45 63 35 73 23 63Z',color,3)
   break
  case 4:
   s=path('M9 82 37 52 18 34 38 13 52 10 46 29 37 33 45 42 67 19 65 14 92 6 84 33 78 30 56 52 66 61 72 51 91 45 84 61 65 80 47 62 18 94Z',color)+
    white('M30 70 75 21 80 20 52 53 34 71ZM24 34 43 16 36 28 30 33ZM72 66 76 56 85 51Z')
   break
  case 5:
   s=path('M49 93C23 93 5 74 14 41L25 52Q22 34 40 24L39 40Q53 25 46 5Q82 22 76 49L87 31Q101 82 49 93Z',color)+
    gleam('M49 85C26 82 22 68 31 48L38 64Q54 55 54 28Q70 50 65 63L75 53Q76 78 49 85Z')+white('M49 83Q37 72 55 56Q54 67 61 70Z')
   break
  case 6:
   s=path('M12 81 22 60 15 40 25 20 44 9 75 18 89 42 78 60 87 88 67 76 51 94 33 77Z',color)+
    gleam('M23 39 32 21 53 15 71 22 55 35 46 28 33 38 26 54Z')+
    path('M26 41 50 48 75 39 73 57 60 65 50 77 40 65 27 58Z',metal)+white('M31 46 44 52 39 57 32 54ZM68 45 56 52 62 57 69 52Z')
   break
  case 7:
   s=path('M59 6 12 55 42 52 26 94 90 34 59 39 83 6Z',color)+
    white('M63 9 27 48 54 45 39 77 76 42 50 46 73 10Z')+line('M22 32 32 18M74 70 61 83',light,6)
   break
  case 8:
   s=path('M10 51Q12 10 52 10Q92 14 91 54Q85 92 43 90Q9 84 10 51Z',metal)+
    path('M13 48Q30 22 55 34T88 46Q80 83 44 86Q19 83 13 48Z',color,0)+
    line('M40 25 30 75M68 26 57 77M25 40H80M20 60H74',ink,9)+line('M40 25 30 75M68 26 57 77M25 40H80M20 60H74',light,5)+white('M19 34 26 22 37 20 26 29Z')
   break
  case 9:
   s=path('M6 20 34 38 50 5 68 38 94 20 80 74 50 94 20 74Z',metal)+
    path('M9 25 34 43 50 12 67 43 90 25 78 62 50 79 21 62Z',color,2)+
    line('M13 30 36 48 50 19 65 48 87 30M23 68 50 86 77 68','#ffe181',5)+
    path('M50 31 64 54 50 74 36 54Z',ink,2)+white('M50 39 58 53 50 64 42 53Z')
 }
 return '<svg aria-hidden="true" viewBox="0 0 100 100" stroke-linejoin="round" stroke-linecap="round">'+s+'</svg>'
}

export const palette=grid.stations.map(s=>({
  tint:parseInt(s.color.slice(1),16),shine:parseInt(s.light.slice(1),16),dark:parseInt(s.metal.slice(1),16)
}))
