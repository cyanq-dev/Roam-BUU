using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly:AssemblyTitle("联大漫游")]
[assembly:AssemblyProduct("联大漫游 · 八校区")]
[assembly:AssemblyDescription("校园初雪版 · 雪地漂移、雪球投靶、北四环校园实景和双人漫游")]
[assembly:AssemblyVersion("2.3.0.0")]

internal static class Launcher {
    internal static readonly string Home = AppDomain.CurrentDomain.BaseDirectory;
    internal static readonly string Runtime = Path.Combine(Home, "desktop", "runtime");
    internal static readonly string QA = Path.Combine(Home, ".qa");
    internal static bool Test, Preview, PairTest;
    internal static int Code;
    [STAThread]
    static int Main(string[] args) {
        PairTest = Array.IndexOf(args, "--verify-room") >= 0;
        Test = PairTest || Array.IndexOf(args, "--verify") >= 0;
        Preview = Test && Array.IndexOf(args, "--preview") >= 0;
        if (Test) Directory.CreateDirectory(QA);
        AppDomain.CurrentDomain.AssemblyResolve += (o, e) => {
            var name = new AssemblyName(e.Name).Name;
            if (name != "Microsoft.Web.WebView2.WinForms" && name != "Microsoft.Web.WebView2.Core") return null;
            var path = Path.Combine(Runtime, name + ".dll");
            return File.Exists(path) ? Assembly.LoadFrom(path) : null;
        };
        PhoneLauncher.QrResolver();
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.SetUnhandledExceptionMode(UnhandledExceptionMode.ThrowException);
        try {
            Start(Array.IndexOf(args, "--window") < 0);
        } catch(Exception ex) { Error(ex); }
        return Code;
    }
    // Load WebView2 only after the resolver is installed.
    [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.NoInlining)]
    static void Start(bool full) {
        using(var game = new CampusWindow(full))Application.Run(game);
    }
    public static void Error(Exception ex) {
        Code=1;
        if(Test)File.WriteAllText(Path.Combine(QA, "window-error.txt"),ex.ToString());
        else MessageBox.Show("未能打开游戏。请先把压缩包完整解压，保留 index.html 和 desktop 文件夹，并确认系统已安装 Microsoft Edge WebView2 运行时。\n\n也可以双击同目录的 index.html 游玩。\n\n"+ex.Message,"联大漫游", MessageBoxButtons.OK, MessageBoxIcon.Warning);
    }
}

