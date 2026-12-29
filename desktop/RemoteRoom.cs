using System;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using System.Diagnostics;
using System.Threading;
using System.Collections.Generic;
using System.Runtime.InteropServices;

// The selected temporary tunnel points only at this separate, loopback-only WebSocket listener.
// It never dispatches through GamePage, reads a request path from disk or serves
// a web page. The temporary capability is supplied as a WebSocket subprotocol.
internal sealed class RemoteRoom : IDisposable {
    const string Version="2026.12.2";
    const string Digest="6957105acaf646bd45a85f651057bde93738a7124dc41d6324f8abfe530a7264";
    const int Bytes=56006800;
    const string Download="https://github.com/cloudflare/cloudflared/releases/download/"+Version+"/cloudflared-windows-amd64.exe";
    internal const string Page="https://cyanq-dev.github.io/Roam-BUU/join.html#buu=BUU2R.";
    readonly bool alternate;
    string Domain {get{return alternate?".lhr.life":".trycloudflare.com";}}
    // Provider's ED25519 host key, verified against https://localhost.run/docs/security
    const string KnownHost="localhost.run ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAILVqOuSMnyeGDVO1lG6EaG5In/dXABCchhmHKkuRU2s9\n";
    const string GuestSsh="-F none -T -o BatchMode=yes -o IdentitiesOnly=yes -o IdentityFile=none -o IdentityAgent=none -o PubkeyAuthentication=no -o PasswordAuthentication=no -o KbdInteractiveAuthentication=no -o ForwardAgent=no -o HostKeyAlgorithms=ssh-ed25519 -o StrictHostKeyChecking=yes -o GlobalKnownHostsFile=none -o UserKnownHostsFile=roam_known_hosts -o UpdateHostKeys=no -o CheckHostIP=no -o ExitOnForwardFailure=yes -o ConnectTimeout=18 -o ServerAliveInterval=15 -o ServerAliveCountMax=3";
    const string Origin="https://cyanq-dev.github.io";
    static readonly Regex HostPattern=new Regex(@"https://([a-z0-9][a-z0-9-]{1,61}[a-z0-9])\.trycloudflare\.com(?:[ /|]|$)");
    readonly object gate=new object();
    readonly string secret;
    readonly HashSet<TcpClient> clients=new HashSet<TcpClient>();
    readonly string dir;
    readonly string portable;
    static readonly Regex SharedPattern=new Regex(@"https://([a-z0-9][a-z0-9-]{4,61}[a-z0-9](?:\.[a-z0-9]{2,12})?)\.lhr\.life(?:[^.a-zA-Z0-9-]|$)");
    internal readonly RoomBridge Room;
    readonly TcpListener server;
    Process process;
    RemoteJob job;
    HttpWebRequest request;
    volatile bool closed,registered,limited,rotated;
    volatile string host;
    internal volatile string Progress="正在核对组件";
    internal volatile string Problem;
    internal string Invite { get { var h=host;return closed||!registered||h==null?null:(alternate?Page.Replace("BUU2R.","BUU2L."):Page)+h+"."+secret; } }
    internal int Port {get{return ((IPEndPoint)server.LocalEndpoint).Port;}}
    internal RemoteRoom(Action<string> native,bool testOnly=false,bool viaSsh=false){
        alternate=viaSsh;
        dir=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"BUU-OpenCampus","Relay",Version);
        portable=Path.Combine(PhoneLauncher.Home,"desktop","cloudflared-windows-amd64.exe");
        Room=new RoomBridge(native);
        var token=new byte[24];
        using(var rng=RandomNumberGenerator.Create())rng.GetBytes(token);
        secret=Convert.ToBase64String(token).Replace('+','-').Replace('/','_');
        server=new TcpListener(IPAddress.Loopback,0);
        server.ExclusiveAddressUse=true;
        server.Start(8);
        new Thread(Accept){IsBackground=true}.Start();
        if(testOnly){host="roam-buu-test";registered=true;}
        else new Thread(Run){IsBackground=true}.Start();
    }
    static string Header(string[] lines,string name){
        string result=null;
        foreach(var h in lines){
            if(h.Length==0)break;
            if(!h.StartsWith(name+":",StringComparison.OrdinalIgnoreCase))continue;
            if(result!=null)return "";
            result=h.Substring(name.Length+1).Trim();
        }
        return result??"";
    }
    void Accept(){
        while(!closed){
            TcpClient c;
            try{c=server.AcceptTcpClient();}
            catch(SocketException){break;}
            catch(ObjectDisposedException){break;}
            lock(gate){
                if(closed||clients.Count>=8||!IPAddress.IsLoopback(((IPEndPoint)c.Client.RemoteEndPoint).Address)){c.Close();continue;}
                clients.Add(c);
            }
            ThreadPool.QueueUserWorkItem(Serve,c);
        }
    }
    void Serve(object item){
        var c=(TcpClient)item;
        try{
            c.ReceiveTimeout=4000;c.SendTimeout=4000;
            using(var s=c.GetStream()){
                byte[] data=new byte[8192];int count=0;
                string text="";
                while(count<data.Length){
                    int n=s.Read(data,count,data.Length-count);
                    if(n<=0)return;
                    count+=n;text=Encoding.ASCII.GetString(data,0,count);
                    if(text.Contains("\r\n\r\n"))break;
                }
                string[] lines=text.Split(new[]{"\r\n"},StringSplitOptions.None);
                string origin=Header(lines,"Origin"),key="roam."+secret;
                if(!closed&&registered&&host!=null&&text.EndsWith("\r\n\r\n",StringComparison.Ordinal)&&
                   lines[0]=="GET /roam-buu/pair HTTP/1.1"&&
                   Header(lines,"Host")==host+Domain&&(origin==Origin||origin=="null")&&
                   Header(lines,"Sec-WebSocket-Protocol")==key&&Room.Upgrade(c,s,lines,origin,key))return;
                var reject=Encoding.ASCII.GetBytes("HTTP/1.1 404 Not Found\r\nCache-Control: no-store\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
                s.Write(reject,0,reject.Length);
            }
        }catch(IOException){}catch(SocketException){}catch(ObjectDisposedException){}catch(InvalidOperationException){}
        finally{lock(gate)clients.Remove(c);c.Close();}
    }
    static bool Match(string path){
        if(!File.Exists(path))return false;
        using(var f=File.OpenRead(path)){
            if(f.Length!=Bytes)return false;
            using(var sha=SHA256.Create())return BitConverter.ToString(sha.ComputeHash(f)).Replace("-","").Equals(Digest,StringComparison.OrdinalIgnoreCase);
        }
    }
    static void PlainDirectory(string path){
        Directory.CreateDirectory(path);
        if((File.GetAttributes(path)&FileAttributes.ReparsePoint)!=0)throw new IOException();
    }
    string Tool(){
        var cached=Path.Combine(dir,"cloudflared.exe");
        if(Match(portable))return portable;
        if(Match(cached))return cached;
        if(File.Exists(cached))throw new InvalidDataException();
        Progress="下载连接组件  0%";
        var req=(HttpWebRequest)WebRequest.Create(Download);
        req.Timeout=45000;req.ReadWriteTimeout=30000;
        req.UserAgent="Roam-BUU/2.1";req.MaximumAutomaticRedirections=5;
        lock(gate){if(closed)return null;request=req;}
        using(var response=(HttpWebResponse)req.GetResponse())
        using(var stream=response.GetResponseStream())
        using(var data=new MemoryStream(Bytes)){
            if(response.ResponseUri.Scheme!=Uri.UriSchemeHttps||response.StatusCode!=HttpStatusCode.OK)throw new WebException();
            var buf=new byte[65536];
            int n;
            while(!closed&&(n=stream.Read(buf,0,buf.Length))>0){
                if(data.Length+n>Bytes)throw new InvalidDataException();
                data.Write(buf,0,n);
                Progress="下载连接组件  "+(data.Length*100/Bytes)+"%";
            }
            if(closed)return null;
            data.Position=0;
            using(var sha=SHA256.Create()){
                if(data.Length!=Bytes||!BitConverter.ToString(sha.ComputeHash(data)).Replace("-","").Equals(Digest,StringComparison.OrdinalIgnoreCase))throw new InvalidDataException();
            }
            // Install only fully verified bytes, never overwrite an existing tool.
            if(!File.Exists(cached)){
                string pending=Path.Combine(dir,"download-"+Guid.NewGuid().ToString("N")+".tmp");
                using(var f=new FileStream(pending,FileMode.CreateNew,FileAccess.Write,FileShare.None))data.WriteTo(f);
                File.Move(pending,cached);
            }
            if(!Match(cached))throw new InvalidDataException();
        }
        return cached;
    }
    void Log(object sender,DataReceivedEventArgs a){
        string line=a.Data;
        if(closed||String.IsNullOrEmpty(line))return;
        if(alternate){
            if(!line.Contains("tunnel.registered"))return;
            var issued=SharedPattern.Match(line);
            if(!issued.Success)return;
            if(registered&&host!=issued.Groups[1].Value){rotated=true;return;}
            host=issued.Groups[1].Value;registered=true;
            return;
        }
        var m=HostPattern.Match(line);
        if(m.Success)host=m.Groups[1].Value;
        if(line.Contains("Registered tunnel connection"))registered=true;
        if(line.Contains("status 429")||line.Contains("429 Too Many")||line.Contains("rate limit"))limited=true;
        // Deliberately do not print or persist tunnel names, credentials, IPs or logs.
    }
    void Run(){
        bool starting=false;
        try{
            PlainDirectory(dir);
            string file=alternate?Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System),"OpenSSH","ssh.exe"):Tool();
            if(closed||file==null)return;
            if(alternate&&!File.Exists(file)){Problem="电脑没有 Windows OpenSSH 客户端，请选择 Cloudflare 线路。";return;}
            starting=true;Progress="正在申请临时房间";
            var config=Path.Combine(dir,alternate?"roam_known_hosts":"empty.yml");
            string contents=alternate?KnownHost:"{}\n";
            if(!File.Exists(config)){
                var initial=Encoding.ASCII.GetBytes(contents);
                using(var stream=new FileStream(config,FileMode.CreateNew,FileAccess.Write,FileShare.Read))stream.Write(initial,0,initial.Length);
            }
            using(var locked=new FileStream(config,FileMode.Open,FileAccess.Read,FileShare.Read))
            using(var check=new StreamReader(locked))
            using(var binary=new FileStream(file,FileMode.Open,FileAccess.Read,FileShare.Read)){
                if(locked.Length!=contents.Length||check.ReadToEnd()!=contents||(!alternate&&!Match(file)))throw new InvalidDataException();
                var args=alternate?GuestSsh+" -R 80:127.0.0.1:"+Port+" nokey@localhost.run -- --output json":"tunnel --config \""+config+"\" --no-autoupdate --metrics 127.0.0.1:0 --url http://127.0.0.1:"+Port;
                var info=new ProcessStartInfo(file,args){UseShellExecute=false,CreateNoWindow=true,WindowStyle=ProcessWindowStyle.Hidden,
                      WorkingDirectory=dir,RedirectStandardInput=true,RedirectStandardError=true,RedirectStandardOutput=true};
                // Isolate this child from any personal named-tunnel configuration.
                info.EnvironmentVariables.Clear();
                foreach(string name in new[]{"WINDIR","SystemRoot","COMSPEC","TEMP","TMP","PATH","ProgramData","PROCESSOR_ARCHITECTURE","NUMBER_OF_PROCESSORS","HTTPS_PROXY","HTTP_PROXY","NO_PROXY"}){
                    string value=Environment.GetEnvironmentVariable(name);
                    if(!String.IsNullOrEmpty(value))info.EnvironmentVariables[name]=value;
                }
                info.EnvironmentVariables["USERPROFILE"]=dir;info.EnvironmentVariables["HOME"]=dir;
                info.EnvironmentVariables["APPDATA"]=dir;info.EnvironmentVariables["LOCALAPPDATA"]=dir;
                lock(gate){
                    if(closed)return;
                    var p=new Process{StartInfo=info};
                    p.ErrorDataReceived+=Log;p.OutputDataReceived+=Log;
                    process=p;
                    if(!p.Start())throw new IOException();
                    job=new RemoteJob(p);
                    p.StandardInput.Close();
                    p.BeginErrorReadLine();p.BeginOutputReadLine();
                }
                var timer=Stopwatch.StartNew();
                for(;;){
                    lock(gate){
                        if(closed)return;
                        if(process.HasExited)break;
                    }
                    if(rotated||(!registered&&timer.Elapsed.TotalSeconds>(alternate?42:72)))break;
                    Thread.Sleep(180);
                }
            }
            if(!closed)Problem=rotated?"临时网址已轮换，请重新开房并发送新链接。":alternate?(registered?"中转已停止。可重新开房或更换线路。":"未接通 localhost.run。可试 Cloudflare 线路或换热点。"):limited?"Cloudflare 正在限流。可选择 localhost.run 线路或稍后再试。":registered?"临时中转已断开，请重新开房。":"中转未接通。请改用 localhost.run 线路，或换热点。";
        }catch(InvalidDataException){
            if(!closed)Problem="连接组件校验未通过，已停止。请按快速开始说明放入官方版本。";
        }catch(Exception){
            if(!closed)Problem=starting?"中转组件无法启动，请检查系统与网络。":"未能准备连接组件，可按快速开始说明手动放入官方版本。";
        }finally{Dispose();}
    }
    public void Dispose(){
        lock(gate){
            if(closed)return;
            closed=true;
            server.Stop();
            foreach(var c in clients)c.Close();
            if(request!=null)request.Abort();
            if(job!=null)job.Dispose();
            if(process!=null){
                try{if(!process.HasExited&&!process.WaitForExit(350))process.Kill();}
                catch(InvalidOperationException){}catch(System.ComponentModel.Win32Exception){}
                process.Dispose();
            }
        }
        Room.Dispose();
    }
}

