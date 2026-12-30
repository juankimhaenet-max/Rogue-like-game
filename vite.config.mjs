import {defineConfig} from 'vite'

// The splash screen has no dependency on game data. Fetch the catalogue
// alongside the game and reuse it on UI-only deployments.
export default defineConfig({
 build:{
  rollupOptions:{
   output:{
    manualChunks(id){
     if(id.includes('/src/data/')&&id.endsWith('.json'))return 'game-data'
    }
   }
  }
 }
})
