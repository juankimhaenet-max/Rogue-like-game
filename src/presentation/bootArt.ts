// Only count the sprite sheets needed to enter the game. Sheets for later
// menus are fetched on demand and must not keep the title screen open.
let requested=0,ready=0
export function bootImage(src:string){
 const image=new Image()
 requested++
 image.onload=()=>{
  ready++
  const meter=document.querySelector<HTMLProgressElement>('.welcome .boot-art')
  if(meter){
   meter.max=requested
   meter.value=ready
  }
 }
 image.src=src
 return image
}
