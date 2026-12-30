import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {build}=createRequire(require.resolve('vite'))('esbuild')
const {outputFiles:entries}=await build({entryPoints:['src/main.ts'],loader:{'.svg':'dataurl','.webp':'dataurl','.png':'dataurl','.ttf':'dataurl','.woff2':'dataurl'},bundle:true,format:'esm',minify:true,write:false,outdir:'dist'})
const css=entries.find(v=>v.path.endsWith('.css')).text
const music=readFileSync('public/theme.wav').toString('base64')
const code=entries.find(v=>v.path.endsWith('.js')).text.replace('/theme.wav',()=> 'data:audio/wav;base64,'+music).replace(/<\/script/gi,'<\\/script')
if(!code.includes('data:audio/wav'))throw Error('Missing audio')
const shell=readFileSync('index.html','utf8')
 .replace(/\s*<link rel="preload" as="image"[^>]*>/,'')
 .replace('/neon-mark.svg','data:image/svg+xml;base64,'+readFileSync('public/neon-mark.svg').toString('base64'))
 .replace('/neon-touch.png','data:image/png;base64,'+readFileSync('public/neon-touch.png').toString('base64'))
writeFileSync('Afterglow.html',shell.replace(/<script.*?<\/script>/,()=>'<!-- Black Han Sans '+readFileSync('public/OFL.txt','utf8')+'\nPretendard '+readFileSync('public/Pretendard-OFL.txt','utf8')+' --><style>'+css+'</style><script type="module">'+code+'</script>'))

