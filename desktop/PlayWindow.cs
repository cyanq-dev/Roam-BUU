using System;
using System.Drawing;
using System.Windows.Forms;

internal sealed class PlayWindow : Form {
    readonly Color gold=Color.FromArgb(255,200,75);
    readonly Color main=Color.FromArgb(19,38,53);
    readonly Color quiet=Color.FromArgb(182,207,219);
    readonly Color cyan=Color.FromArgb(103,232,211);
    readonly ComboBox networks;
    readonly Button start,refresh,pair;
    readonly Action<string> local;
    readonly bool verifying;
    bool isRoom;
    readonly Panel paper;
    readonly Label tip,status,method;
    readonly PictureBox qr;
    readonly TextBox address;
    readonly Timer timer;
    DateTime until;
    GamePage session;
    const int W=506;

    Label Note(string text,int x,int y,int w,int h,int size,Color color,bool bold=false,bool center=false){
        var l=new Label{Text=text,ForeColor=color,Location=new Point(x,y),Size=new Size(w,h),BackColor=Color.Transparent,
           TextAlign=center?ContentAlignment.MiddleCenter:ContentAlignment.MiddleLeft,
           Font=new Font("Microsoft YaHei UI",size*.75f,bold?FontStyle.Bold:FontStyle.Regular,GraphicsUnit.Point)};
        Controls.Add(l);return l;
    }
    Button Action(string caption,int x,int y,int w,int h,bool prime){
        var b=new Button{Text=caption,ForeColor=prime?main:Color.White,BackColor=prime?gold:Color.FromArgb(38,63,83),
            Font=new Font("Microsoft YaHei UI",prime?12f:10.5f,FontStyle.Bold,GraphicsUnit.Point),
            FlatStyle=FlatStyle.Flat,Location=new Point(x,y),Size=new Size(w,h),Cursor=Cursors.Hand};
        b.FlatAppearance.BorderSize=0;
        Controls.Add(b);return b;
    }
    internal PlayWindow(bool verify=false,Action<string> native=null){
        local=native;verifying=verify;
        SuspendLayout();
        AutoScaleMode=AutoScaleMode.Dpi;
        AutoScaleDimensions=new SizeF(96,96);
        ClientSize=new Size(W,614);BackColor=main;
        StartPosition=FormStartPosition.CenterScreen;
        Text="联大漫游  ·  同网联机与手机试玩";
        Font=new Font("Microsoft YaHei UI",10.5f,FontStyle.Regular,GraphicsUnit.Point);
        FormBorderStyle=FormBorderStyle.FixedDialog;MaximizeBox=false;
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        AutoScroll=true;
        Note("ROAM  BUU     /     好友联机版",24,14,W-48,24,13,gold,true);
        Note(native!=null?"好友扫码加入":"同网双人 / 试玩",23,39,268,42,27,Color.White,true);
        status=Note("未开启",288,47,195,30,14,cyan,true);
        status.TextAlign=ContentAlignment.MiddleRight;
        Note("电脑和手机连同一 Wi-Fi，选择电脑正在使用的网络。",25,82,W-50,28,15,quiet);
        networks=new ComboBox{DropDownStyle=ComboBoxStyle.DropDownList,FlatStyle=FlatStyle.Flat,
            Location=new Point(25,118),Width=372,Font=new Font("Microsoft YaHei UI",12f,GraphicsUnit.Point)};
        Controls.Add(networks);
        refresh=Action("刷新",405,117,76,31,false);
        paper=new Panel{BackColor=Color.FromArgb(12,28,41),Location=new Point(25,163),Size=new Size(456,272)};
        Controls.Add(paper);
        qr=new PictureBox{BackColor=Color.White,SizeMode=PictureBoxSizeMode.Zoom,
            Location=new Point(99,7),Size=new Size(258,258),Visible=false};
        paper.Controls.Add(qr);
        method=Note("01    选择可信的家庭或个人热点网络\r\n\r\n02    点击「开启双人房间」"+(local==null?"或选择单人试玩":"")+"\r\n\r\n03    打开手机相机，扫描这里的二维码",56,187,403,208,18,Color.White,true);
        paper.Controls.Add(method);
        method.Location=new Point(31,24);
        method.BackColor=paper.BackColor;
        address=new TextBox{Location=new Point(18,446),Size=new Size(W-36,28),BackColor=main,ForeColor=Color.White,ReadOnly=true,
           TextAlign=HorizontalAlignment.Center,BorderStyle=BorderStyle.None,Font=new Font("Consolas",10,FontStyle.Regular,GraphicsUnit.Point),Visible=false};
        Controls.Add(address);
        tip=Note("开启后，同一子网内持有临时链接的人可以加载游戏网页。\r\n仅分享 index.html，15 分钟后自动停止。关闭窗口可提前结束。",14,465,W-28,71,14,quiet,false,true);
        start=Action("单人试玩",25,546,153,46,false);
        pair=Action("开启双人房间",native!=null?25:188,546,native!=null?456:293,46,true);
        start.Visible=native==null;
        AcceptButton=pair;
        tip.Text="双人房间仅限可信的同一 Wi-Fi 或热点，最多两人。\r\n无人使用 15 分钟后关闭。请勿公开二维码。";
        pair.Click+=(o,e)=>{
            if(session==null){Open(true);return;}
            if(!isRoom||local!=null){Stop();return;}
            try{System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(session.Address){UseShellExecute=true});}
            catch{tip.Text="请复制二维码下方的网址，在本机浏览器打开。";}
        };
        refresh.Click+=(o,e)=>Reload();
        start.Click+=(o,e)=>{if(session!=null)Stop();else Open(false);};
        timer=new Timer{Interval=500};
        timer.Tick+=(o,e)=>{
            if(session==null)return;
            if(isRoom&&session.Room.Count==2){
               until=DateTime.UtcNow.AddMinutes(15);
               status.Text="已联机    2 / 2";
               tip.Text="双人房间已连接，请保持此窗口开启。\r\n结束后关闭窗口或点「停止分享」即可断开。";
               return;
            }
            var left=until-DateTime.UtcNow;
            if(left.TotalSeconds<=0){Stop();status.Text="已到时，分享已关闭";return;}
            status.Text=(isRoom?"等候中  ":"试玩中    ")+left.ToString(@"mm\:ss");
            if(isRoom)return;
            if(session.Sent>0)tip.Text="游戏网页已传输，请在手机上横向握持游玩。\r\n停止分享后，已加载的页面可继续游玩，刷新需要重新扫码。";
        };
        FormClosing+=(o,e)=>Stop();
        FormClosed+=(o,e)=>timer.Dispose();
        if(!verify)Reload();
        else {networks.Items.Add(new InterfaceChoice{Label="本机测试",Address=System.Net.IPAddress.Loopback,Mask=System.Net.IPAddress.Parse("255.0.0.0")});networks.SelectedIndex=0;}
        ResumeLayout();
    }
    void Reload(){
        networks.Items.Clear();
        var choices=InterfaceChoice.Choices();
        networks.Items.AddRange(choices);
        pair.Enabled=start.Enabled=choices.Length>0;
        if(choices.Length>0){
            networks.SelectedIndex=0;
            status.Text="未开启";
        }else status.Text="请连接 Wi-Fi 后刷新";
    }
    internal string CheckRoom(string png){
        if(!verifying||local==null)throw new InvalidOperationException("Test room is unavailable");
        Open(true);
        PerformLayout();
        using(var bmp=new Bitmap(Width,Height)){
            DrawToBitmap(bmp,new Rectangle(0,0,bmp.Width,bmp.Height));
            bmp.Save(png,System.Drawing.Imaging.ImageFormat.Png);
        }
        return session.Address;
    }
    internal void SendRoom(string msg){if(session!=null&&session.Room!=null)session.Room.LocalSend(msg);}
    void Open(bool room){
        if(session!=null){Stop();return;}
        var n=networks.SelectedItem as InterfaceChoice;
        if(n==null)return;
        try{
            isRoom=room;
            session=new GamePage(n.Address,n.Mask,room,local);
            if(local!=null)local("#A");
            ShowPreview(session.Address);
            until=DateTime.UtcNow.AddMinutes(15);
            timer.Start();
        }catch(Exception e){
            Stop();
            if(verifying)throw;
            MessageBox.Show(this,e.Message,"暂时无法开启试玩",MessageBoxButtons.OK,MessageBoxIcon.Warning);
        }
    }
    internal void ShowPreview(string link){
        qr.Image=PhoneLauncher.Qr(link);
        qr.Visible=true;method.Visible=false;
        address.Text=link;address.Visible=true;
        status.Text="试玩中    15:00";
        networks.Enabled=refresh.Visible=false;
        start.Text="停止分享";
        pair.Text=local==null?"电脑浏览器加入":"关闭双人房间";
        pair.Visible=isRoom;
        start.Width=isRoom?153:456;
        if(isRoom)pair.Focus();else start.Focus();
        if(isRoom){
           tip.Text=local==null?"电脑点下方按钮，好友扫码。也可以两部手机扫码。\r\n先连接者为房主。联机时请保持本窗口开启。":"你是房主。请好友扫码并用系统浏览器打开。\r\n好友连接后会自动回到游戏，请勿公开链接。";
           status.Text="等候中    15:00";return;
        }
        tip.Text="用手机相机扫码，在系统浏览器中打开。首次加载约 21 MB。\r\n网页仅通过本机局域网传输。关闭本窗口即停止分享。";
    }
    void Stop(){
        timer.Stop();
        var active=session;session=null;
        if(active!=null){
           active.Dispose();
           if(local!=null)local("#END");
        }
        var img=qr.Image;qr.Image=null;if(img!=null)img.Dispose();
        qr.Visible=address.Visible=false;address.Text="";
        method.Visible=true;status.Text="未开启";start.Width=153;start.Text="单人试玩";pair.Text="开启双人房间";pair.Visible=true;
        networks.Enabled=refresh.Visible=true;
        tip.Text="可信同网内扫码，双人房间仅容纳两名玩家。\r\n无人使用 15 分钟后关闭。请勿公开二维码。";
    }
}
