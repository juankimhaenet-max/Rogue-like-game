import type {Profile} from '../meta'
import {outfitRank} from '../domain/gearCatalog'

// Rows match crew-outfits.webp. Carry the fabric and accents onto the moving
// arms, legs, shoes, hair ornaments and coat tails.
const styles=[
 [
  ['주니어 개발자','#fff9fe','#3e3053','#2ad8fc'],
  ['앱 개발자','#13b8ce','#254677','#41ffea'],
  ['풀스택 개발자','#e8edff','#202453','#5acbff'],
  ['시니어 개발자','#382f50','#2c2949','#49edff'],
  ['테크 리드','#fff0e7','#32273d','#ffbd31'],
  ['수석 개발자','#da1635','#2e2038','#ff5042'],
  ['시스템 설계자','#114663','#1a2545','#42ffe9'],
  ['코드의 거장','#421f7a','#2d1c52','#c88aff'],
  ['천재 개발자','#fff4e0','#201b44','#54fffb']
 ],
 [
  ['공대 새내기','#fff7fa','#ffb00b','#ffdf4a'],
  ['디자인 인턴','#95e6bf','#30305c','#87ffe1'],
  ['컬러리스트','#ff74a2','#59205c','#ff79c9'],
  ['스타일리스트','#b11b3d','#2d2040','#ffc246'],
  ['패션 디자이너','#ffdc56','#fff5ed','#fff582'],
  ['런웨이 뮤즈','#e92346','#30253a','#ff5d84'],
  ['아트 디렉터','#19c2bd','#20395e','#4dffeb'],
  ['오트 쿠튀르','#c599fc','#fff4ff','#ee9bff'],
  ['스타일 아이콘','#fff4ea','#ffedfd','#ff96db']
 ],
 [
  ['골목 버스커','#534356','#382b42','#ff66ae'],
  ['카페 싱어','#fff7fa','#373456','#ff858c'],
  ['인디 로커','#41334b','#30263d','#ff4c85'],
  ['라이징 스타','#f02b83','#2e2152','#f06fff'],
  ['데뷔 무대','#fff9f3','#26203c','#ffdc52'],
  ['록스타','#ef1c53','#2c193b','#ff3b87'],
  ['차트 1위','#6cdffc','#25234b','#7dffff'],
  ['월드 투어','#67249c','#2d1748','#e773ff'],
  ['슈퍼 아이돌','#fff8ff','#fff4ff','#ff6fc6']
 ]
]
export const styleCodes=['C','R','SR','SSR','LR','★','★★','★★★','★★★★']
export const costumes=styles.map((row,hero)=>row.map(([name,sleeve,legs,light],rank)=>({
 hero,rank,name,sleeve,legs,light,code:styleCodes[rank],
 trim:rank>=4&&rank!==6?'#ffcf4a':light
})))
export type Costume=typeof costumes[number][number]
export function wardrobe(s:Pick<Profile,'bag'|'load'>,h:number){
 return costumes[h][outfitRank(s)]
}
