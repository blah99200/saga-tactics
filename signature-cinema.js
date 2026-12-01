/* Presentation-only library. An exact fighter incarnation + technique binding
   selects a drawing. Series packs can register separate names for the same
   artist. No fighter kit or combat state is changed. */
window.SagaSignatureCinema=(()=>{
  const bindings=new Map(),styles=new Map(),packs=new Set();
  const key=(fighter,name)=>fighter+"\u0000"+String(name).trim().toLowerCase();
  function register(pack){
    if(!pack?.id||packs.has(pack.id)||!Array.isArray(pack.bindings))return false;
    const additions=Object.entries(pack.styles||{}),known=new Set([...styles.keys(),...additions.map(([id])=>id)]);
    if(additions.some(([id,style])=>styles.has(id)||!style||typeof style.draw!=="function"))return false;
    const pending=new Map();
    for(const row of pack.bindings){
      if(!known.has(row.style)||!row.fighters?.length||!row.techniques?.length)return false;
      for(const id of row.fighters)for(const name of row.techniques){
        const ref=key(id,name);
        if(bindings.has(ref)||pending.has(ref))return false;
        pending.set(ref,row.style);
      }
    }
    packs.add(pack.id);
    for(const [id,style] of additions)styles.set(id,Object.freeze({...style}));
    for(const [ref,style] of pending)bindings.set(ref,style);
    return true;
  }
  const resolve=(fighter,technique)=>bindings.get(key(fighter,technique))||null;
  const style=id=>styles.get(id);
  const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
  const span=(p,a,b)=>clamp((p-a)/(b-a));
  const ease=n=>n*n*(3-2*n),lerp=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
  const P=(x,y)=>({x,y});
  function smoke(f,x,y,r,k,ink="#e8e1cc"){
    if(k<=0||k>=1)return;
    const {c,g}=f;c.save();c.globalAlpha=(1-k)*.83;
    for(let i=0;i<8;i++){
      const a=i*TAU/8,scale=(.22+.16*((i*5)%7)/7)*r*(1+.8*k);
      g.ellipse(c,x+Math.cos(a)*r*k,y+Math.sin(a)*r*k*.55-k*r*.15,scale,scale*.72,ink);
    }
    c.restore();
  }
  function blade(f,x,y,r,turn,shadow){
    const {c,g}=f;c.save();c.translate(x,y);c.rotate(turn);
    for(let i=0;i<4;i++){
      g.polygon(c,[P(-r*.13,-r*.12),P(r*.19,-r*.77),P(r*.68,-r),P(r*.38,-r*.24),P(r*.18,r*.12)],shadow?"#637488":"#e1ecf4");
      g.stroke(c,[P(r*.19,-r*.74),P(r*.63,-r*.94),P(r*.34,-r*.27)],shadow?"#a5b8c8":"#f8fdff",Math.max(1,r*.065));
      c.rotate(Math.PI/2);
    }
    g.ellipse(c,0,0,r*.19,r*.19,"#394252");g.ellipse(c,0,0,r*.09,r*.09,"#a4acb2");c.restore();
  }
  function windmill(f,a){
    const {g,p,still,size,aim}=f;
    const src=g.hand(a),dir=a.face,hidden=f.actors.find(b=>b.style==="hidden-man");
    for(let i=0;i<2;i++){
      const k=still?(.69-i*.24):span(p,.19+i*.12,.69+i*.12);
      if(!k||k>=1)continue;
      const x=lerp(src.x,aim.x+dir*size*(.42+i*.11),k);
      const y=lerp(src.y,aim.y+size*(i?.12:-.075),k)-Math.sin(k*Math.PI)*size*(i?.095:.23);
      blade(f,x,y,size*(i?.086:.102),k*9+i*.4,!!i);
    }
    if(hidden && !still && p>=.72){
      const release=span(p,.72,.98);
      const x=aim.x+dir*size*.41,y=aim.y+size*.25-release*size*.12;
      smoke(f,x,y-size*.21,size*.25,span(release,0,.65));
      g.sprite(f.c,{...hidden,height:size*.72,face:-dir,angle:-dir*.12,image:hidden.model.images.attack||hidden.image},x,y,Math.sin(release*Math.PI));
    }
  }
  function conceal(f,a){
    const {g,p,size,still,actors}=f;
    if(a!==actors[0])return;
    const point=g.hand(a),k=still?.6:span(p,.17,.8);
    smoke(f,a.x,a.y-size*.43,size*.38,k);
    if(k>.35)blade(f,point.x+a.face*size*.03,point.y,size*.15,still?.7:k*5,false);
  }
  function crystal(f,x,y,r,skew,actor,alpha){
    const {c,g}=f;
    c.save();c.translate(x,y);c.transform(1,0,skew,1,0,0);
    const shape=[P(-r*.29,0),P(-r*.34,-r*.78),P(-r*.08,-r*1.02),P(r*.34,-r*.91),P(r*.28,-r*.09),P(r*.11,r*.035)];
    const grad=c.createLinearGradient(-r*.32,-r,r*.28,-r*.05);
    grad.addColorStop(0,"#ecfdffbb");grad.addColorStop(.22,"#9bdded9a");grad.addColorStop(.54,"#458ba6ad");grad.addColorStop(.79,"#83cee39c");grad.addColorStop(1,"#eaffffcc");
    g.polygon(c,shape,grad);
    c.save();c.clip();const image=actor?.model?.images?.attack||actor?.image;
    if(image){const hh=r*.74,ww=hh*image.naturalWidth/image.naturalHeight;c.globalAlpha=alpha;c.drawImage(image,-ww/2,-r*.78,ww,hh);}
    g.polygon(c,[P(-r*.6,-r*.12),P(r*.4,-r*1.06),P(r*.4,-r*.93),P(-r*.6,.02)],"#e1fbff88");c.restore();
    g.stroke(c,[...shape,shape[0]],"#c9f8ff",Math.max(1,r*.016));g.stroke(c,[shape[1],P(-r*.24,-r*.65),shape[0]],"#e7feffb0",r*.012);
    c.restore();
  }
  function mirrorSet(f,a){
    const {p,size,aim,still}=f;
    const intensity=still?1:ease(span(p,.035,.26))*(1-.55*span(p,.82,1));
    for(const [n,k,skew] of [[0,.82,-.13],[.30,.72,-.08],[.59,.85,.10]]){
      const x=lerp(a.homeX,aim.x,n)+a.face*size*.08;
      crystal(f,x,a.homeY-size*(.14+.075*Math.sin(n*4)),size*k*Math.max(.01,intensity),skew,a,.26);
    }
  }
  function needles(f,a){
    const {c,g,size,aim,p,still}=f;
    const src=g.hand(a),n=a.style==="ice-mirrors"?13:8;
    for(let i=0;i<n;i++){
      const lane=((i*7)%n)/(n-1)-.5;
      const start=P(src.x+a.face*size*(a.style==="ice-mirrors"?.35*(i%3):0),src.y+size*lane*.58);
      const end=P(aim.x+a.face*size*(.02+(i%3)*.035),aim.y+lane*size*.28);
      const t=still?.56+(i%3)*.10:span(p,.18+(i%5)*.055,.58+(i%5)*.055);
      if(t<=0||t>=1)continue;
      const tip=P(lerp(start.x,end.x,t),lerp(start.y,end.y,t));
      const d=Math.hypot(end.x-start.x,end.y-start.y)||1,dx=(end.x-start.x)/d,dy=(end.y-start.y)/d;
      const tail=P(tip.x-dx*size*.14,tip.y-dy*size*.14);
      g.stroke(c,[P(tail.x-dx*size*.12,tail.y-dy*size*.12),tail],"#bceafc65",size*.006);
      g.polygon(c,[tip,P(tail.x-dy*size*.006,tail.y+dx*size*.006),P(tail.x+dy*size*.006,tail.y-dx*size*.006)],"#effbff");
    }
  }
  function waterDragon(f,a){
    const {c,g,p,size,aim,still}=f,start=g.hand(a),dir=a.face;
    const head=still?.63:ease(span(p,.16,.68)),tail=still?.025:ease(span(p,.62,.97));
    if(head<=tail)return;
    function spine(q){
      const bend=Math.sin(q*Math.PI);
      return P(lerp(start.x,aim.x,q),lerp(start.y,aim.y,q)-size*bend*(.34+.18*Math.sin(q*TAU*1.24)));
    }
    const left=[],right=[],vein=[];
    for(let i=0;i<=28;i++){
      const q=lerp(tail,head,i/28),pt=spine(q),pt2=spine(Math.min(1,q+.002));
      const angle=Math.atan2(pt2.y-pt.y,pt2.x-pt.x),rx=-Math.sin(angle),ry=Math.cos(angle);
      const radius=size*(.018+.058*Math.pow(i/28,.55))*(.80+.2*Math.sin(q*17));
      left.push(P(pt.x+rx*radius,pt.y+ry*radius));right.unshift(P(pt.x-rx*radius,pt.y-ry*radius));
      vein.push(P(pt.x-rx*radius*.50,pt.y-ry*radius*.50));
    }
    const water=c.createLinearGradient(start.x,start.y-size*.35,aim.x,aim.y+size*.05);
    water.addColorStop(0,"#4e9cba83");water.addColorStop(.46,"#32799bd9");water.addColorStop(.79,"#59b9d0eb");water.addColorStop(1,"#a2e1eacf");
    g.polygon(c,[...left,...right],water);g.stroke(c,left,"#b4f5ff",size*.010);g.stroke(c,vein,"#87d9eb",size*.014);
    // Translucent dorsal fins and crest break up the silhouette as the stream turns.
    for(let i=7;i<=25;i+=3){
      const edge=right[28-i],earlier=right[30-i],next=right[27-i];
      g.polygon(c,[earlier,P(edge.x-dir*size*.035,edge.y-size*(.06+.003*i)),next],"#b3e9f2ca");
      const mid=vein[i],edge2=left[i];
      g.stroke(c,[P(mid.x-dir*size*.016,mid.y),P(edge2.x-dir*size*.015,edge2.y)],"#b7e8ef8c",size*.007);
    }
    const h=spine(head),prior=spine(Math.max(0,head-.015)),angle=Math.atan2(h.y-prior.y,h.x-prior.x);
    c.save();c.translate(h.x,h.y);c.rotate(angle);c.scale(size*1.20,size*dir*1.20);
    g.polygon(c,[P(-.126,-.04),P(-.17,-.13),P(-.086,-.093),P(-.10,-.16),P(-.018,-.099),P(.044,-.085),P(.105,-.055),P(.19,-.051),P(.207,-.020),P(.16,-.003),P(.047,-.003),P(.139,.045),P(.093,.072),P(-.04,.071),P(-.129,.014)],"#72c2d5");
    g.polygon(c,[P(-.085,-.05),P(.012,-.088),P(.07,-.061),P(.027,-.035),P(-.05,-.006)],"#b4edf1");
    g.polygon(c,[P(.04,-.003),P(.175,-.006),P(.127,.032),P(.063,.018)],"#2f7190");
    g.polygon(c,[P(.114,-.008),P(.142,-.007),P(.118,.029)],"#f5ffff");
    g.stroke(c,[P(-.01,-.083),P(-.075,-.148),P(-.062,-.187)],"#ceeff3",.014);
    g.stroke(c,[P(-.069,-.141),P(-.116,-.161)],"#ceeff3",.010);
    g.stroke(c,[P(.03,-.067),P(.160,-.047),P(.19,-.040)],"#d6faff",.009);
    g.polygon(c,[P(.005,-.056),P(.067,-.047),P(.038,-.024)],"#234e70");
    g.ellipse(c,.039,-.043,.014,.008,"#b9f7fc");
    g.stroke(c,[P(.16,-.048),P(.184,-.083),P(.219,-.095),P(.244,-.079)],"#d0faff",.006);
    g.stroke(c,[P(.152,-.027),P(.17,.041),P(.211,.061),P(.23,.051)],"#b7f4ff",.006);
    c.restore();
    if(!still&&p>.68)for(let i=0;i<9;i++){
      const k=span(p,.68,.91),angle=(i*.68+.3)*Math.PI;
      g.ellipse(c,h.x+Math.cos(angle)*size*k*.24,h.y+Math.sin(angle)*size*k*.22+size*k*k*.13,size*.011*(1-k),size*.024*(1-k),"#a6eafa");
    }
  }
  function oniGiri(f,a){
    const {c,g,p,size,aim,still}=f,k=still?.69:p;
    if(k<.28||k>.91)return;
    const dir=a.face,x=aim.x-dir*size*.04,y=aim.y,hl=ease(span(k,.32,.64)),tl=ease(span(k,.69,.91));
    for(const [ax,ay,bx,by,bend] of [[-.44,-.35,.20,.29,.07],[-.38,.23,.23,-.30,-.065],[-.49,-.045,.31,.005,.035]]){
      const start=P(x+dir*size*ax,y+size*ay),end=P(x+dir*size*bx,y+size*by);
      g.ribbon(c,start,end,tl,hl,size*bend,"#503e62",size*.057);
      g.ribbon(c,start,end,tl,hl,size*bend,"#dcf2db",size*.030);
      g.ribbon(c,start,end,tl,hl,size*bend,"#fcfbf2",size*.009);
    }
  }
  function triBeam(f,a){
    const {c,g,p,size,aim,still}=f,start=g.hand(a),dir=a.face,k=still?.65:p;
    const rr=size*(.035+.12*ease(span(k,.04,.36)))*(1-.5*span(k,.75,.95));
    const pts=[P(start.x,start.y-rr),P(start.x+rr*.91,start.y+rr*.55),P(start.x-rr*.91,start.y+rr*.55)];
    const fire=ease(span(k,.34,.61))*(1-ease(span(k,.71,.93)));
    if(fire>.001){
      const x=lerp(start.x,aim.x,fire),y=lerp(start.y,aim.y,fire),r=size*.20*fire;
      const gp=[P(x-r,y+r*.72),P(x+r*.54,y+r*.72),P(x+r*1.04,y+r*.15),P(x-r*.49,y+r*.15)];
      g.polygon(c,[pts[0],gp[2],gp[1],pts[1]],"#ffe99698");g.polygon(c,[pts[2],gp[0],gp[1],pts[1]],"#fffcb098");
      g.stroke(c,[pts[0],gp[2]],"#fff4ac",size*.012);
    }
    g.stroke(c,[...pts,pts[0]],"#ffdb62",size*.027);g.stroke(c,[...pts,pts[0]],"#fffbd0",size*.011);
    if(f.connected&&k>.60){
      const x=aim.x,y=f.target?.homeY||aim.y+size*.45;
      const r=size*(.21+.24*ease(span(k,.60,.86)));
      const corners=[P(x-r,y),P(x+r*.53,y),P(x+r,y+r*.44),P(x-r*.55,y+r*.44)];
      g.polygon(c,corners,"#332c39cc");g.stroke(c,[...corners,corners[0]],"#e89c55",size*.014);
      g.polygon(c,[corners[0],corners[1],P(corners[1].x-r*.12,y+r*.13),P(corners[0].x+r*.13,y+r*.13)],"#795247");
      g.stroke(c,[P(x-r*.59,y+r*.29),P(x+r*.39,y+r*.29),P(x+r*.66,y+r*.17)],"#a16645",size*.010);
      for(let i=0;i<4;i++)g.stroke(c,[corners[i],P(corners[i].x+dir*size*(i%2?.085:-.08),corners[i].y+size*(i%2?.014:-.025))],"#2c2635",size*.009);
    }
  }
  function redFlare(f,a){
    const {c,g,p,size,still,t}=f;
    const power=still?.87:.42+.53*Math.sin(Math.PI*span(p,.05,.95));
    c.save();g.ellipse(c,a.x,a.y-size*.012,size*.35,size*.051,"#d64b393b");
    for(const side of [-1,1])for(let i=0;i<7;i++){
      const q=i/6,x=a.x+side*size*(.064+.25*q),base=a.y-size*(.017+.036*q);
      const wave=Math.sin(t*4+i*1.7+side),h=size*power*(.20+.94*q+.065*wave);
      const grad=c.createLinearGradient(x,base,x,base-h);
      grad.addColorStop(0,"#ef724c76");grad.addColorStop(.40,"#e33f36a0");grad.addColorStop(1,"#ff785f17");
      c.beginPath();c.moveTo(x-side*size*.085,base);
      c.bezierCurveTo(x+side*size*.09,base-h*.25,x-side*size*.07,base-h*.59,x+side*size*(.048+.033*wave),base-h);
      c.bezierCurveTo(x+side*size*.16,base-h*.47,x+side*size*.084,base-h*.24,x+side*size*.055,base-size*.031);
      c.closePath();c.fillStyle=grad;c.fill();
    }
    c.restore();
  }
  function prison(f){
    const {c,g,p,size,target,still,scene}=f;if(!target||!scene.captiveImage)return;
    const dir=f.actors[0].face,cx=target.homeX+dir*size*.34,cy=target.homeY-size*.34;
    const free=f.beat.following.some(e=>e.type==="objective"&&/prison collapses/i.test(e.text||""));
    const crack=free?span(p,.67,.93):0,r=size*.35;
    const image=scene.captiveImage,hh=r*1.56,ww=hh*image.naturalWidth/image.naturalHeight;
    c.save();c.globalAlpha=.88;c.drawImage(image,cx-ww/2,cy-hh*.53,ww,hh);c.restore();
    const membrane=1-crack;
    if(membrane>0){
      c.save();c.globalAlpha=membrane;g.ellipse(c,cx,cy,r,r*.94,"#70cbe348");
      for(let i=0;i<3;i++){c.beginPath();c.ellipse(cx,cy,r*(1-i*.035),r*(.94-i*.14),i*.45,0,TAU);c.strokeStyle=i?"#b6f7ff9a":"#b2f1ff";c.lineWidth=i?1.3:2.8;c.stroke();}
      c.restore();
    }
    if(crack>0 && crack<1){
      for(let i=0;i<12;i++){const theta=i*TAU/12;g.ellipse(c,cx+Math.cos(theta)*r*(1+.65*crack),cy+Math.sin(theta)*r*(1+.36*crack)+r*crack*crack,.025*r,.075*r,"#b6effe");}
    }
  }
  function shattered(f){
    const d=f.defenders.find(d=>d.ko&&d.unit.fighterId==="iceimage");
    if(!d||f.p<.60)return;
    const k=f.still?.56:span(f.p,.59,.97);
    for(let i=0;i<18;i++){
      const ang=i*2.4,r=f.size*(.05+(.13+(i%5)*.048)*k);
      const x=d.homeX+r*Math.cos(ang),y=d.homeY-f.size*.39+r*Math.sin(ang)+f.size*k*k*.17;
      f.g.polygon(f.c,[P(x,y),P(x+f.size*(.015+.006*(i%4)),y-f.size*.037),P(x-f.size*.009,y-f.size*.045)],i%2?"#dffbff":"#88cddddd");
    }
  }
  function behind(f){
    if(f.scene.event.wavesEffect==="shuriken"&&f.scene.event.type==="team"&&f.scene.before.wavesDirector?.kind==="prison")prison(f);
    const mirrorActor=f.actors.find(a=>a.style==="ice-mirrors")||f.actors.find(a=>a.style==="senbon"&&f.scene.before.units.some(u=>u.team===a.unit.team&&u.hp>0&&u.fighterId==="iceimage"));
    if(mirrorActor)mirrorSet(f,mirrorActor);
    for(const a of [...f.actors,...f.defenders]){
      if(a.unit.fighterId==="geninnaruto"&&f.scene.before.wavesDirector?.flareThrough>=f.scene.before.round)redFlare(f,a);
    }
  }
  function pose(f,a){
    if(a.style==="hidden-man"&&f.actors.length>1)a.alpha=0;
    if(a.style==="conceal")a.alpha=1-ease(span(f.p,.23,.59));
    if(a.style==="oni-giri"&&f.still){
      a.x=lerp(a.homeX,f.aim.x-a.face*f.size*.46,.91);
      a.angle=a.face*.07;
    }
  }
  const entry=(fighters,techniques,style)=>({fighters,techniques,style});
  register({id:"saga-signatures",styles:{
    windmill:{color:"#c9dbe9",draw:windmill},"hidden-man":{color:"#a6b8c9",draw:()=>{}},
    conceal:{color:"#c2cbd6",draw:conceal},"red-flare":{color:"#ff5d46",draw:redFlare},
    senbon:{color:"#aae0eb",draw:needles},"ice-mirrors":{color:"#9ce6f5",draw:needles},
    "water-dragon":{color:"#82dce9",draw:waterDragon},"tri-beam":{color:"#ffdc73",draw:triBeam},
    "oni-giri":{color:"#e1eee0",close:true,draw:oniGiri}
  },bindings:[
    entry(["geninsasuke"],["Shadow Windmill Shuriken","Double Shuriken Throw","Shadow Shuriken","Shuriken Volley"],"windmill"),
    entry(["geninnaruto"],["Double Shuriken Throw","Shadow Windmill Shuriken"],"hidden-man"),
    entry(["geninnaruto"],["Become the Second Shuriken"],"conceal"),
    entry(["geninnaruto"],["Red Chakra Flare"],"red-flare"),
    entry(["haku","iceimage"],["Senbon Counter","Needle Volley","A Thousand Needles","Frozen Needle","Mirror Volley","Reflected Senbon","Needle Lattice"],"senbon"),
    entry(["haku"],["Crystal Ice Mirrors"],"ice-mirrors"),
    entry(["kakashi","zabuza"],["Water Dragon Jutsu"],"water-dragon"),
    entry(["tien"],["Tri-Beam","Neo Tri-Beam"],"tri-beam"),
    entry(["zoro"],["Oni Giri"],"oni-giri")
  ]});
  return {register,resolve,style,behind,pose,shattered};
})();
