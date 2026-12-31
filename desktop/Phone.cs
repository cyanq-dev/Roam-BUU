using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using QRCoder;

#if !CAMPUS_WINDOW
[assembly:AssemblyTitle("联大漫游 · 手机试玩")]
[assembly:AssemblyProduct("联大漫游")]
[assembly:AssemblyVersion("2.2.1.0")]
#endif

internal static class PhoneLauncher {
    internal static readonly string Home = AppDomain.CurrentDomain.BaseDirectory;
    internal static void QrResolver() {
        AppDomain.CurrentDomain.AssemblyResolve += (sender,request) => {
            if(new AssemblyName(request.Name).Name!="QRCoder") return null;
            using (var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("QRCoder.dll"))
            using (var memory=new MemoryStream()) {
                stream.CopyTo(memory);
                return Assembly.Load(memory.ToArray());
            }
        };
    }
#if !CAMPUS_WINDOW
    [STAThread] static int Main(string[] args) {
        QrResolver();
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        bool verify=Array.IndexOf(args,"--verify")>=0||Array.IndexOf(args,"--verify-room")>=0;
        try {
            if(Array.IndexOf(args,"--verify-room")>=0){
                var qa=Path.Combine(Home,".qa");
                Directory.CreateDirectory(qa);
                using(var server=new GamePage(IPAddress.Loopback,IPAddress.Parse("255.0.0.0"),true)){
                    var run=System.Diagnostics.Process.GetCurrentProcess().Id.ToString();
                    var prefix=Path.Combine(qa,"duo-"+run);
                    File.WriteAllText(prefix+".txt",server.Address);
                    using(var qr=Qr(server.Address))qr.Save(prefix+".png",System.Drawing.Imaging.ImageFormat.Png);
                    for(int i=0;i<3600&&!File.Exists(prefix+".stop");i++)Thread.Sleep(100);
                }
            }else if(verify) {
                // Never bind a LAN adapter or open a window in QA mode.
                using(var server=new GamePage(IPAddress.Loopback,IPAddress.Parse("255.0.0.0"))) {
                    string qa=Path.Combine(Home,".qa");
                    Directory.CreateDirectory(qa);
                    using(var qr=Qr(server.Address))qr.Save(Path.Combine(qa,"loopback-qr.png"),System.Drawing.Imaging.ImageFormat.Png);
                    File.WriteAllText(Path.Combine(qa,"loopback-qr.txt"),server.Address);
                    var file=File.ReadAllBytes(Path.Combine(Home,"index.html"));
                    var request=(HttpWebRequest)WebRequest.Create(server.Address);
                    request.Proxy=null;request.Timeout=10000;
                    using(var response=request.GetResponse())
                    using(var stream=response.GetResponseStream()) {
                        if(response.ContentLength!=file.Length)throw new Exception("length mismatch");
                        var data=new byte[8192];
                        int at=0,n;
                        while((n=stream.Read(data,0,data.Length))>0)for(int i=0;i<n;i++)
                            if(file[at++]!=data[i])throw new Exception("byte mismatch");
                        if(at!=file.Length)throw new Exception("partial response");
                    }
                    foreach(string route in new[]{"/","/README.md","/index.html","/src/game.js",new Uri(server.Address).PathAndQuery+"wrong"}) {
                        var test=(HttpWebRequest)WebRequest.Create("http://"+new Uri(server.Address).Authority+route);
                        test.Proxy=null;test.Timeout=3500;
                        try { using(var unused=test.GetResponse())throw new Exception("unexpected response"); }
                        catch(WebException ex){
                            using(var response=(HttpWebResponse)ex.Response)if(response==null||response.StatusCode!=HttpStatusCode.NotFound)throw;
                        }
                    }
                    using(var form=new PlayWindow(true)){
                        form.ShowInTaskbar=false;
                        form.Opacity=0;
                        form.StartPosition=FormStartPosition.Manual;
                        form.Location=new Point(-32000,-32000);
                        form.Show();
                        form.ShowPreview(server.Address);
                        form.PerformLayout();
                        form.Refresh();
                        using(var bmp=new Bitmap(form.Width,form.Height)){
                            form.DrawToBitmap(bmp,new Rectangle(0,0,bmp.Width,bmp.Height));
                            bmp.Save(Path.Combine(qa,"loopback-window.png"),System.Drawing.Imaging.ImageFormat.Png);
                        }
                        form.Close();
                    }
                }
            } else Application.Run(new PlayWindow());
            return 0;
        }catch(Exception e) {
            if(verify)File.WriteAllText(Path.Combine(Home,".qa","loopback-error.txt"),e.ToString());
            else MessageBox.Show(e.Message,"联大漫游 · 手机试玩",MessageBoxButtons.OK,MessageBoxIcon.Warning);
            return 1;
        }
    }
#endif
    internal static Bitmap Qr(string url) {
        using(var encoder=new QRCodeGenerator())
        using(var data=encoder.CreateQrCode(url,QRCodeGenerator.ECCLevel.M))
        using(var code=new QRCode(data))return code.GetGraphic(7,Color.FromArgb(10,33,51),Color.White,true);
    }
}

