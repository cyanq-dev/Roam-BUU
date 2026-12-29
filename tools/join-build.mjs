import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {build} from 'esbuild'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'

const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const read=path=>readFile(path,'utf8')

export async function joinBuild({out,shell,css,license,js,places,data}){
 const path=out+'/play/'
 await mkdir(path,{recursive:true})
 const config={parts:[],places:places.map((_,i)=>'./assets/view_'+i+'.jpg'),textures:{},assets:{}}
 const mips=JSON.parse(await read('assets/invite-textures.json'))
 for(const name of Object.keys(data)){
   if(/^(action|lineup)-/.test(name)){
      config.textures[name]='./assets/'+name
      continue
   }
   const raw=await readFile('assets/'+name),hash=sha(raw)
   config.assets[name]={size:raw.length,hash}
   if(name.endsWith('.hdr')){
      const sky=new HDRLoader().parse(Uint8Array.from(raw).buffer)
      if(sky.width!==2048||sky.height!==1024||!(sky.data instanceof Uint16Array))throw Error('Unexpected sky encoding')
      // The same half-float texels as the full sky, sampled at mip level 3.
      const mip=new Uint16Array(256*128*4)
      for(let y=0;y<128;y++)for(let x=0;x<256;x++){
         const i=(y*8*sky.width+8*x)*4
         mip.set(sky.data.subarray(i,i+4),(y*256+x)*4)
      }
      config.sky=Buffer.from(mip.buffer).toString('base64')
      config.textures[name]='sky'
   }else{
      if(mips[name]?.source!==hash)throw Error('Texture changed, refresh assets/invite-textures.json with tools/prepare-lod.ps1')
      config.textures[name]='data:image/jpeg;base64,'+mips[name].data
   }
 }
 const source=Buffer.from(['/*',license,'*/',js].join('\n'))
 let first=0
 for(let i=0;i<6;i++){
    let stop=Math.floor((i+1)*source.length/6)
    while(stop<source.length&&(source[stop]&192)===128)stop++
    const block=source.subarray(first,stop)
    if(!Buffer.from(block.toString('utf8')).equals(block))throw Error('Invalid UTF-8 part')
    config.parts.push([block.length,sha(block)])
    await writeFile(path+'core-'+i+'.txt',block)
    first=stop
 }
 const {outputFiles}=await build({stdin:{
    contents:"import {startInvite} from './src/invite-loader.js';startInvite("+JSON.stringify(config)+")",
    resolveDir:process.cwd(),loader:'js'
 },charset:'utf8',target:['chrome105','edge105','firefox110','safari15.6'],bundle:true,minify:true,format:'iife',write:false})
 const entry=shell
   .replace('/*__CSS__*/',()=>css)
   .replace('<div id="loader">','<div id="loader" class="networkEntry">'+(await read('src/join.html')))
   .replace('/*__GAME__*/',()=>outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
 await writeFile(out+'/join.html',entry)
 console.log('联机入口 join.html   '+(Buffer.byteLength(entry)/1048576).toFixed(2)+' MiB   '+config.parts.length+' 个可重试部分   共 '+((source.length+Buffer.byteLength(entry))/1048576).toFixed(2)+' MiB')
}
