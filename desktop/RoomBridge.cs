using System;
using System.IO;
using System.Net.Sockets;
using System.Text;
using System.Threading;
using System.Collections.Concurrent;
using System.Security.Cryptography;

// One in-memory pair per explicitly opened GamePage. Only accept small masked
// text messages on the matching origin. The native host stays in WebView2.
internal sealed class RoomBridge : IDisposable {
    readonly object gate=new object();
    readonly Action<string> native;
    Peer first,second;
    bool closed,viaRelay;
    // A seat survives a brief transport loss. A recovery token belongs only
    // to that original socket, never to the invitation URL or the other peer.
    string waitingA,waitingB;
    Timer deadline;
    bool Waiting { get { return waitingA!=null||waitingB!=null; } }
    static string NewPass(){
        var data=new byte[24];
        using(var rng=RandomNumberGenerator.Create())rng.GetBytes(data);
        return Convert.ToBase64String(data).Replace("+","-").Replace("/","_");
    }
    void CancelWait(){
        waitingA=waitingB=null;
        if(deadline!=null){deadline.Dispose();deadline=null;}
    }
    void Depart(){
        CancelWait();
        if(first!=null)first.Send("#LEFT");
        if(second!=null)second.Send("#LEFT");
        if(native==null)first=null;
        second=null;
    }
    void WaitForSeat(){
        if(deadline==null){
            Timer timer=null;
            timer=new Timer(delegate(object unused){
                lock(gate)if(!closed&&deadline==timer&&Waiting)Depart();
            },null,viaRelay?32000:16000,Timeout.Infinite);
            deadline=timer;
        }
        if(first!=null)first.Send("#WAIT");
        if(second!=null)second.Send("#WAIT");
    }
    void Message(Peer peer,string text){
        if(text.Length>0&&text[0]=='#'){
            lock(gate){
                if(closed)return;
                if(peer==first||peer==second){
                    if(text=="#KEEP"){
                        if(peer.Pass==null)peer.Pass=NewPass();
                        peer.Send("#PASS:"+peer.Pass);
                    }
                    if(text=="#QUIT")peer.Intentional=true;
                }else if(peer.Returning&&text.Length==38&&text.StartsWith("#BACK:",StringComparison.Ordinal)){
                    string ticket=text.Substring(6);
                    if(first==null&&waitingA==ticket){first=peer;waitingA=null;}
                    else if(second==null&&waitingB==ticket){second=peer;waitingB=null;}
                    else{peer.Send("#FULL");return;}
                    peer.Returning=false;
                    peer.Pass=ticket;
                    peer.Extend();
                    if(first!=null&&second!=null){
                        CancelWait();first.Send("#RESTORED");second.Send("#RESTORED");
                    }else peer.Send("#WAIT");
                }
            }
            return;
        }
        if(!peer.Returning)Forward(peer,text);
    }
    internal RoomBridge(Action<string> endpoint){
        native=endpoint;
        if(native!=null)first=new Peer(endpoint);
    }
    // The window must read the pair and its reservations in one snapshot.
    // A temporarily empty chair never ends a tunnel during recovery.
    internal enum RoomStatus { Open, Together, Recovering }
    internal RoomStatus Status {
        get {lock(gate){
            if(Waiting)return RoomStatus.Recovering;
            return first!=null&&second!=null?RoomStatus.Together:RoomStatus.Open;
        }}
    }
    internal int Count { get { lock(gate)return (first==null?0:1)+(second==null?0:1); } }
    internal void LocalSend(string msg){
        if(native!=null)Forward(first,msg);
    }
    void Forward(Peer from,string msg){
        if(String.IsNullOrEmpty(msg)||msg.Length>12288||msg[0]!='{')return;
        Peer to;
        lock(gate){
            if(closed||from==null||first==null||second==null)return;
            to=from==first?second:from==second?first:null;
        }
        if(to!=null)to.Send(msg);
    }
    static string Header(string[] headers,string key){
        foreach(string h in headers){
            if(h.Length==0)break;
            if(h.StartsWith(key+":",StringComparison.OrdinalIgnoreCase))return h.Substring(key.Length+1).Trim();
        }
        return "";
    }
    internal bool Upgrade(TcpClient client,NetworkStream stream,string[] headers,string origin,string protocol=null){
        if(Header(headers,"Origin")!=origin||Header(headers,"Sec-WebSocket-Version")!="13"||
           !Header(headers,"Upgrade").Equals("websocket",StringComparison.OrdinalIgnoreCase)||
           Header(headers,"Connection").IndexOf("Upgrade",StringComparison.OrdinalIgnoreCase)<0)return false;
        string key=Header(headers,"Sec-WebSocket-Key");
        try{if(key.Length!=24||Convert.FromBase64String(key).Length!=16)return false;}
        catch(FormatException){return false;}
        string answer;
        using(var sha=SHA1.Create()){
            answer=Convert.ToBase64String(sha.ComputeHash(Encoding.ASCII.GetBytes(key+"258EAFA5-E914-47DA-95CA-C5AB0DC85B11")));
        }
        client.NoDelay=true;
        client.SendTimeout=4000;client.ReceiveTimeout=45000;
        var bytes=Encoding.ASCII.GetBytes("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: "+answer+"\r\n"+(protocol==null?"":"Sec-WebSocket-Protocol: "+protocol+"\r\n")+"\r\n");
        stream.Write(bytes,0,bytes.Length);
        var peer=new Peer(client,stream);
        lock(gate){
            if(closed||!Waiting&&second!=null){
                try{
                    peer.Direct(1,Encoding.ASCII.GetBytes("#FULL"));
                    peer.Direct(8,new byte[]{3,232});
                }finally{peer.Finish();}
                return true;
            }
            // A relay reconnect may spend several seconds on the public tunnel
            // before the first WebSocket frame reaches this loopback listener.
            viaRelay=protocol!=null;
            if(Waiting){
                client.ReceiveTimeout=viaRelay?14500:4500;
                peer.Returning=true;
                peer.Send("#RESUME?");
            }
            else if(first==null){first=peer;first.Send("#A");}
            else{
                second=peer;second.Send("#B");
                first.Send("#GO");second.Send("#GO");
            }
        }
        try{peer.Read(s=>Message(peer,s));}
        finally{
            lock(gate){
                if(first==peer||second==peer){
                    bool keep=peer.Pass!=null&&!peer.Intentional&&(Waiting||first!=null&&second!=null);
                    if(first==peer){first=null;if(keep)waitingA=peer.Pass;}
                    else{second=null;if(keep)waitingB=peer.Pass;}
                    if(keep)WaitForSeat();
                    else Depart();
                }
            }
            peer.Finish();
        }
        return true;
    }
    public void Dispose(){
        lock(gate){
            if(closed)return;
            closed=true;CancelWait();
            if(first!=null)first.Finish();
            if(second!=null)second.Finish();
            first=second=null;
        }
    }
    sealed class Peer {
        readonly TcpClient socket;
        readonly NetworkStream stream;
        readonly Action<string> local;
        readonly BlockingCollection<byte[]> output;
        readonly object writeGate=new object();
        readonly UTF8Encoding utf8=new UTF8Encoding(false,true);
        internal string Pass;
        internal bool Intentional,Returning;
        internal void Extend(){socket.ReceiveTimeout=45000;}
        internal Peer(Action<string> send){local=send;}
        internal Peer(TcpClient client,NetworkStream s){
            socket=client;stream=s;output=new BlockingCollection<byte[]>(64);
            new Thread(Writer){IsBackground=true}.Start();
        }
        void Writer(){
            try{foreach(byte[] b in output.GetConsumingEnumerable())Direct(1,b);}
            catch(IOException){socket.Close();}
            catch(ObjectDisposedException){}
            catch(SocketException){socket.Close();}
        }
        internal void Finish(){
            if(socket!=null){output.CompleteAdding();socket.Close();}
        }
        internal void Send(string text){
            if(local!=null){local(text);return;}
            try{
                var b=utf8.GetBytes(text);
                if(b.Length>16384||!output.TryAdd(b))socket.Close();
            }catch(InvalidOperationException){}
            catch(EncoderFallbackException){}
        }
        internal void Direct(int opcode,byte[] b){
            int len=b.Length,header=len<126?2:4;
            var packet=new byte[len+header];
            packet[0]=(byte)(128|opcode);
            packet[1]=(byte)(len<126?len:126);
            if(header==4){packet[2]=(byte)(len>>8);packet[3]=(byte)len;}
            Array.Copy(b,0,packet,header,len);
            lock(writeGate)stream.Write(packet,0,packet.Length);
        }
        byte Take(){
            int n=stream.ReadByte();
            if(n<0)throw new EndOfStreamException();
            return (byte)n;
        }
        byte[] ReadBytes(int n){
            var b=new byte[n];
            int at=0;
            while(at<n){
                int count=stream.Read(b,at,n-at);
                if(count==0)throw new EndOfStreamException();
                at+=count;
            }
            return b;
        }
        internal void Read(Action<string> deliver){
            var window=DateTime.UtcNow;
            int count=0;
            // A proxy may re-frame a text message. Assemble fragments before
            // decoding UTF-8 and keep the size limit across all fragments.
            MemoryStream fragments=null;
            while(true){
                byte op=Take(),mask=Take();
                bool final=(op&128)!=0;
                if((op&112)!=0||(mask&128)==0)return;
                op&=15;
                int n=mask&127;
                if(n==127||(op>=8&&(!final||n>125)))return;
                if(n==126){n=(Take()<<8)|Take();if(n<126)return;}
                if(op<8){
                    if(op!=(fragments==null?1:0))return;
                    if(n+(fragments==null?0:fragments.Length)>16384)return;
                }
                if((DateTime.UtcNow-window).TotalSeconds>=1){window=DateTime.UtcNow;count=0;}
                if(++count>200)return;
                var k=ReadBytes(4);var data=ReadBytes(n);
                for(int i=0;i<n;i++)data[i]^=k[i%4];
                if(op==8){Direct(8,new byte[]{3,232});return;}
                if(op==9){Direct(10,data);continue;}
                if(op==10)continue;
                if(op>=8)return;
                if(!final||fragments!=null){
                    if(fragments==null)fragments=new MemoryStream();
                    fragments.Write(data,0,n);
                    if(!final)continue;
                    data=fragments.ToArray();fragments.Dispose();fragments=null;
                }
                try{deliver(utf8.GetString(data));}
                catch(DecoderFallbackException){return;}
            }
        }
    }
}
