/* Local two-player turn ownership. DBEngine remains responsible for all commands,
   attack previews, costs, support techniques, team finishers and knockouts. */
(() => {
  "use strict";
  const E = window.DBEngine;
  const STARTING_SPIRIT = 30;
  const ROUND_LIMIT = 14;
  const members = (s,side) => s.units.filter(u => u.side===side);
  const freshStats = () => ({damage:0,taken:0,actions:0});

  function checkDraft(ids, label, roster) {
    if (!Array.isArray(ids) || ids.length<2 || ids.length>3 || new Set(ids).size!==ids.length ||
        ids.some(id=>!roster.has(id))) throw new Error(label+" needs two or three different registered fighters.");
    return ids.slice();
  }
  function faces(s,side) {
    for (const u of s.units) {
      u.team=u.side===side?"hero":"enemy";
      u.leader=false;
    }
    const rivals=members(s,1-side);
    (rivals.find(u=>u.hp>0)||rivals[0]).leader=true;
  }
  function create({heroes,enemies,arena=0,names=[],first=0}={}) {
    const roster=new Set(E.fighters().map(f=>f.id));
    const draft=[checkDraft(heroes,"Player 1",roster),checkDraft(enemies,"Player 2",roster)];
    if (!Number.isInteger(arena)||!E.chapters[arena]) throw new Error("Choose an available arena.");
    if (first!==0 && first!==1) throw new Error("Choose which player starts.");
    // Both sides take the same player-unit creation path. Enemy NPC profiles
    // include boss HP and different starting energy, which do not apply here.
    const normal=E.createExhibition({heroes:draft[0],enemies:draft[1],arena});
    const reverse=E.createExhibition({heroes:draft[1],enemies:draft[0],arena});
    const squads=[normal,reverse].map(match=>match.units.filter(u=>u.team==="hero"));
    normal.versus=true;
    normal.mission={...normal.mission,title:"Local Versus",objective:"Defeat the opposing squad."};
    normal.maxRounds=ROUND_LIMIT;
    normal.hotseat={
      version:1,side:first,first,turn:1,winner:null,arena,drafts:draft,
      teams:draft.map((_,side)=>({
        name:String(names?.[side]||"").trim().slice(0,32)||"Player "+(side+1),
        spirit:STARTING_SPIRIT,stats:freshStats()
      }))
    };
    normal.units=squads.flatMap((group,side)=>group.map((u,i)=>{
      u.side=side;
      u.id="p"+(side+1)+"-"+(i+1);
      // Horizontal reflection across the middle row preserves odd-row hex
      // geometry, so opposing starting squares have exactly mirrored distances.
      const col=[4,2,6][i]+arena%2;
      u.cell=col+","+(side===0?1:5);
      u.ap=side===first?u.maxAp:0;
      return u;
    }));
    for (const c of normal.cells) {
      c.special="";
      if(c.r>3) c.terrain=normal.cells.find(x=>x.q===c.q&&x.r===6-c.r).terrain;
    }
    faces(normal,first);
    normal.active=members(normal,first)[0].id;
    normal.rage=STARTING_SPIRIT;
    normal.stats=freshStats();
    normal.threats=[];normal.forecast=null;
    normal.phase="handoff";
    normal.log=["Local Versus · "+normal.hotseat.teams[first].name+" goes first."];
    return normal;
  }
  function claim(s,side) {
    if(!s?.versus || s.phase!=="handoff" || s.hotseat.side!==side)return false;
    s.phase="player";
    return true;
  }
  function totals(s,side) {
    return members(s,side).reduce((sum,u)=>({hp:sum.hp+u.hp,maxHp:sum.maxHp+u.maxHp}),{hp:0,maxHp:0});
  }
  function endSide(s,events) {
    if(!s.versus || s.phase!=="player" || members(s,s.hotseat.side).some(u=>u.hp>0&&u.ap>0))
      throw new Error("A hot-seat handoff requires the active squad to finish its actions.");
    const h=s.hotseat,old=h.side,next=1-old,oldRound=s.round;
    const prior=h.teams[old],incoming=h.teams[next];
    for(const u of members(s,old)){
      const drain=u.kit.strain??5;
      if(u.form && u.hp>1 && drain>0){
        const amount=Math.min(drain,u.hp-1);
        u.hp-=amount;
        events.push({type:"hit",actor:u.id,from:u.cell,to:u.cell,amount,text:u.form+" strain costs "+amount+" HP."});
      }
    }
    prior.spirit=Math.min(100,s.rage+12);
    prior.stats={...s.stats};
    incoming.stats.taken=prior.stats.damage;
    if(old!==h.first && s.round===s.maxRounds){
      const a=totals(s,0),b=totals(s,1);
      // Cross-multiply rather than comparing the rounded percentages shown in the HUD.
      const delta=a.hp*b.maxHp-b.hp*a.maxHp;
      h.winner=delta===0?null:delta>0?0:1;
      s.phase=delta===0?"draw":"won";
      s.result=delta===0?"Time! Both teams finish on equal health.":"Time! "+h.teams[h.winner].name+" wins on remaining team health.";
      events.push({type:delta===0?"round":"win",actor:s.active,from:"",to:"",amount:0,text:s.result});
      return;
    }
    if(old!==h.first) s.round++;
    h.side=next;h.turn++;
    faces(s,next);
    const ready=members(s,next).filter(u=>u.hp>0);
    for(const u of ready){
      u.guard=false;
      const stunned=u.blindRound===oldRound;
      u.ap=Math.max(1,u.maxAp-(stunned?1:0));
      if(s.sortie){u.moved=false;u.moveLocked=stunned;}
    }
    s.active=ready[0].id;
    s.rage=incoming.spirit;
    s.stats={...incoming.stats};
    s.form=ready.find(u=>u.form)?.form||"Base";
    s.broken=false;s.held=false;s.exposed=false;
    s.phase="handoff";
    events.push({type:"round",actor:s.active,from:ready[0].cell,to:ready[0].cell,amount:0,
      text:"Pass to "+incoming.name+" · Round "+s.round+"."});
  }
  function view(s) {
    if(!s?.versus)return null;
    const h=s.hotseat,finished=["won","lost","draw"].includes(s.phase);
    const winner=finished && s.phase!=="draw" ? h.winner??h.side : null;
    return {side:h.side,label:h.teams[h.side].name,waiting:s.phase==="handoff",round:s.round,turn:h.turn,
      maxRounds:s.maxRounds,finished,winner,winningLabel:winner==null?null:h.teams[winner].name,
      result:s.result||"",teams:h.teams.map((t,side)=>{
        const stats=side===h.side?s.stats:t.stats;
        const otherDamage=side===h.side?h.teams[1-side].stats.damage:s.stats.damage;
        const group=members(s,side);
        return {side,name:t.name,spirit:side===h.side?s.rage:t.spirit,...totals(s,side),
          stats:{...stats,taken:otherDamage},living:group.filter(u=>u.hp>0).length,
          fighters:group.map(u=>({id:u.id,fighterId:u.fighterId,name:u.name,sprite:u.sprite,hp:u.hp,maxHp:u.maxHp,energy:u.ki,maxEnergy:u.maxKi,ap:u.ap,form:u.form||null}))};
      })};
  }
  function rematch(s) {
    if(!s?.versus || !["won","lost","draw"].includes(s.phase))return null;
    const h=s.hotseat;
    return create({heroes:h.drafts[0],enemies:h.drafts[1],arena:h.arena,names:h.teams.map(t=>t.name),first:1-h.first});
  }
  function save(profile,s) {
    if(!s?.versus || s.hotseat?.version!==1)return false;
    profile.versusBattle=s;
    return true;
  }
  // These private screen elements replace the board during device handoff.
  // The host supplies navigation/persistence callbacks and may use view() to
  // render equivalent screens inside its own layout instead.
  function panel(app,eyebrow,title,copy) {
    const make=(tag,className,text)=>{
      const el=document.createElement(tag);
      el.className=className;
      el.textContent=text;
      return el;
    };
    const section=make("section","panel guidebox","");
    section.setAttribute("aria-live","polite");
    section.append(make("div","eyebrow",eyebrow),make("h1","page-title",title),make("p","",copy));
    const actions=make("div","row","");
    section.append(actions);
    app.replaceChildren(section);
    return (label,primary,action)=>{
      const btn=make("button",primary?"btn primary":"btn secondary",label);
      btn.type="button";
      btn.addEventListener("click",action,{once:true});
      actions.append(btn);
    };
  }
  function renderHandoff(s,{app,onReady,back}) {
    const v=view(s);
    if(!v?.waiting)return false;
    const add=panel(app,"Local Versus · Round "+v.round,"Pass to "+v.label,
      "Hand over the device. Open the board when everyone is ready.");
    add("Begin turn",true,()=>{if(claim(s,v.side))onReady(s);});
    if(back)add("Back to draft",false,back);
    return true;
  }
  function renderResult(s,{app,onRematch,back}) {
    const v=view(s);
    if(!v?.finished)return false;
    const title=v.winner===null?"Draw":v.winningLabel+" wins!";
    const score=v.teams.map(t=>t.name+" · "+t.hp+"/"+t.maxHp+" team HP").join("  /  ");
    const add=panel(app,"Local Versus · Final",title,score);
    add("Rematch · switch initiative",true,()=>onRematch(rematch(s)));
    if(back)add("Change teams",false,back);
    return true;
  }
  window.SagaVersus={create,claim,endSide,view,rematch,save,renderHandoff,renderResult};
})();
