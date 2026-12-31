import {defineConfig} from 'vite'

// Load the catalogue and the profile rules in parallel with the game.
// Both can stay cached across presentation-only updates.
export default defineConfig({
 build:{
  rollupOptions:{
   output:{
    manualChunks(id){
     if(id.includes('/src/data/')&&id.endsWith('.json'))return 'game-data'
     if(id.endsWith('/src/meta.ts')||id.endsWith('/src/domain/gearSpecs.ts')||
        id.endsWith('/src/domain/relicPowers.ts')||id.endsWith('/src/application/relicDraw.ts'))return 'profile-rules'
    }
   }
  }
 }
})
