// A numeric rarity is the same step on gear, weapons and manual skill cards.
// Keep the order stable. Saved gear and combat rules use these indices.
export const grades=['일반','고급','희귀','영웅','전설','신화','초월','불멸','영원']
export const colors=['#cbd4dd','#77ffa8','#72baff','#d7a0ff','#ffaf59','#ff7379','#5fffee','#ff67d4','#ffe567']
export const skillRanks=['C','R','SR','SSR','L']
export const gearRanks=grades.map((_,i)=>skillRanks[i]??'★'.repeat(i-skillRanks.length+1))
