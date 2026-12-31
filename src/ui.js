import {displayLabel,displayCursor,toggleDisplay,menuPointer,desktop} from './display.js'
import {experiences} from './discover.js'
import {openSkills,skillKey,performSkills,skillHUD} from './skill-ui.js'
import {MouseLook} from './mouse-look.js'
import {TouchControls} from './touch.js'
import {screenBox,surfacePoint} from './viewport.js'
import {openSports,pickSport,sportsKey,launchSport,eventHUD} from './sports-ui.js'
import {openFree,chooseFree,freeKey} from './free-ui.js'
import {snowEntry} from './snow-range.js'
import {snowKey} from './snow-volley.js'
import {groveEntry} from './grove.js'
import {isSliding,driftKey} from './winter-road.js'
import {groveKey} from './grove-plan.js'
import {showPlant} from './planting.js'
import {HonorHall} from './honor-ui.js'
import {openChallenges,challengeKey,chooseAction} from './challenge-ui.js'
import {definition} from './challenge-plan.js'
import {fieldSigns} from './events.js'
import {browse,selectRoom} from './directory.js'
import {boardAction,boardKey,write} from './blackboard.js'
import {robotButton,robotPanelKey} from './robot-match.js'
import {robotHUD} from './robot-ui.js'
import {pickRobot} from './robot-view.js'
import {performHUD} from './theatre.js'
import {playStudy,playSelect,studyKey} from './reading-ui.js'
import {cupHUD,cupPick} from './cupping.js'
import {quizHUD} from './beiyuan-hall.js'
import {chooseMeal,dish} from './by-dining.js'
import {pickBags} from './trolley.js'
import {mix,chooseTea} from './by-market.js'
import * as lifeUI from './life-ui.js'
import {districtAt,nearbyLabel,roofLabel} from './provenance.js'
import * as T from 'three'
import {catalogFor,matches,sightline} from './map-index.js'
import {CampusMap} from './cartography.js'
import {dist,clamp,formatTime,wrap,pad,aim,PI,HALF} from './math.js'
import {CAMPUSES,makePlan} from './places.js'
import {skies} from './stage.js'
import {jackets} from './people.js'
import {ico as I,keycap as K} from './icons.js'
import {lengthOf} from './physics.js'
const $=id=>document.getElementById(id)
const pages={map:['M','校园地图'],campus:['Tab','切换校区'],missions:['J','校园活动'],album:['B','我的相册'],settings:['H','游戏设置']}
const panelCodes={Tab:'campus',KeyM:'map',KeyJ:'missions',KeyB:'album',KeyH:'settings'}
import {dotsKey,handleDots} from './braille.js'
import {roomKeys} from './friend-ui.js'
import {openStudio} from './studio.js'
import {climates} from './climate.js'
import {wear} from './crash-physics.js'
import {REPAIR_SECONDS} from './crashes.js'
const weatherIcons=['','','cloud','rain','snow']
const gameCodes=new Set('Tab Enter Escape Space Backspace KeyI KeyQ KeyX KeyY KeyZ Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Numpad1 Numpad2 Numpad3 Numpad4 Numpad5 Numpad6 Numpad7 Numpad8 Numpad9 KeyK ArrowUp ArrowDown ArrowRight ArrowLeft KeyW KeyA KeyS KeyD KeyP KeyF KeyE KeyG KeyT KeyU KeyL KeyV KeyC KeyR KeyH KeyJ KeyM KeyB KeyN ShiftLeft ShiftRight ControlLeft ControlRight'.split(' '))
gameCodes.add('KeyO');gameCodes.add('F1');gameCodes.add('F2');gameCodes.add('F3');gameCodes.add('F4')
gameCodes.add('Digit0')
gameCodes.add('Numpad0')
const clean=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fmt=(i)=>String(i+1).padStart(2,'0')
const btn=(act,title,html,cls='')=>'<button class="'+cls+'" type="button" title="'+title+'" aria-label="'+title+'" data-do="'+act+'">'+html+'</button>'
const button=(action,txt,icon='',primary=false)=>btn(action,txt,(icon?I(icon,18):'')+txt,'action'+(primary?' primary':''))
const iconBtn=(action,txt,icon,size=20)=>btn(action,txt,I(icon,size),'iconButton')
const setText=(el,v)=>{if(el.textContent!==v)el.textContent=v}
const html=(el,v)=>{if(el._markup!==v){el.innerHTML=v;el._markup=v}}
const formatDist=n=>n>999?(n/1000).toFixed(1)+' km':Math.round(n)+' m'
const point=new T.Vector3()
const brand=()=>'<div class="brand">'+I('brand',32)+'<div>联大漫游<small>BUU CAMPUS</small></div></div>'