internal sealed class InterfaceChoice {
    internal string Label;
    internal IPAddress Address,Mask;
    internal int Priority;
    public override string ToString(){return Label+"    "+Address;}
    internal static bool Private(IPAddress ip) {
        if(ip.AddressFamily!=AddressFamily.InterNetwork)return false;
        var b=ip.GetAddressBytes();
        return b[0]==10||(b[0]==192&&b[1]==168)||(b[0]==172&&b[1]>=16&&b[1]<32);
    }
    internal static InterfaceChoice[] Choices(){
        var list=new List<InterfaceChoice>();
        foreach(var net in NetworkInterface.GetAllNetworkInterfaces()){
            if(net.OperationalStatus!=OperationalStatus.Up)continue;
            var type=net.NetworkInterfaceType;
            if(type!=NetworkInterfaceType.Wireless80211&&type!=NetworkInterfaceType.Ethernet&&type!=NetworkInterfaceType.GigabitEthernet)continue;
            foreach(var host in net.GetIPProperties().UnicastAddresses){
                if(!Private(host.Address)||host.IPv4Mask==null)continue;
                var name=net.Name;
                int order=type==NetworkInterfaceType.Wireless80211?0:1;
                string desc=(net.Description+" "+name).ToLowerInvariant();
                if(desc.Contains("virtual")||desc.Contains("hyper-v")||desc.Contains("vmware")||desc.Contains("vpn"))order+=10;
                list.Add(new InterfaceChoice{Address=host.Address,Mask=host.IPv4Mask,Label=name,Priority=order});
            }
        }
        list.Sort((a,b)=>a.Priority.CompareTo(b.Priority));
        return list.ToArray();
    }
}

