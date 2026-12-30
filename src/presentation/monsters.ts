import {guardian} from './guardians'
// Body, armour and glowing core. All sprites use a 100-unit grid.
const designs=[
 ['전선 딱정벌레','M12 63 3 42 20 49 20 22 33 36Q50 22 67 36L80 22 80 49 97 42 88 63 95 84 70 70H30L5 84Z','M50 26Q9 28 19 67L34 81H66L81 67Q91 28 50 26Z','M50 32 38 52H51L44 70 65 45H52Z'],
 ['버퍼 박쥐','M40 39 4 17 10 62 22 52 34 71H66L78 52 90 62 96 17 60 39Z','M28 30 44 37H56L72 30 69 71 50 85 31 71Z','M40 47H48V61H40ZM54 47H62V61H54Z'],
 ['쿼리 큐브','M50 6 91 28V74L50 94 9 74V28Z','M9 28 50 48 91 28 50 6ZM50 48V93','M42 21H60V33H42ZM18 44 37 53V61L18 52ZM62 53 81 44V52L62 61Z'],
 ['광섬유 해파리','M25 51Q38 83 15 87L35 91 45 66 50 94 60 66 72 90 86 85Q66 76 78 51Z','M7 58Q7 9 50 9T93 58L78 68 63 57 50 68 37 57 22 68Z','M26 37Q50 15 74 37 50 59 26 37ZM50 28V45'],
 ['칩 크롤러','M5 24H95V37H5ZM5 46H95V57H5ZM5 67H95V79H5Z','M18 13H82V87H18Z','M28 27H72V44H28ZM33 60H46V73H33ZM54 60H67V73H54Z'],
 ['토큰 포식충','M7 25 25 8 36 23 64 23 75 8 93 25 76 47 94 68 73 89 58 75H42L27 89 6 68 24 47Z','M15 51 50 16 85 51 50 84Z','M34 42H66L50 65Z'],
 ['삭제 유령','M12 87V50Q11 10 50 10T88 50V87L68 74 52 90 32 75Z','M24 35H76V66H24Z','M33 42 45 56M45 42 33 56M56 42 68 56M68 42 56 56'],
 ['위성 스파이','M3 30H97V70H3ZM46 8H54V92H46Z','M28 26 50 14 72 26 78 57 50 83 22 57Z','M50 32A17 17 0 1 0 50.1 32'],
 ['해시 사냥개','M8 22 36 35 50 22 64 35 92 22 79 64 50 91 21 64Z','M19 48 40 56 50 74 60 56 81 48 67 77 50 91 33 77Z','M27 39 46 48 41 55 28 50ZM73 39 54 48 59 55 72 50Z'],
 ['제로 파편','M50 5 62 30 92 19 78 51 95 77 61 70 50 96 39 70 5 77 22 51 8 19 38 30Z','M50 17 77 50 50 83 23 50Z','M50 33 62 50 50 67 38 50Z']
]
export const names=designs.map(d=>d[0])
const crests=[
 'M33 24 23 7 12 12M67 24 77 7 88 12',
 'M29 25 17 6 44 18M71 25 83 6 56 18',
 'M25 19V7H75V19M38 6V19M62 6V19',
 'M12 42Q0 66 17 88M88 42Q100 66 83 88',
 'M8 22H23V12H34V30H8ZM92 22H77V12H66V30H92Z',
 'M50 24 16 7V24L50 34 84 24V7Z',
 'M15 30Q0 10 30 9L20 19 33 29M85 30Q100 10 70 9L80 19 67 29',
 'M9 8 24 4 34 31 16 36ZM91 8 76 4 66 31 84 36Z',
 'M15 22 9 4 35 18 50 3 65 18 91 4 85 22Z',
 'M9 49 2 23 22 33 32 12 50 20 68 12 78 33 98 23 91 49'
]
export function sprite(chapter:number,boss:boolean,color:string){
 if(boss)return guardian(chapter)
 const [body,armor,core]=designs[chapter].slice(1)
 const shell=color
 return `<svg aria-hidden="true" viewBox="0 0 100 100" stroke="#0b1430" stroke-linejoin="round" stroke-linecap="round">
 <path fill="${shell}" stroke-width="6" d="${body}"/>
 <path fill="#415784" stroke-width="5" d="${armor}"/>
 <path d="${crests[chapter]}" fill="${color}" stroke-width="4"/>
 <path d="M23 78 13 91H27M77 78 87 91H73" fill="${shell}" stroke-width="5"/>
 <path fill="#fff4ae" fill-rule="evenodd" stroke="#fff8c9" stroke-width="4" d="${core}"/>
 <g stroke-width="3">
 <path d="M23 41Q50 34 77 41L74 57Q50 66 26 57Z" fill="#101834"/>
 <path fill="none" stroke="#fff9b0" stroke-width="7" d="${chapter%2?'M33 52 39 45 44 51M56 51 61 45 67 52':'M36 45L42 51M64 45L58 51'}"/></g></svg>`
}
