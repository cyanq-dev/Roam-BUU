import {ico as I} from './icons.js'
import {internetPage,codeIn,relayTarget} from './peer-wire.js'
import {nickname} from './partner.js'
import {roundTitle,activities} from './paired.js'
import {CAMPUSES} from './places.js'

const b=(id,txt,main=false,active=false)=>'<button data-room="'+id+'" class="'+(main?'roomMain':'')+'" aria-pressed="'+active+'">'+txt+'</button>'
const row=body=>'<div class="roomRow">'+body+'</div>'
const tip=txt=>'<p>'+txt+'</p>'
const rtcOptions='<label class="stun"><input type="checkbox" id="stunChoice" checked> 使用 STUN 查找公网地址</label>'+
 tip('仅连接熟悉的好友。直连需要双方交换网络地址，开启后还会向 Cloudflare、Twilio 和 Google 查询地址。请勿公开邀请或回执。')
const entry=(title,caption,body,icon)=>'<section class="roomEntry"><h2>'+I(icon,22)+title+'</h2><p>'+caption+'</p>'+body+'</section>'
const fields=()=>'<label class="roomNick">你的昵称<input id="playerNick" autocomplete="off" placeholder="同学" maxlength="10"></label>'
const area=(id,label,locked=false)=>'<label class="roomText">'+label+'<textarea id="'+id+'" autocomplete="off" autocorrect="off" spellcheck="false" '+(locked?'readonly':'')+'></textarea></label>'
const flowTitle={relay:'跨网备用方案',relayJoin:'临时中转邀请',recover:'连接未成功',robot:'工体六楼 · 机器人足球',home:'邀请好友',accept:'加入异地房间',create:'异地直连',ticket:'交换连接信息',lan:'同网房间',wait:'连接好友',connected:'同校漫游',invite:'双人邀请',loading:'准备入场',match:'本局暂停',result:'比赛结束',play:'选择项目',travel:'一起换校区'}
const copy=async area=>{
  area.focus();area.select()
  try{await navigator.clipboard.writeText(area.value);return true}catch{}
  try{return document.execCommand('copy')}catch{return false}
}
function fasterPath(net){
 const state=net.trial?.state
 if(!state||!window.RTCPeerConnection)return ''
 const cancel=state==='waiting'||state==='trying'||state==='direct'
 const head=({waiting:'等待好友同意',trying:'正在尝试直连',direct:'好友直连中',invited:'好友请求试用直连',failed:'直连未接通，仍在中转',off:'已返回中转'})[state]||'试用直连'
 const text=cancel?(state==='direct'?'中转保持待命。直连中断会自动回退，请保持开房窗口开启。':'可以继续游玩，成功后自动切换。'):'双方同意后通过中转交换连接信息，好友和中转可见网络地址。用 Cloudflare、Twilio、Google 的 STUN 查询地址。'
 const key=cancel?'returnRelay':'tryDirect'
 const CTA=cancel?(state==='direct'?'返回中转':'取消试连'):state==='invited'?'同意试连':'尝试直连'
 return '<section class="relayRow quickDirect"><span><b>'+head+'</b><small>'+text+'</small></span>'+b(key,CTA,!cancel)+(state==='invited'?b('returnRelay','拒绝'):'')+'</section>'
}
export function friendPanel(d){
 const {g,ui,host,net}=d,page=d.dialog,option=d.pending?.data||d.match?.data||d.result?.data
 const connected=d.connected
 const self=nickname(d.name||(host?'领队':'搭档'))
 let body='',foot='',title=flowTitle[page]||'好友联机'
 const close=b('back',I('close',19))
 const native=!!window.buuDesktop
 if(page==='home'){
    body=fields()+'<div class="roomGrid">'+
        entry('同一 Wi-Fi','电脑创建双人房间。另一台电脑可打开同网链接，手机直接扫码。',row(
           native?b('native','电脑开房',true):d.lan?b('lan','加入同网房间',true):b('how','查看扫码步骤')),'friends')+
        entry('异地直连','双方各打开游戏，交换一次邀请和回执。无需注册。',row(b('create','创建邀请',true)+b('accept','我有邀请')),'globe')+'</div>'+
        '<section class="relayRow"><span><b>临时中转</b><small>直连不通时，由 Windows 电脑临时开房。好友点链接加入。</small></span>'+
        b('relay','开房说明')+b('relayJoin','加入中转')+'</section>'
 }else if(page==='recover'){
    const target=relayTarget(d.importCode)
    body='<div class="roomCard"><small>本次未能加入房间</small><h2>'+(target?'暂未接通好友':'换条连接线路')+'</h2><p id="connectWhy"></p></div>'+
         row(b('relay','临时中转',!target)+b('relayJoin',target?'使用新邀请':'加入中转')+b('create','重新邀请')+b('accept','粘贴直连邀请'))+
         tip(target?'重试只会连接原来的 '+target.provider+' 房间。如房主已经重新开房，请使用新邀请。':'想再试直连时，请双方切换网络后重新交换邀请和回执。旧链接不能用于新房间。')
    foot=b('home','返回')+(target?b('retryRelay','重试原房间',true):'')
 }else if(page==='relay'){
    body=entry('用 Windows 电脑开房',native?'点下方开房按钮，在电脑窗口中选择启动。复制邀请链接私发给一位好友。':'打开 Windows 版「联大漫游.exe」，按 F2 选择临时中转。两人都用手机时，在电脑上运行「手机试玩.exe」，点异地中转，两人分别用系统浏览器打开邀请。',native?row(b('relayHost','电脑开临时房间',true)):'','globe')+
         entry('一条链接加入','房主保持开房窗口运行。只发给信任的好友，不用交换回执。Windows、电脑浏览器和手机都能加入。',row(b('relayJoin','我有中转邀请')),'friends')+
         tip('测试功能 · 可选 localhost.run 或 Cloudflare。后者首次按需下载官方组件。服务商可见网络地址及对局流量。临时网址会失效，关闭窗口即停止。')
    foot=b('home','返回')
 }else if(page==='relayJoin'){
    body=fields()+area('received','粘贴中转邀请链接或房间码')+
      '<p id="relayPrivacy"></p>'+
      tip('房主电脑需要保持开房，先连接者为房主。无需回执。')
    foot=b('home','返回')+b('joinRelay','加入房间',true)
 }else if(page==='how'){
    title='同网扫码'
    body=entry('先在 Windows 电脑上开房','电脑与手机使用同一个可信的 Wi-Fi 或热点。打开「联大漫游.exe」，按 F2，点击「电脑开房」。也可运行「手机试玩.exe」，选「开启双人房间」。','', 'settings')+
    entry('两个人分别加入','桌面游戏内开房时，好友扫一次码即可。单独打开扫码工具时，点「电脑浏览器加入」或让两部手机各扫码一次。联机期间保持开房窗口运行。','','friends')+
    tip('同网模式在本地网络内传输游戏与对局，未加密。部分公共 Wi-Fi 隔离设备，可换用个人热点。')
    foot=b('home','返回')
 }else if(page==='create'||page==='accept'){
    const invite=page==='create'
    body=fields()+(invite?tip('先生成邀请，发给一名好友。保留此窗口，等好友生成回执再粘贴回来。'):area('received','粘贴好友的邀请链接或邀请码'))+
      rtcOptions+row(b('relay','直连困难？查看临时中转'))
    foot=b('home','返回')+b(invite?'offer':'answer',invite?'生成邀请':'接受并生成回执',true)
 }else if(page==='ticket'){
    body=host?area('sendTicket','① 发给一位好友，请对方打开邀请链接',true)+row(b('copy','复制邀请链接')+b('only','仅复制邀请码'))+area('received','② 粘贴好友返回的回执')+tip('房间仅保留 5 分钟。若在相同设备上测试，请使用两个独立窗口。'):
       area('sendTicket','把这段回执发给房主，保持游戏在前台',true)+row(b('copy','复制回执',true))+tip('房主粘贴并确认后会自动进入同一校区。此页面无需再粘贴邀请。')
    body+='<div class="iceHint" id="iceHint"></div>'
    foot=b('abort','取消连接')+b('switchRelay','改用中转')+(host?b('confirm','确认连接',true):'')
 }else if(page==='wait'||page==='lan'||page==='working'||page==='loading'){
    body='<div class="roomWait"><i></i><strong>'+(d.notice||'正在连接房间…')+'</strong></div>'
    if(page==='wait'&&net.kind==='lan')body+=tip('等第二位玩家从同一张二维码进入。请不要关闭电脑的房间窗口。')
    if(page==='wait'&&net.kind==='relay')body+=tip('请保持房主电脑的中转窗口开启。两位玩家进入后自动开始。')
    if(page==='wait'&&net.kind==='rtc'&&!net.ready)body+=tip('正在尝试穿过两侧网络，最多等待 34 秒。若校园网限制点对点连接，可直接切换临时中转。')
    foot=b('abort',page==='loading'?'取消入场':'取消连接')+(page==='wait'&&net.kind==='rtc'&&!net.ready?b('switchRelay','改用中转'):'')
 }else if(page==='invite'){
    body='<div class="roomCard"><small>'+(d.pending.mine?'等 '+d.peerName+' 确认':d.peerName+' 邀请你')+'</small><h2>'+roundTitle(option)+'</h2>'+(option.kind==='robot'?tip('我方 '+(host?option.home:option.away)+'　好友 '+(host?option.away:option.home)+'　·　各自画面蓝方为我方，房主开球'):'')+tip(CAMPUSES[option.campus].name+'校区 · 同意后两人一起前往，当前活动将结束。')+'</div>'
    foot=b('decline',d.pending.mine?'撤回邀请':'暂不参加')+(d.pending.mine?'':b('yes','一起出发',true))
 }else if(page==='result'){
    const res=d.result,w=res.winner
    body='<div class="roomCard"><small>'+roundTitle(option)+'</small><h2>'+(w<0?'平局':w===d.slot?'你赢了！':'好友获胜')+'</h2><strong>'+self+'　'+res.values[d.slot]+'　/　'+res.values[1-d.slot]+'　'+d.peerName+'</strong>'+tip('房间胜场　'+d.wins[d.slot]+'  :  '+d.wins[1-d.slot])+'</div>'
    foot=b('back','回到漫游')+b('play','换个项目')+b('again','再来一局',true)
 }else if(page==='match'){
    body='<div class="roomCard"><small>'+roundTitle(option)+'</small><h2>本局已暂停</h2>'+tip(d.match.status())+tip('双方回到游戏后继续。退出会让两人一起回到漫游。')+'</div>'
    foot=b('leaveGame','结束本局')+b('resume','我已准备好',true)
 }else if(page==='robot'){
    const pick=d.robots??={mine:'K1',theirs:'T2',size:3,duration:90}
    const choices=(title,k,opts)=>'<div class="roomRow"><b>'+title+'</b>'+opts.map(([id,label])=>b('bot:'+k+':'+id,label||id,false,pick[k]===id)).join('')+'</div>'
    body='<div class="pairBot">'+choices('我方机型','mine',[['K1'],['T2']])+choices('好友机型','theirs',[['K1'],['T2']])+
        choices('每队人数','size',[[3,'3 v 3'],[5,'5 v 5']])+choices('比赛时长','duration',[[90,'90 秒'],[180,'3 分钟'],[300,'5 分钟']])+'</div>'+
        tip('每人指挥一队，含自动门将。两边都以蓝色为自己，向右进攻，房主先开球。按 Q 或点队友换人。')
    foot=b('play','返回')+b('versus','邀请好友',true)
 }else if(page==='play'){
    body='<div class="roomGames">'+activities(g).map(({kind,title,hint,icon,mode})=>'<button data-room="game:'+kind+(mode?':'+mode:'')+'"><i>'+I(icon,23)+'</i><span><b>'+title+'</b><small>'+hint+'</small></span>'+I('next',16)+'</button>').join('')+'</div>'+tip('也可以回到漫游，从运动或挑战面板选择赛道、车辆和难度。')
    foot=b('connected','返回')
 }else if(page==='travel'){
    body='<div class="roomGames">'+CAMPUSES.map((c,i)=>'<button data-room="trip:'+i+'"><i>'+I('pin',22)+'</i><span><b>'+c.name+'</b><small>'+(i===g.plan.index?'当前校区 · 回到起点':c.feature)+'</small></span></button>').join('')+'</div>'
    foot=b('connected','返回')
 }else{
    title='同校漫游'
    body='<div class="roomRoster">'+[self,d.peerName].map((s,i)=>'<div><b>'+s.slice(0,1)+'</b><span>'+s+'<small>'+((!i===host)?'房主':'搭档')+'</small></span></div>').join('')+'<em id="roomLatency">'+net.linkName+' · '+(d.ping?d.ping+' ms':'测速中')+'</em></div>'+
      (net.viaRelay&&!net.trial?.active&&d.ping>650?tip('当前中转延迟较高。可尝试直连，或由 Windows 游戏内开房。'):'')+
      row(b('play','邀请比赛',true)+b('meet','到好友身边')+b('guide','导航到好友')+b('travel','一起换校区'))+
      tip(d.passenger.status()||'同乘 · 好友停稳后，靠近按 E 坐副驾或后座。F 保留接管和下车。')+fasterPath(net)+'<h3>快捷招呼</h3>'+row(sayings(d))+tip('比赛胜场　'+d.wins[d.slot]+'  :  '+d.wins[1-d.slot]+'　·　照片贴图只在本机显示')
    foot=b('leave','断开联机')+b('rename','改昵称')+b('back','继续漫游',true)
 }
 if(page==='rename'){
    title='改昵称';body=fields()+tip('仅向本房间的好友显示，最多 10 个字符。')
    foot=b('connected','取消')+b('saveName','确认',true)
 }
 const allowClose=!['working','loading','invite'].includes(page)
 ui.panel.innerHTML='<section id="friends"><header><h1>'+I('friends',24)+'好友联机</h1><span>'+title+'</span>'+
    (allowClose?'<button aria-label="返回" data-room="back" class="studioExit">'+I('close',20)+'</button>':'')+'</header><div class="roomPage">'+body+'</div><footer><small id="roomNote" role="status"></small>'+foot+'</footer></section>'
 const root=document.getElementById('friends'),get=id=>document.getElementById(id)
 const note=get('roomNote')
 note.textContent=d.notice||(!connected?'两人房间 · 仅邀请熟悉的朋友':g.plan.name+'校区')
 if(get('playerNick'))get('playerNick').value=d.name
 if(page==='recover'){get('connectWhy').textContent=d.notice;note.textContent='仍可继续单人游戏'}
 if(page==='ticket')get('iceHint').textContent=net.routeHint||''
 if(d.importCode&&((page==='accept'&&!relayTarget(d.importCode))||(page==='relayJoin'&&relayTarget(d.importCode))))get('received').value=d.importCode
 if(page==='relayJoin'){
    const explain=()=>{
       const r=relayTarget(get('received').value)
       get('relayPrivacy').textContent='仅接受可信好友邀请。'+(r?r.provider:'所选服务商')+' 将转发昵称、造型和对局消息，可见流量与网络地址。照片和存档仅留本地。'
    }
    get('received').addEventListener('input',explain);explain()
 }
 if(page==='ticket')get('sendTicket').value=(host?internetPage+'#buu=':'')+d.ticket
 root.onclick=async e=>{
    const action=e.target.closest('[data-room]')?.dataset.room
    if(!action)return
    const [id,key,mode]=action.split(':')
    if(get('playerNick')&&get('playerNick').value.trim()&&id!=='connected')d.rename(get('playerNick').value)
    d.notice=''
    g.audio.click()
    if(id==='back'||id==='resume'){
       if(d.match)d.match.pause(false)
       ui.close();return
    }
    if(id==='saveName'){d.open('connected');return}
    if(id==='tryDirect'){net.trial?.request();return}
    if(id==='returnRelay'){net.trial?.cancel('off');return}
    if(id==='switchRelay'){d.stop(true);d.open('relay');return}
    if(id==='home'&&!net.kind)d.importCode=''
    if(id==='relayHost'){
       if(!native)return
       d.notice='请在电脑窗口启动临时中转，开启后将链接私发给好友'
       d.open('wait');net.desk(true);return
    }
    if(id==='joinRelay'||id==='retryRelay'){
       const input=id==='retryRelay'?d.importCode:get('received').value
       if(!relayTarget(input)){note.textContent='请检查中转邀请是否复制完整';return}
       d.importCode=codeIn(input)
       d.notice='正在连接临时房间…';d.open('wait')
       try{net.relay(input)}catch(e){
          d.notice='请用系统浏览器打开官方游戏链接，或在本地游戏中粘贴中转邀请。'
          d.open('relayJoin')
       }
       return
    }
    if(id==='offer'||id==='answer'){
       const source=get('received')?.value||'',stun=get('stunChoice').checked
       if(id==='answer'&&relayTarget(source)){d.importCode=codeIn(source);d.open('relayJoin');return}
       d.notice='正在收集连接地址…';d.open('working')
       try{
          const pending=net.code(id==='offer',stun,source),epoch=net.epoch
          const txt=await pending
          if(!txt||net.ready||epoch!==net.epoch)return
          d.ticket=txt;d.notice='';d.open('ticket')
       }catch(err){
          if(d.dialog!=='working')return
          d.notice=err.message?.startsWith('请')||err.message?.startsWith('邀请')?err.message:'暂时无法建立直连，请换用系统浏览器'
          net.stop('',true);d.open(id==='offer'?'create':'accept')
       }
       return
    }
    if(id==='confirm'){
       try{
          const epoch=net.epoch
          await net.confirm(get('received').value)
          if(net.epoch===epoch&&!net.ready){d.notice='正在等待网络直连…';d.open('wait')}
       }catch{note.textContent='回执未匹配，请检查是否复制完整'}
       return
    }
    if(id==='copy'||id==='only'){
       const box=get('sendTicket'),value=box.value
       if(id==='only')box.value=d.ticket
       const ok=await copy(box)
       if(ok)box.value=value
       note.textContent=ok?'已复制，请私下发送':'已选中，请手动复制'
       return
    }
    if(id==='abort'){
       if(d.opening)d.fail()
       else{d.stop(true);d.open('home')}
       return
    }
    if(id==='leave'){d.stop();return}
    if(id==='native'){d.notice='请在弹窗中选择 Wi-Fi，点击开启双人房间';d.open('wait');net.desk();return}
    if(id==='lan'){d.open('lan');net.lan();return}
    if(id==='meet'||id==='guide'){d.moveToFriend(id==='guide');return}
    if(id==='say'){d.say(Number(key));return}
    if(id==='game'&&key==='robot'){d.open('robot');return}
    if(id==='bot'){
       d.robots[key]=Number(mode)||mode;d.open('robot');return
    }
    if(id==='versus'){
       const {mine,theirs,size,duration}=d.robots
       d.propose({kind:'robot',size,duration,home:d.host?mine:theirs,away:d.host?theirs:mine})
       return
    }
    if(id==='game'){d.propose({kind:key,mode,difficulty:'duel'});return}
    if(id==='again'){d.propose(d.result.data);return}
    if(id==='trip'){d.propose({kind:'travel',campus:Number(key)});return}
    if(id==='yes'||id==='decline'){d.reply(id==='yes');return}
    if(id==='leaveGame'){d.fail();return}
    d.open(id)
 }
}
function sayings(d){return d.sayings.map((s,i)=>b('say:'+i,s)).join('')}
export function roomKeys(d,code){
 if(code==='Escape'||code==='F2'){
    if(d.pending){d.reply(false);return}
    if(d.opening||d.dialog==='working')return
    if(d.match)d.match.pause(false)
    d.ui.close()
 }
 if(code==='Enter'&&d.pending&&!d.pending.mine)d.reply(true)
}