export class UI{
 constructor(game){
   this.G=game;game.ui=this
   this.panel=$('panels');this.hud=$('hud');this.notes=$('notes')
   this.hud.innerHTML=`
     <div id="inGame">
        <div class="shade"></div>
        <button id="objective" data-do="missions" title="打开校园活动 (J)"></button>
        <div id="toolbar">
           <button id="day" data-do="light" title="切换时段 (T)"></button>
           <button id="openHonors" data-do="honors" title="校园荣誉 (F1)" aria-label="校园荣誉">${I('trophy',18)}<span>荣誉</span>${K('F1')}</button>
           <button id="openFriends" data-do="friends" title="好友联机 (F2)">${I('friends',18)}<span>联机</span>${K('F2')}</button>
           <button id="openFit" data-do="studio" title="造型工坊 (F3)">${I('outfit',18)}<span>造型</span>${K('F3')}</button>
           <button id="challengeOpen" data-do="challenges" title="开放挑战 (0) · 自由对抗 (F4)">${I('bolt',18)}<span>挑战</span>${K('0')}</button>
           <button id="sportsOpen" data-do="sports" title="校园运动场 (O)">${I('flag',18)}<span>运动</span>${K('O')}</button>
           <button id="swap" data-do="campus" title="切换校区 (Tab)">${I('swap',17)}<span>切换校区</span>${K('Tab')}</button>
           <button id="sfx" data-do="sound" title="音效 (L)"></button>
           <button id="menu" data-do="settings" title="设置与操作 (H)">${I('settings',21)}</button>
        </div>
        <div id="markers"></div><div id="aerialSight" hidden><i></i><span></span></div>
        <div id="place">
           <button id="mapbtn" data-do="map" title="校园地图 (M)"><canvas id="radar"></canvas><span>M</span></button>
           <div id="location"><div id="campusLabel"></div><div class="placeLine"><h2 id="spot"></h2><small id="touchWeather"></small></div></div>
        </div>
        <div id="callSheet" hidden></div>
        <div id="interact"></div>
        <div id="keys"></div>
        <div id="skillHUD" hidden></div>
        <div id="snowDrift" hidden><i></i><strong></strong><span></span><b></b></div>
        <div id="vehicleReadout">
           <button id="carHealth" data-do="key:KeyI" hidden></button>
           <div id="speed"></div>
        </div>
        <div id="counter"></div>
        <div id="sportHUD" hidden></div>
        <div id="robotHud" hidden></div>
        <div id="shooting" hidden>
          <div class="roundTitle"><span id="shotDistance"></span><span id="shotDots"></span></div>
          <div class="powerTrack"><span id="shotZone"></span><i id="shotNeedle"></i></div>
          <div id="shotHelp"></div>
        </div>
     </div>
     <div id="viewfinder" hidden>
        <div id="gridlines"><i></i><i></i><i></i><i></i></div><div class="reticle"></div>
        <div id="photoMeta"></div>
        ${btn('backPhoto','退出相机',I('close')+K('Esc'),'backPhoto')}
        <div class="shutterWrap">${btn('capture','拍下照片','<i></i>','shutter')}<div>${K('空格')} 拍照</div></div>
        <div id="positionBtn"></div><div class="photoHelp">移动鼠标取景　 Alt 光标　 滚轮变焦　 T 时段</div>
     </div><div id="flash"></div>`
   this.mini=$('radar')
   this.urls=[]
   this.drag=null
   this.updateSound()
   if(screenBox.touch)this.touch=new TouchControls(this)
   this.hall=new HonorHall(this)
   this.bind()
 }
 prepare(){
    this.map=new CampusMap(this.G,this.mini)
    this.minimapTime=-1
    this.stateKey=''
    this.photoUI()
    this.tick()
 }
 loading(on,label,pct){
   $('loader').classList.toggle('done',!on)
   if(on){
      $('loadStatus').textContent=label||'正在准备校园'
      $('progress').style.width=Math.round(pct*100)+'%'
   }
 }
 toast(label,detail='',icon='info'){
   const el=document.createElement('div')
   el.className='toast'
   el.innerHTML=I(icon,21)+'<div><b>'+clean(label)+'</b>'+(detail?'<small>'+clean(detail)+'</small>':'')+'</div>'
   this.notes.replaceChildren(el)
   clearTimeout(this.tipTimer)
   this.tipTimer=setTimeout(()=>el.remove(),detail?3600:2050)
 }
 updateSound(){
   $('sfx').innerHTML=I(this.G.settings.sound?'sound':'mute',19)
 }
 toggleSound(){
   const g=this.G;g.settings.sound=!g.settings.sound
   g.audio.set(g.settings.sound);g.book.save()
   this.updateSound()
   if(g.panel==='settings')this.open('settings')
 }
 flash(){
   $('flash').animate([{opacity:.97},{opacity:0}],{duration:242,easing:'ease-out'})
 }
 releaseDrag(){
   const c=$('scene'),id=this.captureId
   this.captureId=null;this.drag=null
   if(id!=null&&c.hasPointerCapture(id))c.releasePointerCapture(id)
 }
 bind(){
   const g=this.G,c=$('scene')
   const look=this.look=new MouseLook(this,c)
   const aimKick=e=>{
      const pt=surfacePoint(e,c)
      g.sport.aimCursor(pt.x/pt.width,pt.y/pt.height)
   }
   addEventListener('resize',()=>{g.stage.resize();g.panelDirty=true;if(g.panel==='map')this.map?.draw()})
   addEventListener('pagehide',()=>g.remember())
   addEventListener('blur',()=>{g.resetKeys();g.audio.volume(false)})
   addEventListener('focus',()=>{g.audio.volume(!g.panel)})
   document.addEventListener('visibilitychange',()=>{
      g.hidden=document.hidden;g.resetKeys()
      if(g.hidden)g.remember()
      g.clock=performance.now();g.audio.volume(!g.hidden&&!g.panel)
   })
   addEventListener('keydown',e=>{
     if(e.code==='AltLeft'||e.code==='AltRight'){
        if(!g.panel&&!e.ctrlKey&&!e.metaKey){e.preventDefault();look.showCursor(true)}
        return
     }
     if(g.panel==='honors'){
        if(e.code==='Tab'){this.hall.focusNext(e);return}
        if(e.target?.closest?.('#honorHall button,#honorHall a')&&['Enter','Space','NumpadEnter'].includes(e.code))return
     }
     if(g.panel==='map'&&e.target?.id==='buildingSearch'){
       if(e.isComposing||e.keyCode===229)return
       if(e.code==='Escape'){e.preventDefault();e.target.blur()}
       if(e.code==='Enter'||e.code==='NumpadEnter'){
         e.preventDefault()
         if(e.repeat)return
         const el=this.panel.querySelector('.mapItem:not([hidden])')
         if(el){el.click();el.focus({preventScroll:true})}
       }
       return
     }
     if(g.panel==='friends'&&e.target?.matches?.('input,textarea')&&e.code!=='Escape')return
     if(g.panel==='wish'){
        if(e.isComposing||e.keyCode===229)return
        if(e.code==='Escape'){e.preventDefault();this.close()}
        if(['Enter','NumpadEnter'].includes(e.code)&&e.target?.tagName!=='BUTTON'){
           e.preventDefault()
           if(!e.repeat)this.panel.querySelector('#hangWish')?.click()
        }
        return
     }
     if(g.panel==='board'&&(e.ctrlKey||e.metaKey)&&['KeyZ','KeyY'].includes(e.code)){
       e.preventDefault()
       boardKey(this,e.shiftKey?'KeyY':e.code);return
     }
     if(g.panel==='lesson'&&this.panel.querySelector('.dotLesson')){
         if(e.metaKey||e.altKey||e.ctrlKey)return
         e.preventDefault()
         if(e.repeat)return
         if(e.code==='Tab'){
            const buttons=Array.from(this.panel.querySelectorAll('.dotLesson button'))
            const i=buttons.indexOf(document.activeElement)
            buttons[i<0?(e.shiftKey?buttons.length-1:0):(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus()
            this.dotTab=true
         }else if(this.dotTab&&e.target?.tagName==='BUTTON'&&['Enter','Space'].includes(e.code)){
            e.target.click()
         }else{this.dotTab=false;dotsKey(this,e.code)}
         return
      }
      if(e.metaKey||e.altKey||!gameCodes.has(e.code))return
     if(e.ctrlKey&&!g.flying&&e.code!=='ControlLeft'&&e.code!=='ControlRight'&&
        !(!g.panel&&g.life.low&&['KeyW','KeyA','KeyS','KeyD'].includes(e.code)))return
     if(e.target?.tagName==='INPUT'&&e.code.startsWith('Arrow'))return
     e.preventDefault()
     const before=g.panel
     if(!g.panel)g.keys.add(e.code)
     if(!e.repeat)g.key(e.code)
     if(before&&!g.panel&&e.isTrusted&&!e.repeat&&e.code!=='Escape')look.engage()
   })
   addEventListener('keyup',e=>{
      if((e.code==='AltLeft'||e.code==='AltRight')&&look.alt){
         e.preventDefault();look.showCursor(false);return
      }
      g.keyUp(e.code)
   })
   c.oncontextmenu=e=>e.preventDefault()
   c.onpointerdown=e=>{
      if(!g.active)return
      g.audio.start();c.focus({preventScroll:true})
      if(g.room?.match){pickRobot(g,e,c);return}
      if(g.room?.cupping){cupPick(g,e,c);return}
      if(g.hoops){g.hoops.hold();c.setPointerCapture(e.pointerId);this.captureId=e.pointerId;return}
      if(this.touch){this.touch.lookStart(e);return}
      if(g.sport?.kind==='spar'){
         if(e.button===0||e.button===2)g.sport.key(e.button===0?'Digit1':'Digit2')
         return
      }
      if(g.sport?.kind==='shootout'&&e.button===0){
         aimKick(e);g.sport.key('Space');c.setPointerCapture(e.pointerId);this.captureId=e.pointerId;return
      }
      if(g.sport?.kind==='badminton'){
         g.sport.key(e.button===2?'KeyQ':'Space');return
      }
      if(!look.enabled||look.expectedExit)return
      if(e.pointerType==='mouse'){
         // First click only captures. Subsequent clicks are game actions.
         // The browser updates pointerLockElement before delivering the
         // pointerlockchange event. Accept a click in that short interval.
         if(!look.captured){if(e.isTrusted)look.engage(true);return}
         if(g.inPhoto){if(e.button===0)void g.capture();return}
         if(e.button===0||e.button===2){
            if(g.sport?.sim?.battle)g.sport.key(e.button===0?'KeyQ':'KeyE')
            else if(g.skills.canKick)g.skills.kick(e.button===0?-1:1)
            else if(g.skills.free)g.skills.press(e.button===0?1:2)
         }
         return
      }
      c.setPointerCapture(e.pointerId);this.captureId=e.pointerId
      this.drag={x:e.clientX,y:e.clientY}
   }
   c.onpointermove=e=>{
      if(this.touch){this.touch.lookMove(e);return}
      if(g.active&&g.sport?.kind==='shootout'){aimKick(e);return}
      if(e.pointerType==='mouse'||!look.enabled||!this.drag||this.captureId!==e.pointerId)return
      g.rotate(e.clientX-this.drag.x,e.clientY-this.drag.y);this.drag={x:e.clientX,y:e.clientY}
   }
   c.onlostpointercapture=c.onpointercancel=c.onpointerup=e=>{
      this.touch?.lookEnd(e)
      if(this.captureId===e.pointerId&&g.active&&g.sport?.kind==='shootout'){
        if(e.type==='pointerup')g.sport.release('Space')
        else g.sport.cancelHold()
      }
      if(this.captureId===e.pointerId)this.releaseDrag()
   }
   c.addEventListener('pointerup',()=>{if(g.active&&g.hoops)g.hoops.release()})
   c.onwheel=e=>{if(g.active){e.preventDefault();g.zoom(e.deltaY)}}
   document.addEventListener('click',e=>{
      const b=e.target.closest('[data-do]')
      if(!b||b.disabled||g.busy||g.taking)return
      g.audio.start();g.audio.click()
      const before=g.panel
      this.handle(b.dataset.do)
      if(before&&!g.panel&&e.isTrusted)look.engage()
   })
 }
 handle(action){
   const g=this.G
   if(g.takeover.locked&&!g.panel)return
   const [a,id]=action.split(':')
   if(a==='friends'){g.duo?.open();return}
   if(g.duo?.passenger?.aboard&&!g.panel&&['sports','challenges','freeGames','studio','missions','more','campus'].includes(a)){g.note('先请好友停车','下车后可以参加活动或换装','friends');return}
   if(g.duo?.match&&['honors','sports','settings','challenges','freeGames','cancelAct','more','map','campus','studio','missions','album','reset'].includes(a)){g.duo.open('match');return}
   if(a==='robot'){robotButton(g,id);return}
   const i=Number(id)
   if(pages[a]){this.open(a);return}
   switch(a){
    case 'snow':if(id)g.snowRange?.control(id);else snowEntry(this);break
    case 'grove':if(id)g.grove?.control(id);else groveEntry(this);break
    case 'honors':this.hall.open();break
    case 'award':this.hall.act(id);break
    case 'studio':openStudio(this);break
    case 'more':this.touch?.more();break
    case 'sports':this.sports();break
    case 'challenges':this.challenges(id);break
    case 'freeGames':openFree(this,id);break
    case 'freePick':case 'backActions':case 'freeStart':chooseFree(this,a,id);break
    case 'challengeBike':this.sports('track');pickSport(this,'sportmode','bicycle');break
    case 'pickAction':case 'beginAction':case 'seeAction':case 'pickTrail':case 'findShard':chooseAction(this,a,id);break
    case 'sportTab':case 'sportmode':case 'sportvenue':case 'sportcampus':case 'sportdifficulty':pickSport(this,a,id);break
    case 'startSport':void launchSport(this);break
    case 'toField':void launchSport(this,true);break
    case 'hand':this.touch?.choose(id);break
    case 'close':this.close();break
    case 'roomChoice':selectRoom(this,i);break
    case 'board':boardAction(this,id);break
    case 'study':playSelect(this,id);break
    case 'skills':this.skills();break
    case 'quick':this.touch?.quick.handle(id);break
    case 'strike':case 'chain':performSkills(this,id);break
    case 'gesture':lifeUI.move(this,i);break
    case 'toSelfie':this.close();if(g.inPhoto)g.framePhoto(false,true);else g.photo(true);break
    case 'six':handleDots(this,id);break
     case 'bookSize':lifeUI.bookSize(this);break
     case 'bookNext':lifeUI.nextBook(this);break
    case 'holdBook':this.close();g.life.start('read');break
    case 'answer':lifeUI.answer(this,i);break
    case 'quizNext':this.test.at++;this.test.answer=null;lifeUI.quiz(this,false);break
    case 'dish':dish(this,i);break
    case 'mix':mix(this,i);break
    case 'quizAgain':this.quiz();break
    case 'floor':this.close();g.changeFloor(i,this.stair);break
    case 'light':g.setLight((g.settings.light+1)%skies.length);break
    case 'time':case 'cycle':case 'climate':{
      if(a==='time')g.setLight(i)
      else g.climate.change(a,i)
      this.open('settings');break
    }
    case 'quality':g.stage.setQuality(i);g.settings.autoQuality=i===3;if(i!==3)g.settings.quality=i;g.book.save();this.open('settings');break
    case 'look':g.setLook(i);this.open('settings');break
    case 'sound':this.toggleSound();break
    case 'full':toggleDisplay();break
     case 'quit':g.remember();desktop?.postMessage('quit');break
    case 'mini':g.settings.minimap=!g.settings.minimap;g.book.save();this.open('settings');break
    case 'key':g.key(id);break
    case 'switch':void g.visit(i);break
    case 'mapList':this.showList(i);break
    case 'venue':this.map.select(this.map.venues[i],true);break
    case 'playHere':this.sports(this.map.sel.sport,this.map.sel.venue);break
    case 'building':this.map.selectBuilding(g.plan.buildings[i]);break
    case 'elevation':{
       const loc=this.map.sel
       if(loc?.lens){
          g.fastTravel(loc)
          this.notes.replaceChildren()
          g.photo(false,loc.lens)
       }
       break
    }
    case 'go':g.fastTravel(this.map.sel);break
    case 'nav':g.setDestination(this.map.sel);break
    case 'select':this.map.select(g.plan.stops[i],true);break
    case 'zoom':this.map.zoomBy(i);break
    case 'center':this.map.reset();break
    case 'findCar':this.map.findCar();break
    case 'findDriver':this.map.findDriver();break
    case 'locate':this.map.center={x:g.room?.prev.x??g.player.x,z:g.room?.prev.z??g.player.z};this.map.zoom=Math.max(1.65,this.map.zoom);this.map.draw();break
    case 'ok':this.done?.();break
    case 'cancel':this.close();break
    case 'backPhoto':g.stopPhoto();break
    case 'capture':void g.capture();break
    case 'retake':this.close();g.photo();break
    case 'passport':this.open('passport');break
    case 'export':g.book.download();break
    case 'import':$('progressFile').click();break
    case 'photos':this.photoFilter=i;this.open('album');break
    case 'openPic':this.picture(g.album.rows[i],false,true);break
    case 'download':g.album.download(this.currentPic);break
    case 'chooseSpot':this.open('map');this.map.select(g.plan.stops[i],true);break
    case 'meet':g.guideHost(i,true);break
    case 'seek':g.guideHost(i,false);break
    case 'sitePick':this.pickExperience(i);break
    case 'siteGo':this.reachExperience(true);break
    case 'siteNav':this.reachExperience(false);break
    case 'deliver':pickBags(g);break
    case 'race':g.startRace(i);break
    case 'basket':g.startHoops();break
    case 'soccer':g.practice();break
    case 'cancelAct':g.cancelActivity(true);this.close();break
    case 'reset':g.reset();this.close();break
    case 'flight':this.close();g.flight();break
    case 'roomExit':this.close();g.leaveRoom(true,true);break
    case 'project':this.about();break
   }
 }
 directory(door){browse(this,door)}
 sports(kind,venue){if(definition(kind))this.challenges(kind);else openSports(this,kind,venue)}
 challenges(kind){openChallenges(this,kind)}
 board(){write(this)}
 study(kind){playStudy(this,kind)}
 actions(){lifeUI.actions(this)}
 skills(){openSkills(this)}
 readBook(j){lifeUI.readBook(this,j)}
 quiz(){lifeUI.quiz(this)}
 floors(j){lifeUI.floors(this,j)}
 panelKey(code){
   const g=this.G
   if(g.panel==='grove'||g.panel==='snow'){g.lensGame?.key(code);return}
   if(g.panel==='honors'){this.hall.key(code);return}
   if(g.panel==='friends'){roomKeys(g.duo,code);return}
   if(g.panel==='robotSetup'||g.panel==='robotPause'){robotPanelKey(g,code);return}
   if(g.panel==='studio'){
      if(code==='Escape'||code==='F3')this.close()
      return
   }
   if(g.panel==='sports'){sportsKey(this,code);return}
   if(g.panel==='challenges'){challengeKey(this,code);return}
   if(g.panel==='freeGames'){freeKey(this,code);return}
   if(g.panel==='missions'&&this.sites?.length){
      const arrows={ArrowRight:1,ArrowLeft:-1,ArrowDown:3,ArrowUp:-3}
      if(/^Digit[1-6]$/.test(code)){this.pickExperience(Number(code.slice(-1))-1);return}
      if(code in arrows){
        const n=this.sites.length
        this.pickExperience((this.visitIndex+arrows[code]+n)%n);return
      }
      if(code==='Enter'&&!(g.job||g.race||g.hoops||g.push||g.sport)){this.reachExperience(true);return}
   }
   if(g.panel==='board'){boardKey(this,code);return}
   if(g.panel==='study'){studyKey(this,code);return}
   if(g.panel==='wheel'){lifeUI.wheelKey(this,code);return}
   if(g.panel==='skills'){skillKey(this,code);return}
   if(g.panel==='quickEditor'){if(code==='Escape')this.touch.quick.handle('back');return}
   if(g.panel==='lesson'&&this.panel.querySelector('.foodMenu')){chooseMeal(this,code);return}
   if(g.panel==='lesson'&&this.panel.querySelector('.marketMenu')){chooseTea(this,code);return}
   if(g.panel==='lesson'&&this.panel.querySelector('.directory')){
      if(code==='Escape')this.close()
      else if(/^Digit[1-8]$/.test(code))selectRoom(this,Number(code.slice(-1))-1)
      else if(code==='Enter')selectRoom(this,g.room?.door.page??0)
      return
   }
   if(g.panel==='lesson'){lifeUI.lessonKey(this,code);return}
   if(code==='Escape'){
     if(g.panel==='picture'&&this.inAlbum){this.open('album');return}
     if(g.panel==='passport'){this.open('album');return}
     if(g.panel==='about'){this.open('settings');return}
     this.close()
   }else if(code==='Enter'||(code==='KeyE'&&g.panel==='dialog')){
      if(g.panel==='dialog')this.done?.()
      else if(g.panel==='picture')this.close()
      else if(g.panel==='campus')void g.visit(this.chosen)
      else if(g.panel==='map')g.setDestination(this.map.sel)
   }else if(code in panelCodes){
      if(g.panel===panelCodes[code])this.close()
      else this.open(panelCodes[code])
   }else if(g.panel==='campus'&&code.startsWith('Arrow')){
      this.chosen=(this.chosen+({ArrowRight:1,ArrowLeft:-1,ArrowDown:4,ArrowUp:-4}[code])+8)%8
      this.campusPointer()
   }
 }
 photoUI(){
   const g=this.G
   this.look.sync()
   displayCursor(g)
   $('viewfinder').hidden=!g.inPhoto||!!g.lensGame
   $('inGame').hidden=g.inPhoto||g.noHud
 }
 tick(){
   const g=this.G,p=g.plan,player=g.player,ride=g.seatedRide
   if(g.takeover.scene)return
   this.hall.hud()
   showPlant(this)
   this.photoUI()
   if(robotHUD(this))return
   if(g.lensGame){g.lensGame.paint();return}
   if(g.inPhoto){
      const dest=g.photoSpot()
      const title=g.postcard?.buildingTitle?g.postcard.buildingTitle+' · 建筑取景':dest?dest.name+' · '+(g.catalog.stamps[dest.id]?'已收集':'可收集印章'):g.flying?'校园航拍':g.room?'室内取景':'自由取景'
      html($('positionBtn'),(g.availableFrame?btn('key:KeyV','切换取景位置',K('V')+(g.postcard?' 人物视角':' 推荐机位'),'frameToggle'):'')+
        (g.life.allowed?btn('key:KeyX','切换自拍',K('X')+(g.selfie?' 切回风景':' 自拍'),'frameToggle'):'')+
        (g.selfie?btn('key:KeyQ','选择姿势',K('Q')+' 姿势','frameToggle'):'')+
        (!g.room&&!g.player.ride&&!g.flying&&!g.job&&!g.push&&!g.duo?.connected&&!g.selfie?btn('grove','树影寻拍',K('J')+' 树影寻拍','frameToggle'):''))
      $('viewfinder').classList.toggle('portrait',g.selfie)
      setText(document.querySelector('.photoHelp'),g.selfie?'A / D 左右构图　 移动鼠标取景　 Alt 光标':'移动鼠标取景　 Alt 光标　 滚轮变焦　 T 时段')
      html($('photoMeta'),I('camera',22)+'<div>'+p.name+'校区　'+title+'</div><b>'+Math.round(g.photoFov)+'°</b>')
      return
   }
   if(g.noHud)return
   eventHUD(this)
   const current=g.room?.title||g.room?.door.caption||g.room?.door.name||(g.push?this.placeName():g.nearSpot(30)?.name||this.placeName())
   const cluster=districtAt(p,g.focus)
   const icon=weatherIcons[g.climate.state.mode]||(g.stage.shared.night.value>.5?'moon':'sun')
   if(this.touch)html($('touchWeather'),I(icon,14)+g.climate.time+'<span>'+g.climate.label+'</span>')
   html($('day'),I(icon,19)+'<b>'+g.climate.time+'</b><small>'+g.climate.label+'</small>')
   const title=this.hall.label
   html($('campusLabel'),'<b></b><span class="areaName">'+p.name+'校区</span> <em>/</em> '+(title&&this.touch?title:(g.room?'室内':g.flying?'航拍':cluster)+title))
   setText($('spot'),current)
   const mini=g.settings.minimap&&!g.room&&!g.hoops&&(!g.sport||g.sport.freeMotion||g.sport.kind==='track')
   $('shooting').hidden=!g.hoops
   if(g.hoops)this.shooting(g.hoops)
   $('mapbtn').hidden=!mini
   if(mini&&g.t>=this.minimapTime){this.minimapTime=g.t+(this.touch?.085:.035);this.map.mini()}
   const ball=!g.sport&&!g.player.ride&&!g.guide&&!g.race&&!g.hoops&&g.world.pitches.find(({ball})=>dist(ball.pos,g.player)<2.5||ball.release>0||ball.resetIn>0)?.ball
   this.taskHUD(ball)
   this.displayHints(ball)
   if(!this.touch)skillHUD(g,$('skillHUD'))
   this.updateTags()
   const health=$('carHealth'),hp=100-wear(ride)
   health.hidden=!!g.duo?.passenger?.aboard||!ride||hp>=100||!!g.flying||!!g.sport||!!g.race||!!g.duo?.match
   if(!health.hidden){
      const still=!ride.drift&&ride.speed===0
      const job=g.world.crashes.service,fixing=job?.vehicle===ride
      const seconds=fixing?(Math.max(1,Math.ceil((REPAIR_SECONDS-job.elapsed)*10-1e-8))/10).toFixed(1):''
      health.style.setProperty('--life',(fixing?100*job.elapsed/REPAIR_SECONDS:hp)+'%')
      health.classList.toggle('critical',hp<20)
      health.classList.toggle('repairing',fixing)
      health.disabled=!still||fixing
      const label=fixing?'维修中 '+seconds+' 秒':'车况 '+hp+'%'
      const help=fixing?'车况 '+hp+'%':still?K('I')+'维修 '+REPAIR_SECONDS+' 秒':'停稳后维修'
      html(health,I('wrench',18)+'<b>'+label+'</b><span>'+help+'</span><i></i>')
   }
   $('speed').hidden=!ride||!!g.flying||g.fp&&ride.type==='car'
   this.showDrift(ride)
   if(ride){
      const crash=ride.crash&&g.t-ride.crash.at<.8&&g.t>=ride.crash.at
      html($('speed'),'<b>'+String(Math.round(ride.speed*3.6)).replace('-','−')+'</b><div>KM/H<span>'+(crash?'碰撞 · '+ride.crash.kind:isSliding(ride)?'漂移 · '+Math.round(Math.abs(ride.slip)*57.296)+'°':ride.label)+'</span></div>')
      $('speed').classList.toggle('bump',!!crash)
      $('speed').classList.toggle('skid',!crash&&isSliding(ride))
   }
   const race=g.sport?.sim||g.race
   $('counter').hidden=!race||race.elapsed>.57
   if(race)setText($('counter'),race.elapsed>=0?'出发':String(Math.ceil(-race.elapsed)))
 }
 showDrift(ride){
    const g=this.G,el=$('snowDrift'),a=g.world.skids.chain,result=a.summary
    el.hidden=!ride||!!g.sport||!!g.race||!!g.flying||!!g.duo?.passenger?.aboard||
      !result&&(a.ride!==ride||a.points<3)
    this.notes.classList.toggle('duringDrift',!el.hidden)
    if(el.hidden)return
    const state=result||a
    const label=!result?'雪地漂移':result.best?'本校新纪录':result.bump?'碰撞结算':'漂移得分'
    setText(el.children[1],label)
    setText(el.children[2],Math.floor(state.points)+' 分 · '+Math.round(state.metres)+' m')
    setText(el.children[3],'×'+state.mult)
    el.classList.toggle('record',!!result?.best)
    el.classList.toggle('fading',!!result)
    el.children[0].style.transform='scaleX('+(result?Math.max(0,result.ttl/1.9):1-a.gap/1.4)+')'
 }
 shooting(m){
    const s=m.setup
    setText($('shotDistance'),'投篮距离　'+dist(s.pt,s.rim).toFixed(1)+' m')
    html($('shotDots'),Array.from({length:5},(_,i)=>'<i class="'+(i<m.results.length?(m.results[i]?'in':'out'):i===s.index?'now':'')+'"></i>').join(''))
    $('shotZone').style.left=(s.goal-s.window)*100+'%'
    $('shotZone').style.width=s.window*200+'%'
    $('shotNeedle').style.left=m.power*100+'%'
    const info=m.phase==='ready'?(this.touch?'长按蓄力，金色区松开':K('空格')+' 按住蓄力，也可按住鼠标左键'):m.phase==='hold'?'白线进入金色区域时松开':m.message?m.message:'出手'
    html($('shotHelp'),info)
 }
 placeName(){
   const g=this.G,p=g.plan,o=g.focus
   if(g.flying)return '校园上空'
   if(o.x<0||o.z<0||o.z>p.d||o.x>p.w)return o.z>p.d?p.street||'校外街道':'校外街道'
   const place=districtAt(p,o)
   if(p.roads.some(r=>r.type==='street'&&r.name===place))return place
   return nearbyLabel(p,o)
 }
 taskHUD(ball){
   const g=this.G,p=g.plan
   if(g.sport)return
   const obj=$('objective')
   let title=g.visibleTask,icon='camera',desc='',n=g.count+' / '+p.stops.length,fixed=null
   if(g.room){
      title=g.room.task||'室内漫步';icon='door';n=g.room.doorDirectory?(g.player.y<2.88?1:g.player.y<8.9?2:3)+' F':g.room.floor?g.room.floor+' F':''
      desc=g.life.tray?'已取'+g.life.tray.name+(g.life.tray.toGo?' · Y 品尝，退格键带走':' · E 入座，Y 品尝'):g.room.hint||'室内陈设示意 · 靠近互动点按 E'
   }else if(g.flying){
      title='校园航拍';icon='drone'
      n=Math.round(g.flying.y)+' m';desc='空格升高，Ctrl 降低，C 返回'
   }else if(g.hoops){
      icon='ball';n=g.hoops.attempt+' / 5'
      desc='已投中 '+g.hoops.points+' 球　·　最佳 '+(g.catalog.records[g.hoopKey]??'—')
   }else if(g.push){
      icon='parcel'
      n=formatTime(g.push.elapsed)
      desc='前往男生宿舍楼前 · '+formatDist(g.line.length>1?lengthOf(g.line):dist(g.player,g.guide))
   }else if(g.race){
      icon='timer';n=g.race.point+' / '+(g.race.points.length-1)
      desc=formatTime(Math.max(0,g.race.elapsed))+'　目标 '+formatTime(g.race.limit)
   }else if(ball){
      title='自由射门';icon='soccer';n=(g.catalog.records[p.id+':goals']||0)+' 球'
      desc=ball.resetIn?'足球即将归位':ball.available(g.player)?(this.touch?'点击射门或强射':'空格射门　·　Shift + 空格强射'):'走近足球，移动带球'
   }else if(g.guide){
      icon=g.job?'parcel':'route'
      n=formatDist(g.line.length>1?lengthOf(g.line):dist(g.player,g.guide))
      desc=g.guide.type==='host'?'找到'+g.guide.name+'，按 E 交谈':g.job?'前往'+g.guide.name+'交付物品':'沿光点路线前往目的地'
    }else if(this.hall.tracking){
      fixed=this.hall.tracking
      title=fixed.title;desc=fixed.sub;icon=fixed.icon;n=fixed.n
   }else{
     const q=p.stops.find(s=>!g.catalog.stamps[s.id])
     const local=g.nearSpot(15,g.player)
     const target=local&&!g.catalog.stamps[local.id]?local:q
     if(!target){icon='trophy';desc='本校区已集齐 · J 查看活动'}
     else if(local===target)desc='按 P 拍下'+target.name
     else desc='前往'+target.name+'留影'
   }
   const task=fixed?'honors':'missions'
   if(obj.dataset.do!==task){
      obj.dataset.do=task;obj.classList.toggle('honorTrack',!!fixed)
      obj.title=fixed?'查看校园荣誉 (F1)':'打开校园活动 (J)'
   }
   html(obj,'<i class="missionIcon">'+I(icon,23)+'</i><div class="objectiveText"><div><b>'+title+'</b><span>'+n+'</span></div><small>'+desc+'</small></div>'+
     (fixed?'<i class="trackedProgress" style="width:'+Math.min(100,fixed.pct*100)+'%"></i>':''))
 }
 displayHints(ball){
   const g=this.G,q=g.context(),v=g.player.ride
   $('objective').hidden=!!g.room?.cupping
   const playing=g.room?.cupping||g.room?.show||g.room?.visualQuiz
   $('callSheet').hidden=!playing
   this.touch?.update(q)
   if(g.sport)return
   $('keys').hidden=!!playing
   if(playing){
      html($('callSheet'),g.room.cupping?cupHUD(g,K,btn):g.room.visualQuiz?quizHUD(g,K,btn):performHUD(g,K,btn));$('interact').hidden=true;return
   }
   if(this.touch)return
   $('interact').classList.toggle('occupied',g.life.third)
   $('interact').classList.toggle('lookingDown',!!g.room&&g.fp&&g.cam.pitch>.96)
   $('interact').hidden=!!g.skills.current||!!v&&!['sports','challenge'].includes(q?.type)||!q||q.type==='camera'&&!g.guide||q.type==='kick'&&!!ball
   if(q)html($('interact'),btn('key:'+({E:'KeyE',F:'KeyF',P:'KeyP',Enter:'Enter','空格':'Space'}[q.key]),q.text,K(q.key)+q.text,'prompt')+(q.rideAlong?btn('key:KeyE',q.rideAlong.text,K('E')+q.rideAlong.text,'prompt'):''))
   const actions=g.push?[['W','推车'],['AD','转向'],['S','倒车'],['Shift','加速'],['R','重试'],['Esc','离开']]:g.hoops?[['R','重试'],['Esc','离开球场']]:g.flying?[['WASD','移动'],['I','认楼'],['P','拍照'],['C','返回']]:v?[['WASD','驾驶'],['空格','刹车'],['V','视角'],['F','下车'],['M','地图']]:g.room?[['WASD','移动'],['V','视角'],['Q','动作'],['X','自拍'],['P','相机'],['⌫','返回']]:g.race?[['Shift','冲刺'],['R','重试'],['J','活动']]:[['WASD','移动'],['Shift','奔跑'],['Ctrl','蹲下'],['Alt','光标'],['Q','动作'],['X','自拍'],['M','地图'],['J','活动']]
   if(g.duo?.passenger?.aboard)actions.splice(0,actions.length,['V','视角'],['F','下车'],['M','地图'])
   if(v?.type==='car'&&!g.flying&&!g.race)actions.splice(1,0,['Shift','漂移'])
   if(g.skills.canKick){
      actions.splice(0,actions.length,['WASD','骑行'],['空格','刹车'],['M','地图'],['Q','左踹'],['E','右踹'],['V','视角'],['F','下车'])
      if(q?.type==='drop')actions.push(['Enter','交付'])
   }
   if(g.room?.door.directory)actions.splice(1,0,['F',g.room.doorDirectory?'馆内导览':'换楼层'])
   if(g.life.seat?.target.lamp)actions.splice(1,0,['I','阅读灯'])
   if(ball&&!g.room&&!g.flying)actions.splice(0,actions.length,['WASD','移动'],['空格','射门'],['鼠标','瞄准'],['J','活动'])
   if(!g.flying&&!g.hoops&&!g.push&&!g.race&&!v){
      const j=actions.findIndex(([k])=>k==='X')
      if(j>=0)actions.splice(j,1,['K','招式'])
   }
   html($('keys'),actions.map(([k,t])=>{
      const label=(k==='鼠标'?'<svg class="icon mouse" width="17" height="22" viewBox="0 0 20 26" fill="none"><rect x="2" y="1" width="16" height="24" rx="8" stroke="white" stroke-width="2"/><path d="M10 5v5" stroke="#fff" stroke-width="2.3" stroke-linecap="round"/></svg>':K(k))+'<span>'+t+'</span>'
      return k.length===1?btn(k==='⌫'?'key:Backspace':'key:Key'+k,t,label,'key'):'<div class="key">'+label+'</div>'
   }).join(''))
 }
 targetBuilding(){
    const g=this.G,c=g.stage.camera
    return sightline(g.plan,c.position,c.getWorldDirection(point))
 }
 inspectBuilding(){
    const b=this.targetBuilding()
    if(!b){this.G.note('当前未对准已标注建筑','转动镜头对准楼面或屋顶，也可按 M 搜索建筑','locate');return}
    this.open('map')
    this.map.selectBuilding(b)
 }
 updateTags(){
   const g=this.G,p=g.player,c=g.stage.camera
   const hud=$('markers')
   const sight=$('aerialSight')
   sight.hidden=!g.flying
   if(g.flying){
     const b=this.targetBuilding()
     const line=sight.lastElementChild
     line.hidden=!b
     if(b)setText(line,roofLabel(b)+'　·　I 查看')
   }
   if(g.room||g.flying||g.hoops||g.sport){if(hud.firstChild)hud.replaceChildren();return}
   const tags=[]
   const {width:innerWidth,height:innerHeight}=screenBox
   const add=(pt,h,icon,label,type,force=false)=>{
      const d=dist(p,pt)
      point.set(pt.x,h,pt.z).project(c)
      let x=(point.x*.5+.5)*innerWidth,y=(.5-point.y*.5)*innerHeight
      const outside=point.z>1||point.z< -1||x<36||x>innerWidth-36||y<85||y>innerHeight-104
      if(!force&&outside)return
      if(force&&outside){
        const a=wrap(aim(p,pt)-g.cam.yaw)
        x=innerWidth*.5+Math.sin(a)*(innerWidth*.5-70);y=innerHeight*.5-Math.cos(a)*(innerHeight*.5-130)
      }
      if(!force&&d>3&&g.space.probe({x:c.position.x,z:c.position.z,y:c.position.y},{...pt,y:h},.04,false,true)<.98)return
      tags.push({x,y,icon,label,type})
   }
   if(g.activeStop)add(g.activeStop,3.75,'pin',formatDist(dist(p,g.activeStop)),'goal',true)
   fieldSigns(g,add)
   g.world.crowd.markers(g,add)
   if(!g.race&&!g.push){
      const cart=g.world.trolley
      if(cart&&!g.job&&!p.ride&&dist(p,cart.start)<17)add(cart.start,1.48,'parcel','迎新志愿者','host')
      if(!g.job)for(const h of g.world.people.hosts)if(!h.impact&&!g.jobDone(h.host)&&dist(p,h)<24&&g.guide?.type!=='host')add(h,2.32,'talk',dist(p,h)<4.5?h.name:'','host')
      const near=g.nearVehicle(12.7)
      if(!p.ride&&near)add(near,near.type==='car'?2.08:1.9,near.type,dist(p,near)<5.4?'F':'','ride')
      const door=closestDoor(g.world.g.doors,p)
      if(door)add(door,(door.floor??0)+(door.floor<0?2.155:3.4),'door',door.caption||door.name,'door')
   }
   while(hud.children.length>tags.length)hud.lastElementChild.remove()
   for(let i=0;i<tags.length;i++){
     const t=tags[i],el=hud.children[i]||hud.appendChild(document.createElement('div'))
     el.className='tag '+t.type;el.style.transform='translate3d('+t.x.toFixed(1)+'px,'+t.y.toFixed(1)+'px,0) translate(-50%,-100%)'
     html(el,'<i>'+I(t.icon,17)+'</i>'+(t.label?'<span>'+t.label+'</span>':''))
   }
 }


 releaseURLs(){
   // A rapid change of album image can still have an image decode queued
   // for the old CSS tiles, in particular on a local file:// origin.
   const retired=this.urls
   if(retired.length)setTimeout(()=>retired.forEach(u=>URL.revokeObjectURL(u)),1800)
   this.urls=[]
 }
 url(item){const url=URL.createObjectURL(item.blob);this.urls.push(url);return url}
 pause(which){
   if(this.G.takeover?.locked)this.G.takeover.abort()
   if(this.G.honors?.dirty)this.G.book.save()
   this.endStudio?.()
   const g=this.G
   this.notes.replaceChildren()
   this.releaseURLs()
   g.panel=which;g.panelDirty=which==='settings';g.resetKeys()
   this.look.suspend()
   menuPointer(true)
   this.hud.hidden=true
   this.panel.className='show '+which
   this.panel.scrollTop=0
   g.audio.volume(false)
 }
 close(){
   this.endStudio?.()
   if(this.endBoard){this.endBoard();this.endBoard=null}
   this.releaseURLs()
   const g=this.G
   this.panel.replaceChildren()
   this.panel.className=''
   this.done=null;this.inAlbum=false
   this.hud.hidden=false
   g.panel='';menuPointer(this.look.alt);g.clock=performance.now()
   g.resetKeys()
   g.audio.volume(true)
   $('scene').focus({preventScroll:true})
   if(g.world&&!g.busy){g.updateCamera(.08);g.draw(0);this.tick()}
 }
 open(page){
    const g=this.G
    const top=page==='settings'&&g.panel===page?$('content')?.scrollTop:0
    this.pause(page)
    const selected=page==='passport'?'album':page
    const nav=Object.entries(pages).map(([id,[key,name]])=>btn(id,name,K(key)+name,'navItem'+(selected===id?' selected':''))).join('')
    this.panel.innerHTML='<div class="shell"><header>'+brand()+'<nav>'+nav+'</nav>'+btn('close','继续游戏',I('close',21)+K('Esc'),'leave')+'</header><main id="content"></main></div>'
    if(page==='map')this.mapPanel()
    if(page==='campus')this.schools()
    if(page==='missions')this.missions()
    if(page==='album')this.album()
    if(page==='passport')this.passport()
    if(page==='settings'){this.settings();if(top)$('content').scrollTop=top}
 }
 section(title,sub,right=''){
    return '<div class="sectionTitle"><div><h1>'+title+'</h1><p>'+sub+'</p></div>'+right+'</div>'
 }
 schools(){
    const g=this.G,v=g.catalog.visited.length
    this.chosen=g.plan.index
    const content=$('content')
    const cards=CAMPUSES.map((c,i)=>{
       const here=i===g.plan.index,visited=g.catalog.visited.includes(i)
       const total=makePlan(i).stops.length
       return btn('switch:'+i,'前往'+c.name+'校区',
          '<img src="'+(window.PLACES?.[i]||'')+'" alt=""><div class="photoShade"></div>'+
          '<div class="corner"><span>'+fmt(i)+'</span>'+(here?'<em>'+I('locate',15)+' 所在校区</em>':visited?'<em class="visited">'+I('check',15)+' 到访过</em>':'')+'</div>'+
          '<div class="cardText"><div class="cardTop"><span>'+c.district+'区</span><span>'+I('camera',14)+g.book.count(c.id)+' / '+total+'</span></div><h2>'+c.name+'<small>校区</small>'+I('arrow',22)+'</h2><p>'+c.feature+'</p></div>','portal')
    }).join('')
    content.innerHTML=this.section('选择校区','北京联合大学 · 八个校区均可自由进入','<div class="total"><strong>'+pad(v)+'</strong><span> / 08　已到访</span></div>')+
      '<div class="portals">'+cards+'</div><div class="selectionLine"><div id="address"></div><span>方向键选择　'+K('Enter')+' 前往校区</span></div>'
    this.campusPointer()
    for(const [i,el] of [...content.querySelectorAll('.portal')].entries())el.onpointerenter=()=>{this.chosen=i;this.campusPointer()}
 }
 campusPointer(){
   const c=CAMPUSES[this.chosen]
   for(const [i,el] of [...this.panel.querySelectorAll('.portal')].entries())el.classList.toggle('chosen',this.chosen===i)
   $('address').innerHTML=I('pin',18)+'北京 · '+c.district+'区 '+c.address+(this.chosen===this.G.plan.index?'　返回本校区出发点':'')
 }
 showList(index){
    $('landmarks').hidden=index!==0
    $('structures').hidden=index!==1
    $('sportLocations').hidden=index!==2
    for(const [i,node] of this.panel.querySelectorAll('.mapTab').entries())node.setAttribute('aria-pressed',String(i===index))
    if(this.map.showSports!==(index===2)){
       this.map.showSports=index===2
       if(index===2&&!this.map.sel?.sport)this.map.select(this.map.venues[0],true)
       else this.map.draw()
    }
 }
 mapPanel(){
    const g=this.G,p=g.plan
    this.map.showSports=false
    const events=this.map.venues.map((s,i)=>btn('venue:'+i,s.name,I(s.icon,16)+'<span>'+s.name+'</span><small>'+formatDist(dist(g.room?.prev||g.player,s))+'</small>','sportStop')).join('')
    const side=p.stops.map((s,i)=>btn('select:'+i,s.name,I(g.catalog.stamps[s.id]?'check':'camera',16)+'<span>'+s.name+'</span><small>'+formatDist(dist(g.room?.prev||g.player,s))+'</small>','rowStop'+(g.catalog.stamps[s.id]?' stamped':''))).join('')
    const catalog=catalogFor(g)
    const tabs=btn('mapList:0','留影点','留影 <em>'+g.count+' / '+p.stops.length+'</em>','mapTab')+btn('mapList:1','建筑目录','建筑 <em>'+catalog.length+'</em>','mapTab')+btn('mapList:2','运动场地','运动','mapTab')
    const list=catalog.map(({i,b,title,label})=>btn('building:'+i,title,(b.code?'<b>'+b.code+'</b>':'')+'<span>'+b.name+'</span><small>'+label+'</small>','mapItem')).join('')
    const parking=g.world.cars.some(c=>c.type==='car'&&!c.away&&!c.drift&&c!==g.player.ride)
    const rides=(parking?button('findCar','找汽车','car'):'')+(g.takeover.waiting().length?button('findDriver','找驾驶员','person'):'')
    const tools=this.touch?'':'<div class="actions">'+rides+button('campus','切换校区','swap')+'</div>'
    const touchRides=this.touch&&rides?'<div class="mapRides">'+rides+'</div>':''
    $('content').innerHTML=this.section(p.name+'校区','选「建筑」搜楼号，或直接点地图。拖动平移，滚轮缩放。',tools)+
     '<div class="mapLayout"><div class="mapBox"><canvas id="largeMap"></canvas>'+touchRides+'<div class="mapTools">'+iconBtn('zoom:1.35','放大','plus')+iconBtn('zoom:0.75','缩小','minus')+iconBtn('locate','我的位置','locate')+iconBtn('center','全图','fullscreen')+'</div>'+
     '<div class="legend"><span>'+I('compass',14)+' 我的位置</span><span>'+I('camera',16)+' 留影点</span><span>'+I('car',16)+' 载具</span></div></div>'+
     '<aside class="locations"><div class="mapTabs">'+tabs+'</div><div class="scrollList" id="landmarks">'+side+'</div>'+
     '<div id="structures" hidden><input type="search" id="buildingSearch" maxlength="40" autocomplete="off" aria-label="搜索建筑" placeholder="搜楼号、楼名或场馆"><div class="scrollList">'+list+'<p id="noStructure" hidden>没有匹配的建筑</p></div></div>'+
     '<div class="scrollList" id="sportLocations" hidden>'+events+'</div><div id="card"></div></aside></div>'
    const search=$('buildingSearch'),rows=this.panel.querySelectorAll('.mapItem')
    search.oninput=()=>{
      let count=0
      for(const [i,row] of rows.entries()){
        row.hidden=!matches(catalog[i],search.value)
        if(!row.hidden)count++
      }
      $('noStructure').hidden=!!count
    }
    this.map.attach($('largeMap'),s=>{
       const el=$('card')
       const visit=s.lens?button('elevation','取景','camera'):''
       el.classList.toggle('isBuilding',!!s.building)
       el.innerHTML='<h2>'+s.name+'</h2><div class="mapFact"><p>'+s.text+'</p>'+
         (s.detail?'<p>'+s.detail+'</p>':'')+(s.entry?'<p class="entryLabel">'+(this.touch?'入口':'按 E 进入')+'　'+s.entry+'</p>':'')+'</div>'+
         '<div class="actions">'+button('nav','导航','route')+visit+button('go',s.building||s.sport?'抵达':'快速抵达','arrow',!s.sport)+(s.sport?button('playHere','参赛',s.icon,true):'')+'</div>'
       if(g.push||g.job||g.race||g.hoops||g.sport){
         el.innerHTML+='<small class="warn">快速抵达会结束当前活动</small>'
         el.querySelector('[data-do="nav"]').disabled=true
       }
       const stops=this.panel.querySelectorAll('.rowStop')
       for(const [i,row] of [...stops].entries())row.classList.toggle('selected',p.stops[i]===s)
       for(const [i,row] of rows.entries())row.classList.toggle('selected',catalog[i].b===s.building)
       const building=this.panel.querySelector('.mapItem.selected')
       if(building?.hidden){search.value='';search.oninput()}
       for(const [i,node] of this.panel.querySelectorAll('.sportStop').entries())node.classList.toggle('selected',this.map.venues[i]===s)
       if(building||s.sport||p.stops.includes(s))this.showList(s.sport?2:building?1:0)
       const sel=building||this.panel.querySelector('.rowStop.selected,.sportStop.selected')
       if(sel)sel.scrollIntoView({block:'nearest'})
    })
 }
 pickExperience(i){
    if(this.G.panel!=='missions'||!this.sites?.[i])return
    this.visitIndex=i
    for(const [k,node] of this.panel.querySelectorAll('.siteEntry').entries())node.setAttribute('aria-pressed',k===i?'true':'false')
    const g=this.G,site=this.sites[i],busy=!!(g.push||g.race||g.job||g.hoops||g.sport)
    const travel=button('siteGo',site.outdoor?'前往现场':'到入口','arrow',true)
    $('siteInfo').innerHTML='<div><span>'+I('pin',16)+site.label+'　·　'+formatDist(dist(g.room?.prev||g.player,site.target))+(site.record?'　·　'+site.record:'')+'</span><p>'+site.detail+'</p></div>'+
      '<div class="actions">'+(busy?'<small>前往将结束当前活动</small>':button('siteNav','导航','route'))+travel+'</div>'
 }
 reachExperience(fast){
    if(this.G.panel!=='missions')return
    const e=this.sites[this.visitIndex],g=this.G
    if(!fast)return g.setDestination(e.target)
    g.fastTravel(e.target)
    g.note(e.label,e.outdoor?e.detail:'按 E 进入。'+e.detail,e.icon)
 }
 missions(){
    const g=this.G,p=g.plan
    const lead=g.sport||g.hoops||g.race||g.job||g.guide
    const mission=(icon,tag,title,msg,buttons,cls='')=>'<article class="missionRow '+cls+'"><div class="symbol">'+I(icon,23)+'</div><div><small>'+tag+'</small><h2>'+title+'</h2><p>'+msg+'</p></div><div class="actions">'+buttons+'</div></article>'
    let s=this.section('校园活动',p.name+'校区　·　数字键选择体验，回车前往。向下滚动查看运动与委托。',button('passport','漫游护照','book'))
    if(lead)s+=mission('route','进行中',g.visibleTask,g.sport?'比赛已暂停。':g.hoops?'投篮进行中，按住蓄力。':g.race?'返回游戏继续计时。':g.guide.name+'　'+formatDist(dist(g.player,g.guide)),button('cancelAct','结束活动')+button('close','继续','play',true),'activeRow')
    s+=mission('flag','校园运动场','操场竞速 · 五球点射 · 羽毛球单打','选择运动项目，徒步、骑车或开车参赛。',button('sports','选择比赛','trophy',true))
    s+=mission('friends','自由对抗','追逐战 · 躲猫猫 · 车辆生存赛','单人对战或邀请好友一起玩。',button('freeGames','选择玩法','friends',true))
   s+=mission('bolt','开放挑战','夺旗 · 切磋 · 穿环 · 追光','八个校区各有挑战星，集星解锁光轨。',button('challenges','选择挑战','bolt',true))
    const groveBest=g.catalog.records[groveKey(p.id)]
    s+=mission('focus','校园摄影　/　'+(groveBest?'本校最佳 '+groveBest+' 分':'单人 · 75 秒'),'树影寻拍','转动镜头，变焦取景。拍齐三处树影，制作一张校园明信片。',button('grove','开始寻拍','camera',true))
    const snowBest=g.catalog.records[snowKey(p.id)]
    s+=mission('snow','冬季挑战　/　'+(snowBest?'本校最佳 '+snowBest+' 分':'单人 · 45 秒'),'雪球投靶','15 颗雪球，挑战三种滑速。打中金环翻倍，交替击中不同靶子可连击。',button('snow','开始投靶','snow',true))
    const driftBest=g.catalog.records[driftKey(p.id)]
    s+=mission('car','自由驾驶　/　'+(driftBest?'本校最佳 '+driftBest+' 分':'雪地限定'),'雪地漂移','飘雪时开汽车，以超过 18 km/h 的速度转弯。左右交替漂移，每段至少 2.5 米，连分最高 5 倍。',button('settings','天气设置','snow'))
    this.sites=experiences(g)
    const n=this.sites.length
    if(n)s+='<section class="visitShelf" aria-label="本校区体验"><div class="sites">'+this.sites.map((e,i)=>btn('sitePick:'+i,e.title+' · '+e.label,
      I(e.icon,23)+'<div><strong>'+e.title+'</strong><small>'+e.label+'</small></div>'+K(i+1),'siteEntry')).join('')+
      '</div><div id="siteInfo" aria-live="polite"></div></section>'
    if(g.world.trolley){
      const best=g.catalog.records['by:trolley']
      s+=mission('parcel','北苑南门　/　'+(best?'最佳 '+formatTime(best):'首次送达待完成'),'迎新志愿者','推动黄色行李车，把行李送到男生宿舍楼前。W 前进，A / D 转向，S 倒车，进入光圈后按 E 交接。',button('deliver',g.push?'重新开始':'到南门推车','parcel',true))
    }
    const next=p.stops.findIndex(a=>!g.catalog.stamps[a.id])
    s+=mission('camera','校园留影　'+g.count+' / '+p.stops.length,next>=0?p.stops[next].name:'本校区已集齐',next>=0?'走近地标，按 P 打开相机，按空格拍照集章。也可以先去其他位置。':'前往其他校区收集剩下的印章。',next>=0?button('chooseSpot:'+next,'查看位置','map'):button('campus','选择校区','swap'))
    if(!g.hoops){
        const made=g.catalog.records[g.hoopKey]
        s+=mission('ball','篮球场　/　'+(made!=null?'最好成绩 '+made+' / 5':'五次出手'),'五点投篮',(this.touch?'按住「蓄力」':'按住空格蓄力')+'，在白线进入金色区域时松开。每一投都会换位置。',button('basket','前往球场','ball',true))
    }
    if(g.world.pitches.length){
       const goals=g.catalog.records[p.id+':goals']||0
       s+=mission('soccer','足球场　/　已进 '+goals+' 球','自由射门',this.touch?'走近足球带球，镜头对准球门，点「射门」。进球或出界后自动摆球。':'靠近足球，走动带球。对准球门按空格射门，Shift + 空格强射。进球或出界后自动摆球。',button('soccer','前往罚球点','soccer'))
    }
    for(const [i,j] of p.errands.entries()){
       if(g.job?.index===i)continue
       s+=mission('parcel',(g.jobDone(i)?'已完成 · 可重玩':'校园委托')+'　/　'+j.npc,j.name,p.stops[j.from].name+'　→　'+p.stops[j.to].name+'。找到'+j.npc+(this.touch?'，点击交谈接取委托。':'，按 E 交谈接取委托。'),
        button('seek:'+i,'导航','route')+button('meet:'+i,'前去见面','talk',true))
    }
    for(const [i,r] of p.races.entries()){
       if(g.race?.index===i)continue
       const best=g.catalog.records[p.id+':race:'+i+(g.player.ride?':'+g.player.ride.type:'')]
       const who=g.player.ride?.label||'徒步'
       s+=mission('timer',who+'计时　/　'+(r.points.length-1)+' 个检查点',r.name,'按顺序穿过金色拱门。'+(g.player.ride?'':this.touch?'摇杆推到底冲刺。':'按住 Shift 冲刺。')+'目标 '+formatTime(r.time)+(best?'　最佳 '+formatTime(best):''),button('race:'+i,'开始挑战','timer',true))
    }
    if(lead)s+='<p class="warn">选择新活动将替换当前活动。</p>'
    $('content').innerHTML=s
    if(n)this.pickExperience(0)
 }
 passport(msg=''){
    const g=this.G,list=g.book.passport()
    const sum=key=>list.reduce((s,c)=>s+c[key],0)
    const tally=(a,n)=>'<span class="tally'+(a===n?' earned':'')+'"><b>'+a+'</b> / '+n+'</span>'
    const sub='到访 '+g.catalog.visited.length+' / 8 个校区　·　收集 '+sum('photos')+' 枚印章　·　完成 '+sum('done')+' 件委托、'+sum('runs')+' 条环游路线'
    let out=this.section('漫游护照',sub,'<div class="actions">'+button('honors','校园荣誉','trophy')+button('album','我的相册','album')+'</div>')
    out+='<div class="records"><div class="passRow headings"><span>校区</span><span>地标印章</span><span>校园委托</span><span>环游路线</span><span>投篮最佳</span><span></span></div>'
    for(const c of list){
       const here=c.index===g.plan.index
       const mark=here?'所在校区':c.visited?'已到访':'未到访'
       const first='<span class="passName"><img alt="" src="'+window.PLACES[c.index]+'"><strong>'+c.name+'</strong><small class="'+(c.visited?'visited':'')+'">'+mark+'</small></span>'
       out+=btn(here?'missions':'switch:'+c.index,(here?'查看活动':'前往')+c.name,first+
          tally(c.photos,c.stamps.length)+tally(c.done,c.jobs.length)+tally(c.runs,c.races.length)+
          (c.score==null?'<span class="tally">—</span>':tally(c.score,5))+
          '<span class="passGo">'+(here?'活动':'前往')+I('arrow',16)+'</span>','passRow'+(here?' here':''))
    }
    out+='</div><div class="passTools"><p role="status">'+(msg||'备份含荣誉进度。相同计数保留较大值，重复导入不叠加。照片请单独保存。')+'</p>'+
       '<div class="actions">'+button('import','合并进度','plus')+button('export','导出进度','download',true)+'</div><input id="progressFile" type="file" accept=".json,application/json" hidden></div>'
    $('content').innerHTML=out
    $('progressFile').onchange=async e=>{
       const file=e.target.files[0]
       if(!file)return
       let message
       try{
          if(file.size>131072)throw Error()
          const s=await file.text()
          if(g.panel!=='passport')return
          const count=g.book.merge(s)
          message=(count?'已合并 '+count+' 项新进度。':'当前进度已包含这份备份。')+(g.book.local?'':' 浏览器限制了存档，请再次导出备份。')
       }catch{message='无法读取，请选择由「联大漫游」导出的进度 JSON 文件。'}
       if(g.panel==='passport')this.passport(message)
    }
 }
 async album(){
    const g=this.G
    await g.album.opening
    if(g.panel!=='album')return
    const data=g.album.rows
    const stamps=Object.keys(g.catalog.stamps).length
    const head=this.section('我的相册','已收集 '+stamps+' / 57 枚地标印章。照片仅保存在当前浏览器，可从照片详情另存到设备。',button('passport','漫游护照','book'))
    const choices=CAMPUSES.map((c,i)=>i).filter(i=>data.some(it=>it.campus===i))
    if(!choices.includes(this.photoFilter))this.photoFilter=-1
    const filter=choices.length>1?'<div class="photoFilter segments">'+[-1,...choices].map(i=>{
       const s=i<0?'全部':CAMPUSES[i].name
       return btn('photos:'+i,s,s,this.photoFilter===i?'active':'')
    }).join('')+'</div>':''
    const cards=data.map((it,i)=>this.photoFilter>=0&&it.campus!==this.photoFilter?'':btn('openPic:'+i,clean(it.name),'<img loading="lazy" src="'+this.url(it)+'" alt="'+clean(it.name)+'"><div><b>'+clean(it.name)+'</b><span>'+CAMPUSES[it.campus].name+'校区</span></div>','picCard')).join('')
    $('content').innerHTML=head+filter+
       (data.length?'<div class="gallery">'+cards+'</div>':'<div class="empty">'+I('camera',46)+'<h2>从第一张校园照片开始</h2><p>'+(this.touch?'点相机取景，轻触白色快门拍照。':'回到游戏后按 P 取景，按空格拍照。')+'</p>'+button('retake','打开相机','camera',true)+'</div>')
 }
 picture(item,stamp=false,inAlbum=false){
   if(!item)return
   const g=this.G;this.pause('picture')
   this.currentPic=item;this.inAlbum=inAlbum
   const caption=stamp?'获得新印章':inAlbum?'我的相册':'拍摄完成'
   this.panel.innerHTML='<div class="pictureFrame"><div class="picHead"><b>'+I(stamp?'trophy':'camera')+caption+'</b>'+iconBtn(inAlbum?'album':'close','关闭','close')+'</div>'+
     '<img class="shot" src="'+this.url(item)+'" alt="'+clean(item.name)+'">'+
     '<div class="picFoot"><div><h2>'+clean(item.name)+'</h2><p>'+CAMPUSES[item.campus].name+'校区　·　'+new Date(item.id).toLocaleString('zh-CN')+'</p></div><div class="actions">'+(inAlbum?button('album','返回相册','album'):button('retake','继续拍照','camera'))+button('download',this.touch?'保存照片':'保存到电脑','download',true)+button('close','继续漫游')+'</div></div>'+
     (g.album.saved?'':'<small class="warn">此浏览器不允许持久保存，请将照片下载到设备。</small>')+'</div>'
 }
 settings(){
    const g=this.G,s=g.settings
    const items=[
      ['W A S D','行走或驾驶'],['Shift','奔跑 / 转向时漂移'],['空格','跳跃、刹车或射门'],['Shift+空格','自由足球强射'],
      ['移动鼠标','自由转向'],['按住 Alt','临时显示光标'],['滚轮','远近或变焦'],['↑ ↓ ← →','转动或低头'],
      ['V','切换人称'],['Ctrl / Z','蹲下或站起'],['E','交谈、入座或互动'],['退格','离开室内'],
      ['Q','动作轮盘 / 1–8'],['K','近身招式 / 1–9'],['X','自拍或合影'],['Y','品尝已取的餐饮'],
      ['F','上下车 / 停稳接管'],['E','好友停车时同乘'],['G / N','叫电动车 / 自行车'],['Q / E','骑行左踹 / 右踹'],
      ['左 / 右键','锁定后出招或侧踹'],['I','认楼、阅读灯或维修'],['C','航拍或返回'],['P','取景与拍照'],
      ['O','校园运动场'],['0','开放挑战'],['F1','校园荣誉'],['F2','好友联机'],['F3','造型工坊'],['F4','自由对抗'],['T','切换时段'],
      ['R','返回起点或重试'],['U','隐藏或恢复界面'],['L','开关音效'],['F11',desktop?'窗口或全屏':'浏览器全屏'],['Esc','释放鼠标或暂停']
   ]
   const options=(title,a,list,value)=>'<div class="prefRow" role="group" aria-label="'+title+'"><span>'+title+'</span><div class="segments">'+list.map((k,i)=>btn(a+':'+i,k,k,i===value?'active':'')).join('')+'</div></div>'
   const hints=(this.touch?[
      ['左摇杆','轻推慢走，推到底奔跑'],['右侧滑动','环顾四周、瞄准'],['双指捏合','调整距离或取景'],['地图','轻触左上角小地图'],['···','叫车、航拍、自拍等'],['驾驶','前后加减速，转向时按漂移'],['互动','靠近后点金色按钮'],['维修','停稳后点车况条'],['运动','选择赛场和参赛方式']
   ]:items).map(([k,t])=>'<div>'+K(k)+'<span>'+t+'</span></div>').join('')
    const style=jackets.map((c,i)=>btn('look:'+i,'造型 '+(i+1),'<i style="--color:#'+c.toString(16).padStart(6,'0')+'"></i>'+(i===s.look?I('check',16):''),'swatch')).join('')
    const fps=g.stage.budget.fps,scene=g.stage.renderer.domElement
    const status='已暂停　·　'+['节能','均衡','高清'][g.stage.level]+'　'+scene.width+' × '+scene.height+(fps?'　·　'+fps+' FPS':'')
    const keySetup=this.touch?button('quick:edit','自定义招式','bolt'):''
    const clock=(g.climate.guest?'跟随房主　':'')+g.climate.time+' · '+g.climate.label
    $('content').innerHTML=this.section('游戏设置',status,keySetup+button('close','继续游戏','play',true))+
      '<div class="prefs"><section class="adjust"><h2>画面与操作</h2>'+
      options('画质','quality',['节能','均衡','高清','自动'],s.autoQuality?3:s.quality)+
      '<div class="actions controls">'+button('sound',s.sound?'音效已开':'音效已关',s.sound?'sound':'mute')+button('mini',s.minimap?'小地图开':'小地图关','map')+button('full',displayLabel(),'fullscreen')+'</div>'+
      '<div class="prefRow"><label for="sensitivity">'+(this.touch?'转向':'鼠标')+'灵敏度</label><input type="range" min=".4" max="2.2" step=".1" value="'+s.sensitivity+'" id="sensitivity" aria-label="转向灵敏度"></div>'+
      '<h2>校园环境<small>'+clock+'</small></h2>'+
      (g.climate.guest?'':options('时钟','cycle',['固定时段','昼夜循环'],+g.climate.clock.cycling)+
        options('固定到','time',skies.map(e=>e.label),g.climate.clock.cycling?-1:g.climate.preset)+
        options('天气','climate',climates,g.climate.clock.mode))+
      '<div class="prefRow"><span>角色造型</span><div class="swatches">'+style+'</div></div>'+button('studio','捏脸、穿搭与车库','outfit')+'</section>'+
      '<section class="guide"><h2>操作指南</h2><div class="helpGrid">'+hints+'</div><div class="actions">'+(g.room?button('roomExit','返回室外','door'):button('reset','回到起点','locate'))+button('project','项目说明','info')+(desktop?button('quit','退出游戏','close'):'')+'</div></section></div>'
    $('sensitivity').oninput=e=>{s.sensitivity=+e.target.value;g.book.save()}
 }
 about(){
   this.dialog({icon:'brand',caption:'ROAM BUU  /  2.3',title:'联大漫游 · 校园初雪版',text:'八个校区的非官方探索游戏。建筑位置依据公开楼廓、校方平面图与影像配准。按 M 搜索楼号或点楼查看位置和高度来源，也可在航拍时对准建筑按 I。楼高存在遥感误差，部分立面、室内动线和绿植仅作示意。人物和活动为虚构，请勿用于实地导航。\n\n地理数据 © OpenStreetMap contributors（ODbL），另用 GBA、CMAB 与 CBMF。新增树冠参考 Meta 与 WRI 的 CHMv2 和 2026 年 Copernicus Sentinel 数据。渲染使用 Three.js 和 Poly Haven 的 CC0 素材。资料与许可见随包文档。进度和照片只保存在本机。独立窗口与浏览器各自存档。',ok:'返回设置',done:()=>this.open('settings')})
   this.G.panel='about'
 }
 dialog({icon='talk',caption,title,text,ok='确定',cancel='',done}){
   this.pause('dialog')
   this.done=done
   this.panel.innerHTML='<div class="dialogBox"><div class="cap">'+I(icon,21)+caption+'</div><h1>'+title+'</h1><p>'+text+'</p><div class="actions">'+(cancel?button('cancel',cancel):'')+button('ok',ok,'arrow',true)+'</div>'+iconBtn('close','关闭','close')+'</div>'
 }
}
function closestDoor(list,p){
 let d=14,near=null
 for(const b of list){
   if(b.floor!=null&&Math.abs(b.floor-p.y)>=1.26)continue
   const delta=dist(b,p)
   if(delta<d){d=delta;near=b}
 }
 return near
}
