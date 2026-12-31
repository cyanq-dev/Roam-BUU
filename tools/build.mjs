import { build } from 'esbuild'
import { makeHandbook } from '../src/progress.js'
import { joinBuild } from './join-build.mjs'
import { readFile, writeFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const read = p => readFile(p, 'utf8')
const {outputFiles} = await build({
  entryPoints:['src/main.js'], charset:'utf8', target:['chrome105','edge105','firefox110','safari15.6'],
  bundle:true, format:'iife', minify:!process.argv.includes('--dev'), write:false,
  define:{__BUU_PROGRESS_INDEX__:JSON.stringify(makeHandbook())},
  legalComments:'inline'
})
const data = {}, places = []
for(const name of (await readdir('assets')).sort()) {
  if(!/\.(jpg|hdr|webp|png|woff2)$/.test(name))continue
  const type = ({jpg:'image/jpeg',webp:'image/webp',woff2:'font/woff2',png:'image/png'})[name.split('.').at(-1)] || 'application/octet-stream'
  const src = 'data:'+type+';base64,'+(await readFile('assets/'+name)).toString('base64')
  const card = name.match(/^view_(\d+)\.jpg$/)
  if(card)places[Number(card[1])] = src
  else data[name] = src
}
const js = outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
// CSS viewport units still follow the physical screen when a portrait-only
// browser rotates the play surface. Measure them in game coordinates instead.
const readCSS=(await Promise.all(['ui','sports','touch','quick-keys','robot','challenges','free-games','studio','friends','honors','grove','winter'].map(n=>read('src/'+n+'.css')))).join('\n')
  .replace(/(\d*\.?\d+)(vw|vh)\b/g,(_,n,u)=>'calc('+n+' * var(--g'+u+', 1'+u+'))')
const notices=await read('docs/第三方许可.txt')
const license=(await read('node_modules/three/LICENSE'))+'\n'+notices.slice(notices.indexOf('【校园树影'))
if(!license.includes('CHMv2')||!license.includes('Booster Assets')||license.includes('*/'))throw Error('机器人资源许可缺失或无法嵌入')
const shell=await read('src/shell.html')
const html = shell
  .replace('/*__CSS__*/',()=>readCSS)
  .replace('/*__GAME__*/',()=>['/*',license,'*/','window.PLACES='+JSON.stringify(places)+';', 'window.EMBEDDED = '+JSON.stringify(data)+';',js].join('\n'))
const preview=process.argv.includes('--preview')
await joinBuild({out:preview?'.qa/site':'.',shell,css:readCSS+'\n'+await read('src/join.css'),license,js,places,data})
await writeFile(preview?'.qa/work.html':'index.html',html)
console.log('离线游戏 index.html   '+(Buffer.byteLength(html)/1048576).toFixed(2)+' MiB   '+Object.keys(data).length+' 个纹理   '+places.length+' 张实机预览')