internal sealed class CampusWindow : Form {
    readonly WebView2 view = new WebView2();
    bool full, closing;
    string game;
    PlayWindow pair;
    readonly Stopwatch boot = Stopwatch.StartNew();
    protected override bool ShowWithoutActivation {get {return Launcher.Test;}}
    public CampusWindow(bool startFull) {
        Text="联大漫游";
        StartPosition=FormStartPosition.Manual;
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor=Color.FromArgb(13,25,38);
        MinimumSize=new Size(860,540);
        if(Launcher.Test){ ShowInTaskbar=false; Opacity=0; }
        Width=1280;Height=800;
        CenterToScreen();
        SetScreen(startFull);
        view.DefaultBackgroundColor=BackColor;
        view.Dock=DockStyle.Fill;
        Controls.Add(view);
        Shown+=Ready;
        FormClosing+=(o,e)=>{closing=true;if(pair!=null)pair.Close();};
    }
    void OpenRoom(bool relay=false){
        if(pair==null||pair.IsDisposed){
            PlayWindow owner=null;
            owner=new PlayWindow(Launcher.PairTest,msg=>{
                if(closing||IsDisposed||!IsHandleCreated)return;
                try{BeginInvoke(new Action(()=>{
                    if(closing||pair!=owner)return;
                    if(msg=="#GO"){pair.Hide();Activate();view.Focus();}
                    view.CoreWebView2.PostWebMessageAsString("room:"+msg);
                }));}catch(InvalidOperationException){}
            },relay);
            pair=owner;
            owner.FormClosed+=(s,e)=>{
                if(pair!=owner)return;
                pair=null;
                if(!closing){view.CoreWebView2.PostWebMessageAsString("room:#END");view.Focus();}
            };
        }
        if(Launcher.PairTest){pair.ShowInTaskbar=false;pair.Opacity=0;if(!pair.Visible)pair.Show(this);return;}
        if(!pair.Visible)pair.Show(this);
        pair.Activate();
    }
    void SetScreen(bool value) {
        full=value;
        var screen=Screen.FromControl(this);
        WindowState=FormWindowState.Normal;
        if(full) {
            FormBorderStyle=FormBorderStyle.None;
            Bounds=screen.Bounds;
        } else {
            FormBorderStyle=FormBorderStyle.Sizable;
            var box=screen.WorkingArea;
            int w=Math.Min(box.Width, Math.Max(960,box.Width*3/4));
            int h=Math.Min(box.Height,Math.Max(610,box.Height*3/4));
            Bounds=new Rectangle(box.Left+(box.Width-w)/2,box.Top+(box.Height-h)/2,w,h);
        }
    }
    void Toggle() {
        SetScreen(!full);
        if(!Launcher.Test)view.Focus();
        view.CoreWebView2.PostWebMessageAsString(full?"full":"window");
    }
    async void Ready(object sender, EventArgs e) {
        try {
            game=Launcher.Preview?Path.Combine(Launcher.QA,"work.html"):Path.Combine(Launcher.Home,"index.html");
            if(!File.Exists(game))throw new FileNotFoundException("没有找到 index.html。");
            string data=Launcher.Test?Path.Combine(Launcher.QA,Launcher.PairTest?"webview-pair-test":"webview-test"):
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"BUU-OpenCampus","Player");
            CoreWebView2Environment.SetLoaderDllFolderPath(Launcher.Runtime);
            var options=new CoreWebView2EnvironmentOptions("--use-angle=d3d11 --force-high-performance-gpu");
            var environment=await CoreWebView2Environment.CreateAsync(null,data,options);
            if(closing)return;
            await view.EnsureCoreWebView2Async(environment);
            if(closing)return;
            var core=view.CoreWebView2;
            core.Settings.AreDefaultContextMenusEnabled=false;
            core.Settings.IsZoomControlEnabled=false;
            core.Settings.AreBrowserAcceleratorKeysEnabled=false;
            core.Settings.IsStatusBarEnabled=false;
            core.Settings.IsSwipeNavigationEnabled=false;
            core.Settings.AreHostObjectsAllowed=false;
            view.AllowExternalDrop=false;
            core.NewWindowRequested+=(s,args)=>{args.Handled=true;};
            core.NavigationStarting+=(s,args)=>{
                args.Cancel=!Local(args.Uri);
                if(Launcher.Test)File.WriteAllText(Path.Combine(Launcher.QA,"window-nav.log"),args.Uri+" "+game+" cancel="+args.Cancel);
            };
            if(Launcher.Test)core.NavigationCompleted+=(s,args)=>File.AppendAllText(Path.Combine(Launcher.QA,"window-nav.log")," result="+args.IsSuccess+" "+args.WebErrorStatus);
            core.WebMessageReceived+=(s,args)=>{
                if(!Local(args.Source)||closing)return;
                var key=args.TryGetWebMessageAsString();
                if(key=="screen")Toggle();
                if(key=="room-open"&&(!Launcher.Test||Launcher.PairTest))OpenRoom();
                if(key=="room-relay-open"&&!Launcher.Test)OpenRoom(true);
                if(pair!=null&&key=="room-quit"){pair.Close();return;}
                if(pair!=null&&key!=null&&key.StartsWith("room-send:",StringComparison.Ordinal)&&key.Length<=12300)pair.SendRoom(key.Substring(10));
                if(key=="quit"&&!Launcher.Test)BeginInvoke(new Action(Close));
            };
            await core.AddScriptToExecuteOnDocumentCreatedAsync("window.buuDesktop={full:"+(full?"true":"false")+"};");
            if(closing)return;
            core.Navigate(new Uri(game).AbsoluteUri+(Launcher.Test?"?qa&campus=0":""));
            if(Launcher.PairTest)await VerifyRoom();
            else if(Launcher.Test)await Verify();
            else view.Focus();
        } catch(Exception ex) {
            if(!closing){Launcher.Error(ex);Close();}
        }
    }
    bool Local(string value) {
        Uri uri;
        return Uri.TryCreate(value.Split('?','#')[0],UriKind.Absolute,out uri)&&uri.IsFile&&
            String.Equals(uri.LocalPath,game,StringComparison.OrdinalIgnoreCase);
    }
    async Task AwaitJS(string expression, int limit) {
        long end=boot.ElapsedMilliseconds+limit;
        while(boot.ElapsedMilliseconds<end) {
            if(await view.ExecuteScriptAsync("!!("+expression+")")=="true")return;
            await Task.Delay(65);
        }
        var state=await view.ExecuteScriptAsync("[location.href,document.getElementById('loadStatus')?.textContent,document.hidden,window.framesDrawn]");
        throw new Exception(expression+" timed out\n"+state);
    }
    async Task VerifyRoom(){
        await AwaitJS("window.framesDrawn>4 && window.dev?.game.active",65000);
        var prefix=Path.Combine(Launcher.QA,"native-"+Process.GetCurrentProcess().Id);
        await view.ExecuteScriptAsync("dev.game.key('F2');document.querySelector('[data-room=native]').click()");
        for(int i=0;i<80&&pair==null;i++)await Task.Delay(90);
        if(pair==null)throw new Exception("Missing native room picker");
        string url=pair.CheckRoom(prefix+".png");
        if(!url.StartsWith("http://127.0.0.1:",StringComparison.Ordinal))throw new Exception("Expected loopback");
        File.WriteAllText(prefix+".txt",url);
        await AwaitJS("dev.game.duo.host && dev.game.duo.connected && dev.game.duo.actor?.root.visible",100000);
        await view.ExecuteScriptAsync("dev.game.keys.add('KeyW')");
        await AwaitJS("dev.game.player.speed>1",18000);
        await Task.Delay(530);
        await view.ExecuteScriptAsync("dev.game.resetKeys(); dev.game.duo.propose({kind:'spar'})");
        await AwaitJS("dev.game.duo.playing&&dev.game.sport?.match.elapsed>.1",27000);
        await AwaitJS("dev.game.sport?.match.players[1].points>0",33000);
        await view.ExecuteScriptAsync("dev.game.duo.fail()");
        await AwaitJS("dev.game.active&&!dev.game.sport&&dev.game.duo.connected",12000);
        await AwaitJS("!dev.game.duo.connected&&!dev.game.duo.actor",42000);
        File.WriteAllText(prefix+".ok","paired");
        Close();
    }
    async Task Verify() {
        var core=view.CoreWebView2;
        await AwaitJS("window.framesDrawn>9 && dev.game.active && window.buuDesktop && document.getElementById('autoFull').hidden",46000);
        var path=Path.Combine(Launcher.QA,"window-check.json");
        long loaded=boot.ElapsedMilliseconds;
        await view.ExecuteScriptAsync("dev.game.keys.add('KeyW');window.pos0=dev.game.player.z;window.f0=dev.game.frame");
        await AwaitJS("dev.game.frame>window.f0+38 && dev.game.player.speed>1",9500);
        await view.ExecuteScriptAsync("dev.game.resetKeys(); dev.game.key('KeyH')");
        await AwaitJS("dev.game.panel==='settings'&&!menuPointer.hidden&&getComputedStyle(scene).cursor!=='none'",3500);
        await view.ExecuteScriptAsync("document.querySelector('[data-do=full]').click()");
        await AwaitJS("buuDesktop.full===false",3500);
        if(full)throw new Exception("native window mode");
        await view.ExecuteScriptAsync("document.querySelector('[data-do=full]').click()");
        await AwaitJS("buuDesktop.full===true",3500);
        if(!full||FormBorderStyle!=FormBorderStyle.None)throw new Exception("native fullscreen");
        await view.ExecuteScriptAsync("dev.game.key('KeyH');dev.game.reset();dev.game.key('KeyK')");
        await AwaitJS("dev.game.panel==='skills'&&!menuPointer.hidden&&document.querySelectorAll('.skillChoice').length===9",3500);
        var checks=await view.ExecuteScriptAsync(@"(()=>{
          const {game:g,ui}=dev,host=g.world.people.hosts[0],u=g.skills;
          const key=k=>{for(const action of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(action,{code:'Digit'+k,bubbles:true,cancelable:true}))};
          const advance=time=>{for(let t=0;t<time;t+=1/60)g.update(1/60)};
          dev.freeze=true;
          g.key('Escape');
          const passed=[];
          const setup=d=>{
            Object.assign(host,{...host.home,impact:null,grace:0,route:null,parking:null});
            g.teleport({x:host.x,z:host.z+d,yaw:0});
          };
          for(let i=1;i<=9;i++){
             setup([0,1.08,1.29,1.28,1.941,.937,.86,1.24,1.25,4.6][i]);
             const start=g.player.z;
             key(i);
             if(u.current?.m.key!==i)return 'dispatch '+i;
             advance(.92);
             if(i===9?(u.streak!==0||g.player.z>=start-2.5):u.streak!==1)return 'contact '+i;
             passed.push(i);
          }
          setup(1.12);
          g.key('KeyK');
          document.querySelector('[data-do=""chain:113""]').click();
          advance(1.27);
          if(u.streak!==3)return 'chain '+u.streak;
          g.draw(.016);ui.tick();
          return passed;
        })()");
        if(checks!="[1,2,3,4,5,6,7,8,9]")throw new Exception("Skill checks "+checks);
        await Task.Delay(245);
        using(var file=File.Create(Path.Combine(Launcher.QA,"window-skills.jpg")))await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Jpeg,file);
        await view.ExecuteScriptAsync("dev.game.key('F1')");
        await AwaitJS("dev.game.panel==='honors'&&!menuPointer.hidden&&document.querySelectorAll('#honorList .honorItem').length===33&&document.querySelector('[data-honor=logger]')!==null",4500);
        // The isolated verification profile survives restarts. Wearing a
        // title is a toggle, so exercise the same transition on every run.
        await view.ExecuteScriptAsync("dev.ui.handle('award:item-strikes');if(dev.game.honors.worn==='strikes')dev.ui.handle('award:wear')");
        await AwaitJS("dev.game.honors.worn!=='strikes'&&document.querySelector('[data-do=\"award:wear\"]')?.disabled===false",4500);
        await view.ExecuteScriptAsync("dev.ui.handle('award:wear');dev.ui.handle('award:back');dev.ui.handle('award:card')");
        await AwaitJS("dev.game.honors.worn==='strikes'&&document.querySelector('.honorPoster img')?.naturalWidth===1440",9500);
        await view.ExecuteScriptAsync("dev.game.key('Escape');dev.game.key('F1');dev.freeze=false;dev.game.reset();dev.ui.handle('grove')");
        await AwaitJS("dev.game.panel==='grove'&&dev.game.grove?.places.length>=3",4500);
        await view.ExecuteScriptAsync("dev.game.key('Enter')");
        await AwaitJS("dev.game.grove?.stage==='aim'&&document.getElementById('groveBox')?.offsetWidth>0",4500);
        await view.ExecuteScriptAsync("dev.game.key('Escape');dev.ui.handle('snow')");
        await AwaitJS("dev.game.panel==='snow'&&dev.game.snowRange?.stage==='intro'&&dev.game.climate.snow===1",6000);
        await view.ExecuteScriptAsync("dev.game.key('Enter')");
        await AwaitJS("dev.game.snowRange?.play.ready&&dev.game.active&&document.getElementById('snowHUD').offsetWidth>0",6000);
        await view.ExecuteScriptAsync("dev.game.key('Space')");
        await AwaitJS("dev.game.snowRange?.play.hits===1",8000);
        await view.ExecuteScriptAsync("dev.game.key('Escape');dev.game.key('Escape')");
        await AwaitJS("!dev.game.snowRange&&!dev.game.inPhoto&&dev.game.active&&dev.stage.shared.frost.value===dev.game.climate.snow",4800);
        await view.ExecuteScriptAsync("dev.game.key('KeyV');dev.game.cam.pitch=1.2");
        await AwaitJS("menuPointer.hidden&&dev.game.active&&dev.game.fp&&getComputedStyle(scene).cursor==='none'",3600);
        await Task.Delay(5400);
        var report=await view.ExecuteScriptAsync("(()=>{const gl=dev.stage.renderer.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');return {honors:dev.game.honors.value('strikes'),skills:"+checks+",startupMs:"+loaded+",gpu:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'',canvas:[scene.width,scene.height],css:[innerWidth,innerHeight],full:buuDesktop.full,frames:dev.game.frame,quality:dev.stage.level,fps:dev.stage.budget.fps,campus:dev.p.name,local:dev.game.book.local}})()");
        File.WriteAllText(path,report);
        using(var file=File.Create(Path.Combine(Launcher.QA,"window-check.jpg")))await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Jpeg,file);
        Close();
    }
}
