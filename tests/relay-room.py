"""Offline Windows test. Compile only the two production room classes.
The harness uses a new loopback port and a throwaway in-memory room code.
No relay process, internet requests or personal profile is needed.
"""
import base64
import os
from pathlib import Path
import socket
import subprocess
import struct

ROOT=Path(__file__).resolve().parents[1]
QA=ROOT/'.qa'
HARNESS="""
using System;
class PhoneLauncher {
    internal static readonly string Home=AppDomain.CurrentDomain.BaseDirectory;
    static void Main(string[] args){
        using(var r=new RemoteRoom(null,true,args.Length!=0)){
            Console.WriteLine(r.Port+" "+r.Invite);
            Console.Out.Flush();
            Console.ReadLine();
        }
    }
}
"""

def read(stream,op=1):
    header=stream.read(2)
    assert len(header)==2 and header[0]==128+op
    n=header[1]
    if n==126:n=struct.unpack('!H',stream.read(2))[0]
    value=stream.read(n)
    assert len(value)==n
    return value

def frame(body,op=1,end=True):
    key=os.urandom(4)
    size=len(body)
    length=bytes([size|128]) if size<126 else bytes([254])+struct.pack('!H',size)
    return bytes([op+(128 if end else 0)])+length+key+bytes(ch^key[i%4] for i,ch in enumerate(body))

def verify(exe,alt):
    flags=['alternate'] if alt else []
    proc=subprocess.Popen([str(exe),*flags],stdin=subprocess.PIPE,stdout=subprocess.PIPE,creationflags=subprocess.CREATE_NO_WINDOW)
    files=[]
    try:
        port,invite=proc.stdout.readline().decode('utf-8-sig').strip().split()
        port=int(port)
        code=invite.split('#buu=')[1]
        provider,domain,token=code.split('.')
        assert provider==('BUU2L' if alt else 'BUU2R') and len(token)==32
        domain+=('.lhr.life' if alt else '.trycloudflare.com')
        def connect(path='/roam-buu/pair',host=domain,origin='https://cyanq-dev.github.io',key=token,extra='',version='13'):
            s=socket.create_connection(('127.0.0.1',port),timeout=5)
            f=s.makefile('rb')
            files.extend([f,s])
            header=('GET '+path+' HTTP/1.1\r\nHost: '+host+'\r\nOrigin: '+origin+
                    '\r\nConnection: upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Version: '+version+
                    '\r\nSec-WebSocket-Key: '+base64.b64encode(os.urandom(16)).decode()+
                    '\r\nSec-WebSocket-Protocol: roam.'+key+'\r\n'+extra+'\r\n')
            s.sendall(header.encode('ascii'))
            response=f.readline().split()[1]
            headers=[]
            while True:
                line=f.readline()
                if not line or line==b'\r\n':break
                headers.append(line.lower())
            if response==b'101':
                assert ('sec-websocket-protocol: roam.'+token+'\r\n').lower().encode() in headers
                return s,f
            assert response==b'404' and b'content-length: 0\r\n' in headers
            assert f.read()==b''
            f.close();s.close()
        for options in [
            dict(path='/'),dict(path='/index.html'),dict(path='/README.md'),dict(path='/src/game.js'),
            dict(path='/roam-buu/pair?x'),dict(host='localhost'),dict(origin='https://other.invalid'),
            dict(key=''),dict(key='z'*32),dict(extra='Origin: https://cyanq-dev.github.io\r\n'),dict(version='8')]:
            assert connect(**options) is None
        a,fa=connect()
        assert read(fa)==b'#A'
        b,fb=connect(origin='null')
        assert read(fb)==b'#B'
        assert read(fa)==read(fb)==b'#GO'
        c,fc=connect()
        assert read(fc)==b'#FULL'
        for s,answer,other in ((a,fa,fb),(b,fb,fa)):
            text='{"t":"ping","name":"同学","fill":"'.encode()+b'c'*300+b'"}'
            split=text.index('同'.encode())+1
            s.sendall(frame(text[:split],end=False)+frame(b'hi',9)+frame(text[split:],op=0))
            assert read(answer,10)==b'hi'
            assert read(other)==text
            s.sendall(frame(b'#GO')+frame(b'{"t":"message"}'))
            assert read(other)==b'{"t":"message"}'
        a.sendall(frame(b'{'*11000,end=False)+frame(b'}'*6000,op=0))
        assert read(fb)==b'#LEFT'
    finally:
        for stream in files:stream.close()
        if proc.poll() is None:
            proc.communicate(b'\n',timeout=12)
        assert proc.returncode==0
    with socket.socket() as verify_closed:
        verify_closed.settimeout(1)
        assert verify_closed.connect_ex(('127.0.0.1',port))!=0
    print('OK', 'alternate' if alt else 'primary', '11 rejected, two seats, UTF-8 fragments, ping, size limit, shutdown')

if __name__=='__main__':
    QA.mkdir(exist_ok=True)
    probe=QA/'room-test.cs'
    exe=probe.with_suffix('.exe')
    probe.write_text(HARNESS,encoding='utf-8')
    compiler=Path(os.environ['WINDIR'])/'Microsoft.NET'/'Framework64'/'v4.0.30319'/'csc.exe'
    subprocess.run([str(compiler),'/nologo','/target:exe','/platform:x64','/codepage:65001','/out:'+str(exe),
                    str(probe),str(ROOT/'desktop'/'RemoteRoom.cs'),str(ROOT/'desktop'/'RoomBridge.cs')],check=True,cwd=ROOT)
    for alt in [False,True]:verify(exe,alt)
