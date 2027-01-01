export function readLocal(key:string){return localStorage.getItem(key)}
// Preserve the last usable local receipt before the first economy write. Keep
// one copy per save slot, never overwrite a recovery point on future reads.
export function protectEconomy(key:string,raw:string){
 const backup=key+'.pre-economy-1'
 if(readLocal(backup)===null&&readLocal(key)===raw)localStorage.setItem(backup,raw)
}
export function commitLocal(key:string,expected:string|null,payload:string){
 if(readLocal(key)!==expected)return false
 localStorage.setItem(key,payload)
 return true
}
