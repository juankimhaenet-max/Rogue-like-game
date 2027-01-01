import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {build}=createRequire(require.resolve('vite'))('esbuild')
const {outputFiles:entries}=await build({entryPoints:['src/main.ts'],loader:{'.svg':'dataurl','.webp':'dataurl','.png':'dataurl','.ttf':'dataurl','.woff2':'dataurl'},bundle:true,format:'esm',minify:true,write:false,outdir:'dist'})
const css=entries.find(v=>v.path.endsWith('.css')).text
const {files}=JSON.parse(readFileSync('src/data/soundCues.json','utf8'))
const tracks=JSON.parse(readFileSync('src/data/score.json','utf8'))
const names=Object.values(files).concat(Object.values(tracks).map(t=>t.file))
const clips=Object.fromEntries(names.map(name=>[name,readFileSync('public/audio/'+name).toString('base64')]))
const code='globalThis.__nrClips='+JSON.stringify(clips)+';\n'+entries.find(v=>v.path.endsWith('.js')).text.replace(/<\/script/gi,'<\\/script')
const shell=readFileSync('index.html','utf8')
 .replace(/\s*<link rel="preload" as="image"[^>]*>/,'')
 .replace('/neon-mark.svg','data:image/svg+xml;base64,'+readFileSync('public/neon-mark.svg').toString('base64'))
 .replace('/neon-touch.png','data:image/png;base64,'+readFileSync('public/neon-touch.png').toString('base64'))
writeFileSync('Afterglow.html',shell.replace(/<script.*?<\/script>/,()=>'<!-- Black Han Sans '+readFileSync('public/OFL.txt','utf8')+'\nPretendard '+readFileSync('public/Pretendard-OFL.txt','utf8')+'\nJua '+readFileSync('public/Jua-OFL.txt','utf8')+'\nGowun Dodum '+readFileSync('public/GowunDodum-OFL.txt','utf8')+' --><style>'+css+'</style><script type="module">'+code+'</script>'))

