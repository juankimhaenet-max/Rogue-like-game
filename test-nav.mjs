// Navigate through the visible mobile controls. The battle key starts a run only from the lobby.
export async function navigate(page,index){
 const back=page.locator('.lobby-back')
 if(await back.isVisible()){
  await back.tap()
  await page.locator('.launch').waitFor()
  if(index===2)return
 }
 await page.locator('.town-dock button[data-menu]').nth(index).tap()
}
