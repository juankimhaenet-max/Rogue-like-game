// Run from the project root against the local production preview and test SDK.
// Two processes at a time keep browser timing tests stable on a developer PC.
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {mkdirSync} from 'node:fs'
const execute=promisify(execFile)
const origin='http://127.0.0.1:5188',dev='http://127.0.0.1:5268'
const functional=process.argv.includes('--functional')
if(functional)console.log('Functional run: simulations included, win-rate and stage-clear targets excluded')
const tests=`
 flow.test lane-motion.test signatures.test outage.test release-balance.test lobby-balance.test
 campaign.test cloud.test map.test equipment.test skills.test
 theme.test training.test rewards.test sortie.test tempo.test
 phase2 verify lobby-ui.test boss-ui.test welcome.test
 beta.test discovery-ui.test endgame.test endgame-ui.test journey.test
 trace-ui.test weekly-ui.test profile-ui.test wardrobe-ui.test mobile-commerce.test
 notifications.test motion.test ranking-ui.test skill-marks.test practice-ui.test
 sortie-boss.test cloud-ui.test flow-ui.test lane-ui.test crew-ui.test
 power-grid.test encounter.test difficulty.test dock.test achievements.test
 gear-gallery.test vault.test relic-powers.test summons.test summons-ui.test trio.test runner.test enemy-motion.test
 release-ui.test check3 ui3 touch3 power-ui.test mobile-design.test
 boss-skills.test mode-balance.test discovery.test beta-ui.test power-route.test
 power-route-ui.test pilot-growth.test weekly.test return-ui.test wardrobe.test
 wear-art.test outfit-grade.test mobile-flow.test density.test dialogue.test polish.test
 practice.test experience-ui.test sortie-boss-ui.test smoke review.test
 spotlight.test spotlight-ui.test comic-ui.test sound.test sound-ui.test boss-duel.test boss-duel-ui.test
 resonance.test sortie-evolution-ui.test
 tester-ui-lab tester-lab league-emulator.test ranking-emulator.test forge-ui.test
`.trim().split(/\s+/)
const env={...process.env,URL:origin+'/',TEST_ORIGIN:origin,RANK_TEST_ORIGIN:dev}
for(const url of [origin,dev,'http://127.0.0.1:9097']){
 try{await fetch(url,{signal:AbortSignal.timeout(5000)})}
 catch{throw Error('Local test service not ready at '+url+' — see RETEST.md')}
}
mkdirSync('reports',{recursive:true})
let next=0
const failed=[]
async function run(){
 while(next<tests.length){
  const name=tests[next++]
  try{
   const args=[name+'.mjs']
   if(functional&&['endgame.test','release-balance.test','lobby-balance.test'].includes(name))args.push('--functional')
   await execute(process.execPath,args,{env,timeout:240000,maxBuffer:8*1024*1024})
   console.log('PASS',name)
  }catch(e){
   failed.push(name)
   console.error('FAIL',name,(e.stderr||e.message).slice(-1200))
  }
 }
}
await Promise.all([run(),run()])
console.log(tests.length-failed.length+'/'+tests.length+' passed',failed.join(', '))
if(failed.length)process.exitCode=1
