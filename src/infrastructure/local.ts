export function readLocal(key:string){return localStorage.getItem(key)}
export function commitLocal(key:string,expected:string|null,payload:string){
 if(readLocal(key)!==expected)return false
 localStorage.setItem(key,payload)
 return true
}
