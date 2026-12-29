// Runs only on the small GitHub Pages invitation entry. Executable bytes are
// accepted only from the build manifest embedded in the same HTML document.
export async function startInvite(info){
 const el=id=>document.getElementById(id)
 const loader=el('loader'),bar=el('joinParts'),status=el('joinInfo'),title=el('joinHeading')
 const retry=el('joinRetry'),full=el('joinOffline'),copy=el('joinCopy'),note=el('joinNote')
 let secret=location.hash.startsWith('#buu=BUU2')&&location.hash.length<=33000?location.hash:''
 const fallback=()=>location.replace('./index.html?friends=1'+secret)
 if(location.protocol==='file:'||!globalThis.crypto?.subtle){fallback();return}
 if(location.hash)try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 full.addEventListener('click',e=>{e.preventDefault();fallback()})
 if(secret){
   copy.hidden=false
   copy.onclick=async()=>{
      const value=secret.slice(5)
      const where=value.startsWith('BUU2A')?'我有邀请':'加入中转'
      try{
         await navigator.clipboard.writeText(value)
         note.textContent='已复制。在本地游戏按 F2，选「'+where+'」粘贴。'
      }catch{
         note.textContent='请在本地游戏的「'+where+'」中粘贴好友发来的完整链接。'
      }
      note.hidden=false
   }
 }
 const records=info.parts.map(([bytes,digest],i)=>{
    const piece=document.createElement('i'),fill=document.createElement('b')
    piece.append(fill);bar.append(piece)
    return {bytes,digest,piece,fill,n:0,tries:0,url:'./play/core-'+i+'.txt?v='+digest.slice(0,16)}
 })
 const total=records.reduce((s,x)=>s+x.bytes,0)
 function show(){
    let count=0,resuming=false,n=0
    for(const r of records){
       n+=r.n
       if(r.data)count++
       else{
          r.fill.style.transform='scaleX('+r.n/r.bytes+')'
          if(r.active&&r.tries>1)resuming=true
       }
    }
    el('joinPercent').textContent=(count===records.length?100:Math.min(99,Math.floor(n*100/total)))+'%'
    status.textContent=(resuming?'连接波动，正在重试':'已载入')+'  '+count+' / '+records.length+'　·　'+(secret?'进游戏后确认邀请':'启动后进入好友房间')
 }
 async function get(r){
    const ac=new AbortController()
    let timer
    const deadline=()=>{
       clearTimeout(timer)
       timer=setTimeout(()=>ac.abort(),15500)
    }
    try{
       deadline()
       const response=await fetch(r.url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',
         cache:r.tries>1?'reload':'default',signal:ac.signal})
       if(!response.ok)throw Error('part unavailable')
       const bytes=new Uint8Array(r.bytes)
       if(response.body?.getReader){
          const reader=response.body.getReader()
          for(;;){
             const {done,value}=await reader.read()
             if(done)break
             if(r.n+value.byteLength>bytes.length)throw Error('wrong part length')
             bytes.set(value,r.n);r.n+=value.byteLength
             deadline();show()
          }
       }else{
          const body=await response.arrayBuffer()
          r.n=body.byteLength;bytes.set(new Uint8Array(body))
       }
       if(r.n!==bytes.length)throw Error('truncated part')
       const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('')
       if(digest!==r.digest)throw Error('different version')
       r.data=bytes
       r.fill.style.removeProperty('transform')
       r.piece.classList.add('verified')
    }finally{clearTimeout(timer);ac.abort()}
 }
 async function part(r){
    r.active=true
    for(let n=0;n<3&&!r.data;n++){
       if(n)await new Promise(resolve=>setTimeout(resolve,n===1?650:2100))
       r.tries++;r.n=0;show()
       try{await get(r)}catch{r.n=0}
    }
    r.active=false;show()
 }
 let loading=false
 const failed=()=>{
    loading=false
    title.textContent='下载暂时中断'
    const left=records.filter(r=>!r.data).length
    status.textContent=left?'还剩 '+left+' 个文件。网络恢复后点「继续下载」。':'浏览器未能启动游戏，可尝试打开单页版。'
    retry.hidden=full.hidden=false
 }
 async function load(){
    if(loading)return
    loading=true;retry.hidden=full.hidden=true
    title.textContent=secret?'正在准备好友邀请':'正在载入游戏'
    const queue=records.filter(r=>!r.data)
    show()
    const worker=async()=>{while(queue.length)await part(queue.shift())}
    await Promise.all([worker(),worker(),worker()])
    if(records.some(r=>!r.data)){failed();return}
    status.textContent='下载完成，正在准备校园'
    const url=URL.createObjectURL(new Blob(records.map(r=>r.data),{type:'text/javascript;charset=utf-8'}))
    const script=document.createElement('script')
    script.onerror=()=>{
       URL.revokeObjectURL(url);script.remove()
       delete window.buuJoin
       failed()
    }
    script.onload=()=>{
       URL.revokeObjectURL(url)
       secret=''
       for(const r of records)r.data=null
       loader.classList.remove('networkEntry')
       el('joinSplash').remove()
       script.remove();retry.onclick=copy.onclick=null
    }
    window.PLACES=info.places
    window.EMBEDDED=info.textures
    window.buuJoin={invite:secret,assets:info.assets,sky:info.sky}
    script.src=url
    document.head.append(script)
 }
 retry.onclick=()=>load().catch(failed)
 load().catch(failed)
}