// This listener only knows one in-memory byte array. It never resolves URL
// paths on the filesystem, forwards requests, asks for elevation or writes logs.
internal sealed class GamePage : IDisposable {
    readonly TcpListener server;
    readonly IPAddress bind,mask;
    readonly string path,authority;
    readonly byte[] html;
    readonly HashSet<TcpClient> clients=new HashSet<TcpClient>();
    volatile bool running;
    internal readonly string Address;
    internal int Sent;
    internal readonly RoomBridge Room;
    internal GamePage(IPAddress ip,IPAddress subnet,bool room=false,Action<string> native=null){
        if(room)Room=new RoomBridge(native);
        bind=ip;mask=subnet;
        if(!IPAddress.IsLoopback(ip)&&!InterfaceChoice.Private(ip))throw new InvalidOperationException("请选择本地局域网。");
        string file=Path.Combine(PhoneLauncher.Home,"index.html");
        if(!File.Exists(file))throw new FileNotFoundException("请把手机试玩程序放在游戏 index.html 旁边。");
        html=File.ReadAllBytes(file);
        var ticket=new byte[15];
        using(var rng=RandomNumberGenerator.Create())rng.GetBytes(ticket);
        path="/"+Convert.ToBase64String(ticket).Replace("+","-").Replace("/","_")+(room?"?duo=1":"?touch=1");
        server=new TcpListener(ip,IPAddress.IsLoopback(ip)?0:8867);
        server.ExclusiveAddressUse=true;
        try{server.Start(6);}
        catch(SocketException ex){
            if(ex.SocketErrorCode!=SocketError.AddressAlreadyInUse)throw;
            server=new TcpListener(ip,0);server.ExclusiveAddressUse=true;server.Start(6);
        }
        authority=server.LocalEndpoint.ToString();
        Address="http://"+authority+path;
        running=true;
        var accept=new Thread(Accept){IsBackground=true};
        accept.Start();
    }
    bool SameNetwork(IPAddress peer){
        if(IPAddress.IsLoopback(bind))return IPAddress.IsLoopback(peer);
        if(!InterfaceChoice.Private(peer))return false;
        byte[] host=bind.GetAddressBytes(),remote=peer.GetAddressBytes(),m=mask.GetAddressBytes();
        for(int i=0;i<4;i++)if((host[i]&m[i])!=(remote[i]&m[i]))return false;
        return true;
    }
    void Accept(){
        while(running){
            TcpClient client;
            try{client=server.AcceptTcpClient();}
            catch(SocketException){break;}
            catch(ObjectDisposedException){break;}
            lock(clients){
                if(!running||clients.Count>=6||!SameNetwork(((IPEndPoint)client.Client.RemoteEndPoint).Address)){
                    client.Close();continue;
                }
                clients.Add(client);
            }
            ThreadPool.QueueUserWorkItem(Serve,client);
        }
    }
    void Serve(object state){
        var client=(TcpClient)state;
        try{
            client.ReceiveTimeout=4000;client.SendTimeout=15000;
            using(var stream=client.GetStream()){
                var buffer=new byte[8192];
                int n=0;string header="";
                do {
                    int got=stream.Read(buffer,n,buffer.Length-n);
                    if(got<=0)return;
                    n+=got;header=Encoding.ASCII.GetString(buffer,0,n);
                }while(!header.Contains("\r\n\r\n")&&n<buffer.Length);
                string[] lines=header.Split(new[]{"\r\n"},StringSplitOptions.None);
                string[] first=lines[0].Split(' ');
                bool host=false;
                foreach(var item in lines){
                    if(string.IsNullOrEmpty(item))break;
                    if(item.StartsWith("Host:",StringComparison.OrdinalIgnoreCase))host=item.Substring(5).Trim()==authority;
                }
                bool valid=running&&host&&header.Contains("\r\n\r\n")&&first.Length==3&&first[1]==path&&
                    (first[0]=="GET"||first[0]=="HEAD")&&first[2].StartsWith("HTTP/1.");
                if(running&&host&&Room!=null&&first.Length==3&&first[0]=="GET"&&first[2]=="HTTP/1.1"&&
                   first[1]==path.Split('?')[0]+"/pair"&&Room.Upgrade(client,stream,lines,"http://"+authority))return;
                string status=valid?"200 OK":"404 Not Found";
                var message=Encoding.ASCII.GetBytes("HTTP/1.1 "+status+"\r\nContent-Type: text/html; charset=utf-8\r\n"+
                    "Cache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nX-Content-Type-Options: nosniff\r\n"+
                    "X-Frame-Options: DENY\r\nContent-Length: "+(valid?html.Length:0)+"\r\nConnection: close\r\n\r\n");
                stream.Write(message,0,message.Length);
                if(valid&&first[0]=="GET"){
                    stream.Write(html,0,html.Length);
                    Interlocked.Increment(ref Sent);
                }
            }
        }catch(IOException){}catch(SocketException){}catch(ObjectDisposedException){}catch(InvalidOperationException){}
        finally{lock(clients)clients.Remove(client);client.Close();}
    }
    public void Dispose(){
        running=false;
        if(Room!=null)Room.Dispose();
        server.Stop();
        lock(clients)foreach(var c in clients)c.Close();
    }
}
