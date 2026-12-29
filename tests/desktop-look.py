"""Launch an isolated build with a test-only CDP movement probe, without giving it focus."""
from pathlib import Path
import shutil,subprocess,sys,tempfile
if sys.platform!='win32':
    raise SystemExit('Desktop movement probe needs Windows x64 with WebView2')
root=Path(__file__).resolve().parents[1]
(root/'.qa').mkdir(exist_ok=True)
base=Path(tempfile.mkdtemp(prefix='验证桌面视角 ',dir=root/'.qa'))
shutil.copytree(root/'desktop',base/'desktop')
shutil.copy2(root/'index.html',base/'index.html')
p=base/'desktop/Campus.cs'
s=p.read_text('utf-8-sig')
a=s.index('        long loaded=')
z=s.index('        Close();',a)
s=s[:a]+r'''
        string start=await view.ExecuteScriptAsync(@"(()=>{
           const {game:g,ui}=dev;
           window.motions=[];
           document.addEventListener('mousemove',e=>motions.push([e.isTrusted,e.buttons,e.clientX,e.clientY,g.cam.yaw]),false);
           window.y0=g.cam.yaw;
           return [document.hasFocus(), typeof scene.requestPointerLock,innerWidth,innerHeight, ui.look.enabled];
        })()");
        string prefix="{\"type\":\"mouseMoved\",\"button\":\"none\",\"buttons\":0,\"y\":350,\"x\":";
        foreach(var x in new int[]{321,370,440,510})
           await core.CallDevToolsProtocolMethodAsync("Input.dispatchMouseEvent",prefix+x+"}");
        await Task.Delay(220);
        string state=await view.ExecuteScriptAsync("[motions,y0,dev.game.cam.yaw,dev.ui.look.enabled,document.hidden]");
        File.WriteAllText(Path.Combine(Launcher.QA,"mouse-webview.log"),start+"\n"+state);
        await AwaitJS("motions.filter(m=>m[0]&&!m[1]).length>=3 && Math.abs(dev.game.cam.yaw-y0)>.45 && !dev.game.skills.current",2700);
        string end=await view.ExecuteScriptAsync("innerWidth-1");
        await core.CallDevToolsProtocolMethodAsync("Input.dispatchMouseEvent",prefix+end+"}");
        await AwaitJS("dev.ui.look.edgeX===1",2600);
        await view.ExecuteScriptAsync("window.y1=dev.game.cam.yaw");
        await Task.Delay(350);
        await AwaitJS("Math.abs(dev.game.cam.yaw-y1)>.18",1000);
        await view.ExecuteScriptAsync("dev.game.key('KeyH');window.y2=dev.game.cam.yaw");
        await core.CallDevToolsProtocolMethodAsync("Input.dispatchMouseEvent",prefix+420+"}");
        await Task.Delay(230);
        await AwaitJS("dev.game.panel==='settings' && !menuPointer.hidden && dev.game.cam.yaw===y2 && !dev.ui.look.edgeX",2500);
        await view.ExecuteScriptAsync("dev.game.key('KeyH')");
        await Task.Delay(300);
        await AwaitJS("dev.game.active && menuPointer.hidden && dev.game.cam.yaw===y2",2600);
        File.WriteAllText(path,await view.ExecuteScriptAsync("({start:y0,mid:y1,end:y2,final:dev.game.cam.yaw,events:motions})"));
        var kicks=await view.ExecuteScriptAsync(@"(()=>{
           dev.freeze=true;
           const {game:g,ui}=dev,h=g.world.people.hosts[0],u=g.skills;
           const key=code=>{for(const type of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}))};
           const step=n=>{for(let i=0;i<n;i++)g.update(1/60)};
           let hits=0;
           for(const [k,type] of [['KeyN','bicycle'],['KeyG','scooter']]){
              g.reset(); key(k); key('KeyF');
              const v=g.player.ride;
              if(v?.type!==type)return 'ride '+type;
              for(const side of [-1,1]){
                 Object.assign(h,{x:v.x+side*1.127*Math.cos(v.yaw),z:v.z+side*1.127*Math.sin(v.yaw),
                    parking:g.space.vehicles,route:null,impact:null,grace:0,reaction:null});
                 key(side<0?'KeyQ':'KeyE');step(19);g.draw(.016);ui.tick();
                 if(u.rideKick?.side!==side||h.impact?.skill!==(side<0?'rideLeft':'rideRight')||skillHUD.hidden)return 'hit '+type+side;
                 hits++;step(130);
                 if(h.impact||u.rideKick)return 'recovery '+type;
              }
              key('KeyF');
              if(g.player.ride||u.rideKick||u.streak)return 'off '+type;
           }
           return hits;
        })()");
        if(kicks!="4")throw new Exception("Ride tests: "+kicks);
        var football=await view.ExecuteScriptAsync(@"(()=>{
           const {game:g,ui}=dev;
           const event=(type,code)=>dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
           const press=code=>{event('keydown',code);event('keyup',code)};
           g.reset();press('Space');
           if(g.player.grounded)return 'missing regular jump';
           let speed=0;
           for(const strong of [false,true]){
              g.practice();ui.tick();
              const q=g.context();
              if(q?.type!=='kick'||q.key!=='空格')return 'missing football prompt';
              press('KeyE');
              if(q.ball.release||g.panel)return 'E conflict';
              if(strong)event('keydown','ShiftLeft');
              press('Space');
              if(strong)event('keyup','ShiftLeft');
              const v=Math.hypot(q.ball.v.x,q.ball.v.z);
              if(!g.player.grounded||q.ball.release<=0||v<=speed)return 'bad shot';
              speed=v;
           }
           return true;
        })()");
        if(football!="true")throw new Exception("Free football tests: "+football);
        await view.ExecuteScriptAsync("dev.game.key('KeyO');dev.ui.handle('robot:travel')");
        await AwaitJS("dev.game.panel==='robotSetup'&&dev.game.room?.door.area==='hall6'&&document.querySelector('.botTeam img')?.naturalWidth>0",45000);
        var robot=await view.ExecuteScriptAsync(@"(()=>{
           const {game:g,ui}=dev;
           ui.handle('robot:size5');ui.handle('robot:homeT2');ui.handle('robot:awayK1');
           const key=code=>{for(const type of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}))};
           const step=n=>{for(let i=0;i<n;i++)g.update(1/60);g.draw(.02);ui.tick()};
           key('Enter');step(240);
           const r=g.room,m=r.match?.sim;
           if(m?.players.length!==10||m.home!=='T2'||m.away!=='K1'||r.g.seats.length)return 'selection';
           if(m.phase!=='kickoff'||m.last!==null||m.ball.x||m.ball.z||m.teams[1].some(p=>p.x<0||Math.hypot(p.x,p.z)-p.rad<1.5))return 'early pressure';
           if(!document.getElementById('botCall').innerText.includes('开球'))return 'missing restart notice';
           key('KeyQ');step(1);
           if(m.control===1)return 'switch';
           key('Escape');
           if(g.panel!=='robotPause'||menuPointer.hidden)return 'pause pointer';
           ui.handle('robot:again');key('KeyE');step(12);
           if(r.match.sim.stats[0].passes!==1||r.match.sim.control===1)return 'pass';
           key('Backspace');
           if(r.match||!r.g.match.cover.visible)return 'exit';
           key('KeyE');ui.handle('robot:size3');key('Enter');step(86);
           if(r.match.sim.players.length!==6)return 'three';
           key('Space');step(17);
           if(r.match.sim.stats[0].shots!==1)return 'shot';
           key('Backspace');key('Backspace');
           return !g.room;
        })()");
        if(robot!="true")throw new Exception("Robot football tests: "+robot);
        var play=await view.ExecuteScriptAsync(@"(()=>{
           const {game:g,ui}=dev;
           const step=n=>{for(let i=0;i<n;i++)g.update(1/60);g.draw(.016);ui.tick()};
           g.reset();step(1);
           for(const [i,kind] of ['flag','spar','air','lights'].entries()){
              g.key('Digit0');g.key('Digit'+(i+1));
              if(g.panel!=='challenges'||ui.kindPicked!==kind)return 'hub '+kind;
              g.key('Enter');step(153);
              if(g.sport?.kind!==kind||g.sport.clock<0)return 'launch '+kind;
              const s=g.sport,t=s.clock;
              g.key('Digit0');g.update(.2);g.key('Enter');
              if(!g.active||s!==g.sport||s.clock!==t)return 'resume '+kind;
              if(kind==='flag'){g.key('Space');step(3);if(!s.roll)return 'dodge'}
              if(kind==='spar'){g.key('Digit1');step(3);if(!s.match.players[0].action)return 'jab'}
              if(kind==='air'){g.keys.add('Space');step(18);if(s.air.height<.4)return 'lift'}
              if(kind==='lights'){g.key('Space');step(3);if(!s.pulse)return 'magnet'}
              g.key('Escape');step(2);
              if(g.sport||s.root.parent||g.keys.size)return 'leave '+kind;
           }
           g.key('Digit0');ui.handle('challengeBike');
           ui.handle('sportdifficulty:expert');ui.handle('startSport');
           g.keys.add('KeyW');step(190);g.key('KeyE');step(3);
           if(g.sport?.sim.battle.riders[0].kick?.side!==1)return 'race kick';
           g.key('Escape');
           return !g.sport&&g.player.ride?.type==='bicycle';
        })()");
        if(play!="true")throw new Exception("Open challenges: "+play);
''' +s[z:]
p.write_text(s,'utf-8')
print(base)
subprocess.run([shutil.which('pwsh') or 'powershell.exe','-NoProfile','-File','desktop/build.ps1','-Output','Probe.exe'],cwd=base,check=True)
opt=subprocess.STARTUPINFO()
opt.dwFlags|=subprocess.STARTF_USESHOWWINDOW
opt.wShowWindow=subprocess.SW_HIDE
proc=subprocess.run([str(base/'Probe.exe'),'--verify'],cwd=base,timeout=165,startupinfo=opt)
for n in ['mouse-webview.log','window-error.txt','window-check.json']:
 x=base/'.qa'/n
 if x.exists():print(x.read_text('utf-8-sig')[:680])
assert proc.returncode==0
print('PASS WebView2 mouse, pause/resume, two-wheel kicks, jumping, free football Space / Shift + Space, K1/T2 3v3 and 5v5, four challenges and bike battle')
