/* Power Pole Adept cutaways. The renderer supplies resolved combat events and
   disposable stage bodies. These drawings never change the battle or its RNG. */
(()=> {
  "use strict";
  const library=window.SagaSignatureCinema;
  if(!library)return;
  const cyan="#29efff", ice="#e7ffff", red="#e35651", gold="#ffe29a";
  const echoImages=new WeakMap();
  const TAU=Math.PI*2;
  const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
  const smooth=v=>v*v*(3-2*v);
  const between=(p,lo,hi)=>smooth(clamp((p-lo)/(hi-lo)));
  const mix=(a,b,t)=>a+(b-a)*t;
  const point=(x,y)=>({x,y});
  const segment=(a,b,t)=>point(mix(a.x,b.x,t),mix(a.y,b.y,t));
  const windowed=(p,a,b,c,d)=>between(p,a,b)*(1-between(p,c,d));
  const styles={
    sweep: {pose:"attack", anchor:[.985,.425], color:cyan, map:"pole", timing:.59},
    vault: {pose:"vault", anchor:[.97,.985], color:cyan, map:"pole", timing:.54},
    kick:  {pose:"kick", anchor:[.925,.495], color:cyan, map:"kick", timing:.60},
    comet: {pose:"kick", anchor:[.925,.495], color:cyan, map:"kick", timing:.61},
    mark:  {pose:"idle", anchor:[.91,.30], color:cyan, map:"palm", timing:.56},
    relayKid:{pose:"attack", anchor:[.981,.385], color:gold, map:"pole", timing:.49},
    relayAli:{pose:"vault", anchor:[.97,.985], color:cyan, map:"pole", timing:.60}
  };
  function dimensions(a){
    const im=a.image;
    const ratio=im?.naturalHeight?im.naturalWidth/im.naturalHeight:.85;
    const h=Math.min(a.height,(a.widthCap||Infinity)/ratio);
    return {w:h*ratio,h};
  }
  function offset(a,anchor,face,angle=0){
    const box=dimensions(a),x=(anchor[0]-.5)*box.w*face,y=(anchor[1]-1)*box.h;
    return point(x*Math.cos(angle)-y*Math.sin(angle),x*Math.sin(angle)+y*Math.cos(angle));
  }
  function cubic(a,b,c,d,t){
    return segment(segment(segment(a,b,t),segment(b,c,t),t),segment(segment(b,c,t),segment(c,d,t),t),t);
  }
  function makeTrack(f,a,key){
    const leadDirection=f.dir||Math.sign(f.aim.x-a.homeX)||1,s=f.size;
    const d=key==="relayAli"?-leadDirection:leadDirection;
    const lane=x=>leadDirection===1?x*f.w:(1-x)*f.w;
    const team=key==="relayKid"||key==="relayAli";
    const home=team?point(lane(key==="relayKid"?.27:.895),f.floor-(key==="relayAli"?s*.04:0)):point(a.homeX,a.homeY);
    const victim=f.target||f.defenders?.[0];
    // Aim at the original lane. A successful evade visibly leaves the attack.
    const mid=key==="kick"||key==="comet"?.36:key==="relayAli"?.60:.46;
    const target=point(victim?.homeX??f.aim.x,(victim?.homeY??f.floor)-(victim?.height??s)*mid);
    const angle=key==="sweep"?-.075*d:key==="relayKid"?-.055*d:key==="comet"?-.17*d:key==="kick"?-.12*d:0;
    const pin=offset(a,styles[key].anchor,d,angle);
    const contact=point(target.x-pin.x,target.y-pin.y);
    const rim=Math.min(f.w*.065,s*.18);
    const landing=point(clamp(target.x+d*s*.52,rim,f.w-rim),home.y-s*.015);
    const restTip=offset(a,styles[key].anchor,d,0);
    const pole=point(home.x+restTip.x,home.y+restTip.y);
    const staysAcross=key==="vault" && typeof f.scene.event.poleLanding==="string" && !!f.scene.event.poleLanding;
    return {home,target,contact,landing,pole,d,s,angle,staysAcross,box:dimensions(a),w:f.w,h:f.h};
  }
  function sample(t,key,p){
    const {home:h,target:v,contact:q,landing:l,d,s}=t;
    let pos=point(h.x,h.y),angle=0,face=d;
    const ready=between(p,.07,.22)*(1-between(p,.22,.38));
    if(key==="mark"){
      pos.x+=d*s*.04*windowed(p,.14,.33,.67,.93);
      angle=d*.025*ready;
    }else if(key==="vault"||key==="relayAli"){
      const relay=key==="relayAli",start=relay?.31:.20,touch=relay?.615:.575;
      const release=touch+(relay?.04:.075),fall=between(p,release,.85),exit=t.staysAcross?0:between(p,.865,.99);
      const takeoff=between(p,start,touch);
      const top=Math.min(h.y,v.y+s*.36)-(relay?.45:.52)*s;
      if(p<=touch){
        pos=cubic(h,point(h.x+d*s*.13,top),point(q.x-d*s*.27,q.y-s*.20),q,takeoff);
        pos.x-=d*s*.05*ready;
        angle=d*.19*Math.sin(Math.PI*takeoff);
      }else{
        pos=segment(q,l,fall);pos.y-=s*(relay?.24:.21)*Math.sin(Math.PI*fall);
        pos=segment(pos,h,exit);pos.y-=s*.18*Math.sin(Math.PI*exit);
        angle=d*(.27*Math.sin(Math.PI*fall)-.12*Math.sin(Math.PI*exit));
        if(fall>.80&&exit<.65)face=-d;
      }
      // Allow for the rotated image footprint and the camera's mild punch-in.
      // The raised hand and staff must remain below the top edge on a wide screen.
      const half=t.box.w/2,cos=Math.cos(angle),sin=Math.sin(angle);
      const topEdge=-half*Math.abs(sin)-t.box.h*Math.max(0,cos);
      const sideMin=-half*Math.abs(cos)+Math.min(0,t.box.h*sin);
      const sideMax=half*Math.abs(cos)+Math.max(0,t.box.h*sin);
      const margin=Math.min(21,t.w*.045);
      pos.y=Math.max(pos.y,Math.min(57,t.h*.067)-topEdge);
      pos.x=clamp(pos.x,margin-sideMin,t.w-margin-sideMax);
    }else if(key==="relayKid"){
      const reach=between(p,.15,.46),back=between(p,.53,.82);
      const to=point(q.x-d*s*.045,q.y+s*.09);
      pos=segment(segment(h,to,reach),point(h.x+d*s*.03,h.y),back);
      pos.y-=s*.105*Math.sin(Math.PI*reach);
      angle=d*(-.08*reach+.08*back-.035*ready);
    }else{
      const ultimate=key==="comet",sweep=key==="sweep";
      const start=ultimate?.24:sweep?.22:.19;
      const touch=styles[key].timing,approach=between(p,start,touch);
      const recover=between(p,touch+.095,.97);
      const destination=point(q.x,q.y);
      pos=segment(h,destination,approach);
      const lift=s*(ultimate?.59:sweep?.075:.39);
      pos.y-=lift*Math.sin(Math.PI*approach);
      pos.x-=d*s*(ultimate?.13:.07)*ready;
      const overshoot=windowed(p,touch,touch+.05,touch+.06,touch+.21);
      pos.x+=d*s*(sweep?.035:.105)*overshoot;
      pos=segment(pos,h,recover);
      pos.y-=s*(sweep?.02:.20)*Math.sin(Math.PI*recover);
      angle=t.angle*approach*(1-recover)+d*.055*ready;
    }
    return {...pos,angle,face};
  }
  function motion(key){
    return (f,a)=>{
      const p=f.still?styles[key].timing:f.p;
      if(!Number.isFinite(a.homeX)||!Number.isFinite(f.size))return;
      const poised=p<.16||p>.925;
      if(key==="vault")a.height*=.88;
      const desired=poised?"idle":styles[key].pose;
      const image=a.model?.images?.[desired]||(desired==="idle"?a.model?.images?.idle:null);
      if(image){a.image=image;a.pose=desired;}
      a.anchor=poised?[.77,.40]:styles[key].anchor;
      const track=makeTrack(f,a,key);
      a.adeptTrack=track;
      if(key==="relayKid"||key==="relayAli"){a.homeX=track.home.x;a.homeY=track.home.y;}
      const placement=sample(track,key,p);
      a.x=placement.x;a.y=placement.y;a.face=placement.face;a.angle=placement.angle;
      a.advance=0; // The effect draws this exact route, including its return arc.
    };
  }
  function line(c,points,color,width,opacity=1){
    if(points.length<2||opacity<=.006)return;
    c.save();c.globalAlpha*=clamp(opacity);c.strokeStyle=color;c.lineWidth=width;
    c.lineCap="round";c.lineJoin="round";c.beginPath();c.moveTo(points[0].x,points[0].y);
    for(const p of points.slice(1))c.lineTo(p.x,p.y);
    c.stroke();c.restore();
  }
  function digit(c,x,y,em,one,tilt,opacity){
    if(opacity<=.02||em<2.2)return;
    c.save();c.translate(x,y);c.rotate(tilt);c.scale(em,em);
    c.globalAlpha*=clamp(opacity);c.lineCap="round";c.lineJoin="round";
    const make=()=>{
      c.beginPath();
      if(one){c.moveTo(-.23,-.17);c.lineTo(.04,-.42);c.lineTo(.04,.40);c.moveTo(-.20,.40);c.lineTo(.25,.40);}
      else{
        c.moveTo(-.21,-.26);c.quadraticCurveTo(-.20,-.43,.01,-.43);c.quadraticCurveTo(.24,-.43,.24,-.25);
        c.lineTo(.24,.22);c.quadraticCurveTo(.24,.41,.02,.41);c.quadraticCurveTo(-.23,.41,-.23,.22);c.closePath();
      }
    };
    c.strokeStyle="#003a78";c.lineWidth=.34;make();c.stroke();
    c.shadowColor=cyan;c.shadowBlur=2.4;c.strokeStyle=cyan;c.lineWidth=.19;make();c.stroke();
    c.shadowBlur=0;c.strokeStyle=ice;c.lineWidth=.075;make();c.stroke();c.restore();
  }
  function echo(c,a,ghost,opacity){
    if(!a.image||typeof document==="undefined")return;
    let mask=echoImages.get(a.image);
    if(!mask){
      mask=document.createElement("canvas");
      const w=a.image.naturalWidth||a.image.width,h=a.image.naturalHeight||a.image.height;
      if(!w||!h)return;
      mask.height=220;mask.width=Math.max(1,Math.round(w*mask.height/h));
      const m=mask.getContext("2d");
      m.drawImage(a.image,0,0,mask.width,mask.height);
      m.globalCompositeOperation="source-in";m.fillStyle="#32cde9";m.fillRect(0,0,mask.width,mask.height);
      m.globalCompositeOperation="destination-out";m.fillStyle="rgba(0,0,0,.67)";
      for(let y=2;y<mask.height;y+=6)m.fillRect(0,y,mask.width,2);
      echoImages.set(a.image,mask);
    }
    const box=dimensions(a);
    c.save();c.globalAlpha*=opacity;c.translate(ghost.x,ghost.y);c.rotate(ghost.angle);c.scale(ghost.face,1);
    c.drawImage(mask,-box.w/2,-box.h,box.w,box.h);c.restore();
  }
  // The data trail is attached to the travel path; it never becomes a beam.
  function trail(f,a,key,p){
    const t=a.adeptTrack;if(!t||key==="mark"||key==="relayKid")return;
    const s=f.size,cloud=key==="comet",relay=key==="relayAli";
    const intensity=f.still?.82:windowed(p,relay?.32:.20,relay?.41:.32,.83,.955);
    if(intensity<.01)return;
    const passed=f.still?(cloud?.17:.105):(cloud?.25:relay?.14:.17);
    const samples=[];
    for(let i=0;i<=13;i++){
      const k=i/13,at=sample(t,key,clamp(p-passed*(1-k)));
      samples.push(point(at.x-t.d*s*.16,at.y-s*(key==="sweep"?.31:key==="vault"||relay?.36:.31)));
    }
    const travel=Math.hypot(samples[13].x-samples[0].x,samples[13].y-samples[0].y);
    if(travel<s*.055)return;
    const c=f.c,left=[],right=[];
    for(let i=0;i<samples.length;i++){
      const k=i/(samples.length-1),prev=samples[Math.max(0,i-1)],next=samples[Math.min(13,i+1)];
      const dx=next.x-prev.x,dy=next.y-prev.y,len=Math.hypot(dx,dy)||1;
      const half=s*(cloud?.026:.019)*Math.sin(Math.PI*k)**.64;
      left.push(point(samples[i].x-dy/len*half,samples[i].y+dx/len*half));
      right.push(point(samples[i].x+dy/len*half,samples[i].y-dx/len*half));
    }
    c.save();c.globalAlpha*=intensity;c.shadowColor="#00c8ff";c.shadowBlur=Math.max(2,s*.019);
    const paint=c.createLinearGradient(samples[0].x,samples[0].y,samples[13].x,samples[13].y);
    paint.addColorStop(0,"rgba(0,107,207,0)");paint.addColorStop(.20,"rgba(0,178,237,.50)");
    paint.addColorStop(.67,"rgba(14,220,247,.90)");paint.addColorStop(1,"rgba(189,255,255,.97)");
    c.fillStyle=paint;c.beginPath();c.moveTo(left[0].x,left[0].y);
    for(const pt of [...left.slice(1),...right.reverse()])c.lineTo(pt.x,pt.y);
    c.closePath();c.fill();c.restore();
    line(c,samples.slice(3),ice,Math.max(1.2,s*.005),intensity*.83);
    const count=f.still?3:cloud?8:relay?4:5;
    for(let i=0;i<count;i++){
      const k=clamp((i+.55)/count,.02,.96),at=samples[Math.round(k*12)];
      const alternate=i%2?-1:1,drift=s*(.046+.029*(1-k))*alternate;
      digit(f.c,at.x,at.y+drift,Math.max(8,s*(cloud?.068:.055)),(i+(cloud?1:0))%3!==0,
        t.d*(.10-.18*k),intensity*(.70+k*.29));
    }
    if(cloud&&!f.still&&p>.28&&p<.63&&a.image){
      for(const lag of [.16,.105]){
        const ghost=sample(t,key,p-lag);
        if(Math.abs(ghost.x-a.x)<s*.34)continue;
        echo(f.c,a,ghost,.23*intensity);
      }
    }
  }
  function arc(c,x,y,rx,ry,first,last,rotation,color,width,opacity){
    if(opacity<=.01||rx<=0||ry<=0)return;
    c.save();c.globalAlpha*=clamp(opacity);c.strokeStyle=color;c.lineWidth=width;c.lineCap="round";
    c.beginPath();c.ellipse(x,y,rx,ry,rotation,first,last);c.stroke();c.restore();
  }
  function contact(f,at,p,force,confirmed){
    if(!confirmed||force<.01)return;
    const s=f.size,spread=f.still?.48:between(p,.55,.77);
    for(let i=0;i<6;i++){
      const angle=(i*.94-.48)*f.dir,length=s*(i%2?.095:.16)*(1+.45*spread);
      const inner=s*(.045+.04*spread);
      line(f.c,[point(at.x+Math.cos(angle)*inner,at.y+Math.sin(angle)*inner),
        point(at.x+Math.cos(angle)*length,at.y+Math.sin(angle)*length)],
        i%2?cyan:"#fff2bd",Math.max(1,s*(i%2?.006:.011))*(1-spread*.35),force);
    }
    arc(f.c,at.x,at.y,s*.10*(.4+spread),s*.075*(.4+spread),0,TAU,0,"#c9fcff",Math.max(1,s*.005),force*.75);
  }
  function swept(f,a,key,p){
    const t=a.adeptTrack||makeTrack(f,a,key),kid=key==="relayKid";
    const hand=f.g.hand(a),turn=Math.PI*(.45+1.17*between(p,kid?.25:.28,kid?.52:.67));
    const intensity=f.still?.65:windowed(p,kid?.20:.25,kid?.30:.37,kid?.50:.61,kid?.64:.77);
    const s=f.size,d=t.d;
    // A crescent of reflected light follows the painted pole tip. The pole
    // itself stays on its original inked sprite.
    f.c.save();f.c.translate(hand.x,hand.y);f.c.scale(d,1);
    for(let j=0;j<2;j++){
      const rx=s*(kid?.18:.23)*(1-j*.12),ry=s*(kid?.10:.14)*(1-j*.16);
      arc(f.c,-rx*.80,ry*.14,rx,ry,turn-.88,turn+.22,-.24,j?gold:red,
        Math.max(1,s*(j?.005:.012)),intensity*(j?.85:.64));
    }
    f.c.restore();
    const impact=f.still?.7:windowed(p,.555,.595,.64,.74);
    if(!kid)contact(f,t.target,p,impact,f.connected);
  }
  function vaulted(f,a,key,p){
    const t=a.adeptTrack||makeTrack(f,a,key),s=f.size,relay=key==="relayAli";
    const touch=f.still?.5:windowed(p,relay?.35:.22,relay?.43:.30,relay?.49:.36,relay?.62:.54);
    const pulse=f.still?.62:between(p,relay?.36:.22,relay?.61:.52);
    arc(f.c,t.pole.x,t.pole.y,s*(.065+.13*pulse),s*(.016+.033*pulse),0,TAU,0,ice,Math.max(1,s*.007),touch*.78);
    for(let i=0;i<4;i++){
      const dir=i%2?1:-1,dx=dir*s*(.035+.035*i),dy=-s*(.05+.011*i);
      line(f.c,[point(t.pole.x+dx*.41,t.pole.y+dy*.4),point(t.pole.x+dx*(.7+pulse),t.pole.y+dy*(.7+pulse))],
        i%2?cyan:gold,Math.max(1,s*.007),touch*(1-.34*pulse));
    }
    const impact=f.still?.67:windowed(p,.55,.60,.65,.76);
    contact(f,t.target,p,impact,f.connected);
  }
  function kicked(f,a,key,p){
    const t=a.adeptTrack||makeTrack(f,a,key),boot=f.g.hand(a),s=f.size;
    const flash=f.still?.74:windowed(p,.40,.53,.64,.78);
    if(flash>.01){
      for(let i=0;i<3;i++){
        const length=s*(key==="comet"?.30:.21)*(1-i*.18),off=(i-1)*s*.023;
        line(f.c,[point(boot.x-a.face*length,boot.y+off+s*.032),point(boot.x-a.face*s*.04,boot.y+off)],
          i%2?ice:"#ff806c",Math.max(1,s*(i===1?.009:.006)),flash*(i===1?.78:.56));
      }
    }
    const impact=f.still?.81:windowed(p,.555,.60,.675,.78);
    contact(f,t.target,p,impact,f.connected);
    if(key==="comet"){
      const flare=f.still?.60:windowed(p,.58,.62,.72,.84),k=f.still?.44:between(p,.58,.84);
      arc(f.c,t.target.x,t.target.y,s*(.10+.22*k),s*(.06+.11*k),.4,2.7,-.35*f.dir,cyan,Math.max(1,s*.009),flare);
    }
  }
  function marked(f,a,p){
    const s=f.size,center=f.aim,strength=f.still?.75:windowed(p,.13,.34,.78,.95);
    const settle=f.still?.9:between(p,.16,.58);
    const r=s*mix(.29,.195,settle),c=f.c;
    for(let i=0;i<4;i++){
      const start=i*Math.PI/2+.06+(f.still?.1:(1-settle)*.9);
      arc(c,center.x,center.y,r,r*.76,start,start+.63,-.09*f.dir,cyan,Math.max(1,s*.007),strength);
    }
    digit(c,center.x-r*.88,center.y-r*.68,s*.061,false,0,strength);
    digit(c,center.x+r*.86,center.y+r*.62,s*.061,true,0,strength);
    if(!f.still){
      const sweep=between(p,.26,.69),y=center.y+r*(sweep*1.24-.62);
      line(c,[point(center.x-r*.74,y),point(center.x+r*.74,y)],ice,Math.max(1,s*.004),strength*.64*(1-sweep));
    }
  }
  function mapDraw(key){
    return (f,a)=>{
      const p=f.still?styles[key].timing:f.p,c=f.c,s=f.size,d=a.face||1;
      c.save();
      if(key==="mark"){
        // The board shows the mark itself. The engine supplies every HP result.
        marked({...f,dir:d},a,p);c.restore();return;
      }
      const home=point(a.homeX,a.homeY-s*.34),here=point(a.x-d*s*.075,a.y-s*.31);
      const tip=f.g.hand(a),at=f.aim;
      const active=f.still?.86:windowed(p,.12,.30,.78,.98);
      if(key!=="relayKid"){
        const targetGap=Math.hypot(here.x-home.x,here.y-home.y);
        const end=targetGap>s*.16?here:segment(home,at,f.still?.72:between(p,.18,.68)*.77);
        const d0=point(home.x+d*s*.05,home.y),d1=point(mix(home.x,end.x,.55),Math.min(home.y,end.y)-s*(key==="comet"||key==="vault"||key==="relayAli"?.25:.07));
        const samples=Array.from({length:11},(_,i)=>cubic(d0,d1,d1,end,i/10));
        line(c,samples,"#087fb6",Math.max(2.5,s*.076),active*.78);
        line(c,samples.slice(2),cyan,Math.max(1.1,s*.030),active);
        const travel=Math.hypot(end.x-home.x,end.y-home.y);
        if(travel>s*.09){
          const count=travel>s*.95?4:2;
          for(let i=0;i<count;i++){
            const pt=samples[Math.min(9,Math.round((i+1)*9/(count+1)))];
            digit(c,pt.x,pt.y+(i%2?1:-1)*s*.08,Math.max(5.6,s*.125),i%2===1,d*.045,active);
          }
        }
      }
      if(["sweep","relayKid","vault","relayAli"].includes(key)){
        const reach=f.still?.86:between(p,.30,.63),to=segment(tip,at,reach);
        line(c,[tip,to],"#9a3b37",Math.max(1.6,s*.053),active);
        line(c,[point(tip.x,tip.y-1),point(to.x,to.y-1)],"#ffab70",Math.max(.8,s*.020),active);
      }else{
        const glow=f.still?.65:windowed(p,.37,.55,.67,.80);
        for(let i=-1;i<=1;i++){
          const y=tip.y+i*s*.048;
          line(c,[point(tip.x-d*s*.22,y+s*.035),point(tip.x,y)],i?cyan:"#ff9d78",Math.max(.8,s*.021),glow);
        }
      }
      c.restore();
    };
  }
  function makeStyle(key){
    const def=styles[key];
    return {color:def.color,map:def.map,mapDraw:mapDraw(key),pose:def.pose,anchor:def.anchor,close:key!=="mark",
      motion:motion(key),draw(f,a){
        const p=f.still?def.timing:f.p;
        f.c.save();
        if(key==="mark")marked(f,a,p);
        else{
          trail(f,a,key,p);
          if(key==="sweep"||key==="relayKid")swept(f,a,key,p);
          else if(key==="vault"||key==="relayAli")vaulted(f,a,key,p);
          else kicked(f,a,key,p);
        }
        f.c.restore();
      }};
  }
  const names={sweep:"Meridian Sweep",vault:"Crossing Vault",kick:"Red Comet Kick",comet:"Binary Comet",mark:"Blue Trace"};
  const styleId=key=>"pole-adept-"+key;
  library.register({id:"power-pole-adept",
    styles:Object.fromEntries(Object.keys(styles).map(key=>[styleId(key),makeStyle(key)])),
    bindings:Object.entries(names).map(([key,name])=>({fighters:["ali"],techniques:[name],style:styleId(key)})),
    teams:[{name:"Twin-Pole Relay",parts:[
      {fighter:"kidgoku",style:styleId("relayKid"),map:"pole",pose:"attack",anchor:styles.relayKid.anchor},
      {fighter:"ali",style:styleId("relayAli"),map:"pole",pose:"vault",anchor:styles.relayAli.anchor}
    ]}]
  });
})();
