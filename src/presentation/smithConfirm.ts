// Ignore the second tap of a double-tap as the preview becomes the final action.
export function guardConfirmation(pane:HTMLElement){
 const button=pane.querySelector<HTMLButtonElement>('[data-take]')
 if(!button||button.disabled)return
 button.disabled=true
 window.setTimeout(()=>{if(button.isConnected)button.disabled=false},360)
}
