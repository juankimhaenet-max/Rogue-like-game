import {splash,loadFailure} from './presentation/welcome'

// Start showing the title while Pixi and the character atlases load.
const screen=document.querySelector('section')!
splash(screen,'게임 준비 중')
screen.querySelector('.entry-status')!.insertAdjacentHTML('afterend','<progress class="boot-art" aria-label="게임 그림 불러오기"></progress>')
try{
 const {Game,app}=await import('./ui')
 Object.assign(window,{Game,app})
}catch(error){
 console.error(error)
 loadFailure(screen)
}