// A private job with KILL_ON_JOB_CLOSE prevents an orphaned tunnel if the
// launcher exits unexpectedly. No other running processes are added to it.
internal sealed class RemoteJob : IDisposable {
    [DllImport("kernel32.dll",CharSet=CharSet.Unicode)] static extern IntPtr CreateJobObject(IntPtr security,string name);
    [DllImport("kernel32.dll")] static extern bool SetInformationJobObject(IntPtr h,int kind,IntPtr data,uint length);
    [DllImport("kernel32.dll")] static extern bool AssignProcessToJobObject(IntPtr job,IntPtr process);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
    IntPtr handle;
    internal RemoteJob(Process process){
        handle=CreateJobObject(IntPtr.Zero,null);
        if(handle==IntPtr.Zero)throw new IOException();
        // JOBOBJECT_EXTENDED_LIMIT_INFORMATION for both x64 launchers.
        var raw=new byte[144];
        Buffer.BlockCopy(BitConverter.GetBytes(0x2000),0,raw,16,4);
        var p=Marshal.AllocHGlobal(raw.Length);
        try{
            Marshal.Copy(raw,0,p,raw.Length);
            if(!SetInformationJobObject(handle,9,p,(uint)raw.Length)||!AssignProcessToJobObject(handle,process.Handle))throw new IOException();
        }catch{Dispose();throw;}
        finally{Marshal.FreeHGlobal(p);}
    }
    public void Dispose(){if(handle!=IntPtr.Zero){CloseHandle(handle);handle=IntPtr.Zero;}}
}
