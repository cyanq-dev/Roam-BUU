import {installDisplay,attachUI} from './display.js'
import {installViewport,screenBox} from './viewport.js'
import {Stage,loadMaps,enhanceMaps} from './stage.js'
import {Duo} from './duo.js'
import {Game} from './game.js'
import {UI} from './ui.js'
import {Notebook,STORAGE_KEY} from './progress.js'
import {travelToRobots} from './robot-match.js'

const get=id=>document.getElementById(id)
const query=new URLSearchParams(location.search)
const graphicsFailure=err=>/webgl|context creation|getShaderPrecisionFormat|reading ['"]precision['"]|graphics context/i.test(String(err))
async function openStage(maps,quality){
 const canvas=get('scene')
 try{return new Stage(canvas,maps,quality)}
 catch(error){
    // A browser may lose a context between creation and the first precision
    // query. At this point the player, UI and room have not been constructed.
    if(!graphicsFailure(error))throw error
    get('loadStatus').textContent='正在重新初始化画面'
    const fresh=canvas.cloneNode(false)
    canvas.replaceWith(fresh)
    await new Promise(done=>setTimeout(done,680))
    return new Stage(fresh,maps,quality)
 }
}
function fail(error){
 console.error(error?.stack||error)
 get('loader').classList.remove('done')
 get('loader').classList.add('failed')
 get('loadBar').hidden=true
 const advice=screenBox.touch?'请用支持 WebGL 2 的系统浏览器打开，关闭其他页面后刷新。':'请使用已开启硬件加速的 Chrome 或 Edge 打开文件。'
 get('loadStatus').textContent=(graphicsFailure(error)?'未能启动 WebGL 2。'+advice:'载入时遇到问题，请刷新页面重试。 '+(error?.message||''))
}
async function boot(){
 // Drop private fragments before loading the large offline textures. Keep
 // the invitation only for this boot, never in the saved game or a request.
 const entry=window.buuJoin
 delete window.buuJoin
 let invite=entry?.invite||''
 if(entry)entry.invite=''
 if(location.hash.startsWith('#buu=')){
    invite=location.hash
    try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 }
 const maps=await loadMaps(n=>{get('progress').style.width=(n*48)+'%'},entry)
 const notebook=new Notebook()
 const stage=await openStage(maps,notebook.settings.autoQuality?3:notebook.settings.quality)
 const game=new Game(stage,notebook)
 const ui=new UI(game)
 attachUI(ui)
 window.addEventListener('storage',e=>{
    if(e.key!==STORAGE_KEY||!notebook.sync(e.newValue))return
    if(game.panel==='honors')ui.hall.refresh()
    else if(game.panel==='passport')ui.passport('已合并本机另一页面的进度。')
 })
 const robots=query.get('robot')==='1'
 const i=robots?5:query.has('campus')?Number(query.get('campus')):notebook.data.campus
 const index=Number.isInteger(i)&&i>=0&&i<8?i:0
 await game.visit(index,robots||query.has('campus')?'gate':'resume')
 if(robots)await travelToRobots(game)
 else if(query.has('challenge')){
   const kind=query.get('challenge')
   if(kind==='bike')ui.handle('challengeBike')
   else ui.challenges(kind)
 }
 const duo=new Duo(game)
 duo.start(invite||location.hash)
 if((entry||query.has('friends'))&&!game.panel&&!duo.net.kind)duo.open()
 if(query.has('honors')&&!game.panel&&!duo.net.kind&&!invite)ui.handle('honors')
 if(query.get('snow')==='1'&&!game.panel&&!duo.net.kind&&!invite)ui.handle('snow')
 if(query.get('grove')==='1'&&!game.panel&&!duo.net.kind&&!invite)ui.handle('grove')
 invite=''
 if(entry){
    const assets=entry.assets
    setTimeout(()=>enhanceMaps(maps,assets),1400)
 }
 const start=performance.now()
 if(query.has('qa')){
   const aim=(x,y,z,yaw,angle=.07,fov=55)=>{
     const c=stage.camera
     c.fov=fov;c.updateProjectionMatrix()
     c.position.set(x,y,z)
     c.rotation.set(-angle,-yaw,0,'YXZ')
     game.inPhoto=false
     game.pins.visible=false
     game.hero.root.visible=false;game.shadow.visible=false
     get('hud').hidden=true
     window.dev.freeze=true
     stage.draw(.016,c.position)
   }
   window.dev={game,stage,ui,aim,get p(){return game.plan},get g(){return game.world.g},get a(){return game.hero},get space(){return game.world.space},get routes(){return game.world.routes}}
 }
 function run(now){
   if(!window.dev?.freeze)game.loop(now)
   else stage.draw(.012,stage.camera.position)
   if(query.has('qa'))window.framesDrawn=game.frame
   requestAnimationFrame(run)
 }
 get('scene').addEventListener('webglcontextlost',()=>fail(new Error('WebGL context lost')))
 run(start)
}
installViewport()
installDisplay()
boot().catch(fail)
