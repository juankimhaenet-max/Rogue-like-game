// Existing scenarios use stable menu IDs minus one, independent of display order.
const labels=['업적','장비','전투','스킬','유물','상점','뽑기']
export const tapDock=(page,index)=>page.locator('.town-dock').getByRole('button',{name:labels[index],exact:true}).tap()

// Navigate through the visible mobile controls. The battle key starts a run only from the lobby.
export async function navigate(page,index){
 const back=page.locator('.lobby-back')
 if(await back.isVisible()){
  for(let step=0;step<24&&await back.isVisible();step++){
   const guide=page.locator('dialog.power-info[open]')
   if(await guide.isVisible())await guide.getByRole('button',{name:'닫기',exact:true}).tap()
   else await back.tap()
  }
  await page.locator('.launch').waitFor()
  if(index===2)return
 }
 await tapDock(page,index)
}
