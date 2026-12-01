/* Optional Turtle School training. Each drill runs a separate, resumable
   exhibition battle using the campaign's tactical engine and arena. */
(() => {
  "use strict";
  const lessons = [
    {id:"footwork", title:"Read the attack", short:"Footwork", face:"goku", scene:19,
      summary:"Read the red forecast. Step out of the attack before it lands.",
      heroes:["goku","krillin"], enemies:["roshi","yamcha"], commands:["move","guard"]},
    {id:"support", title:"Watch your partner", short:"Field support", face:"bulma", scene:23,
      summary:"Switch to Bulma, treat a wound, and let your partner counterattack.",
      heroes:["goku","bulma"], enemies:["yamcha","roshi"], commands:["move","support","strike","blast","beam","charge","guard"]},
    {id:"formation", title:"Fight as a pair", short:"Team finishers", face:"krillin", scene:22,
      summary:"Close ranks for a tandem attack. Then get on opposite sides for a pincer.",
      heroes:["goku","bulma"], enemies:["roshi","yamcha"], commands:["move","charge","guard"]},
    {id:"mastery", title:"Roshi’s final test", short:"Graduation", face:"roshi", scene:19,
      summary:"Take a full squad into an open sparring match. Every command is yours.",
      heroes:["goku","bulma","krillin"], enemies:["roshi","yamcha"], commands:null}
  ];
  const byId=new Map(lessons.map(l=>[l.id,l]));
  const escape=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const nameOfCell=id=>{const [q,r]=id.split(",").map(Number);return String.fromCharCode(65+q)+(r+1);};
  const clone=s=>JSON.parse(JSON.stringify(s));
  const fighter=(s,id)=>s.units.find(u=>u.id===id);
  const liveAt=(s,cell)=>s.units.find(u=>u.hp>0&&u.cell===cell);
  const mainEnemy=s=>s.units.find(u=>u.leader);
  let closeActive=null;

  function begin(E,lesson,stage=0) {
    const pair=lesson.id==="formation"&&stage===1?["goku","krillin"]:lesson.heroes;
    const s=E.createExhibition({heroes:pair,enemies:lesson.enemies,arena:lesson.scene});
    s.mission.field="fields/arc1.webp";
    if(lesson.id==="support")fighter(s,"goku").hp-=38;
    if(lesson.id==="formation")s.rage=70;
    const threatened=E.intent(s).targets;
    const trainee=s.units.find(u=>u.team==="hero"&&threatened.includes(u.cell))||s.units[0];
    if(lesson.id==="footwork")E.select(s,trainee.id);
    return {state:s,stage,trainee:trainee.id,checks:{tandem:stage===1},escapedRound:0,recent:[],done:false};
  }
  function faceFor(u){
    if(u.form==="Super Saiyan")return "ssjgoku";
    if(u.form==="Kaio-ken")return "kaioken";
    return u.sprite||u.fighterId||u.id;
  }
  function checkOutcome(lesson,run,before,action,result,E){
    const s=run.state,c=run.checks,events=result.events;
    if(lesson.id==="footwork"){
      const red=E.intent(before).targets,trainee=fighter(s,run.trainee);
      for(const event of events){
        if(event.actor===run.trainee&&event.type==="move"){
          if(red.includes(event.from)&&!red.includes(event.to)){c.escape=true;run.escapedRound=before.round;}
          else if(red.includes(event.to))run.escapedRound=0;
        }
      }
      const enemyPhase=events.some(e=>e.type==="round"&&e.actor===mainEnemy(s).id);
      if(enemyPhase&&run.escapedRound===before.round&&trainee.hp>0&&!red.includes(trainee.cell)&&
         !events.some(e=>e.type==="hit"&&e.actor===trainee.id&&e.amount>0))c.dodge=true;
      run.done=!!c.dodge;
    } else if(lesson.id==="support"){
      if(events.some(e=>e.type==="heal"&&e.actor==="bulma"&&e.to===fighter(before,"goku").cell&&e.amount>0))c.heal=true;
      if(c.heal&&before.active==="goku"&&["strike","blast","beam","ultimate"].includes(action)&&
         events.some(e=>e.type==="hit"&&e.amount>0&&fighter(before,e.actor)?.team==="enemy"))c.counter=true;
      run.done=!!c.counter;
    } else if(lesson.id==="formation"){
      const team=events.find(e=>e.type==="team"&&e.amount>0);
      if(team)c[team.formation]=true;
      run.done=!!(c.tandem&&c.pincer);
    } else run.done=s.phase==="won";
  }
  function checklist(lesson,run){
    const who=fighter(run.state,run.trainee)?.name||"your fighter";
    return ({
      footwork:[["escape","Move "+who+" from a red hex to a safe hex."],["dodge","Get through the enemy turn without a hit on "+who+"."]],
      support:[["heal","Use Bulma’s Medical Capsule to restore Goku’s HP."],["counter","Switch to Goku and damage a sparring partner."]],
      formation:[["tandem","Land Capsule Slingshot with Goku and Bulma."],["pincer","Land Turtle School Rush with Goku and Krillin."]],
      mastery:[["victory","Defeat both Master Roshi and Yamcha."]]
    })[lesson.id];
  }
  function battleHint(E,lesson,run){
    const s=run.state,u=fighter(s,s.active),red=new Set(E.intent(s).targets);
    if(lesson.id==="footwork"){
      const learner=fighter(s,run.trainee);
      if(run.escapedRound===s.round&&!red.has(learner.cell))return learner.name+" is clear. Resolve the round to let the forecast land.";
      if(u.id!==learner.id&&learner.ap>0)return "Select "+learner.name+" in your squad. The forecast shows where the next enemy attacks will land.";
      if(!learner.ap||!red.has(learner.cell))return "Look for a red hex beneath "+learner.name+". If they are already safe, resolve the round to see the next forecast.";
      const move=E.moves(s).find(m=>m.id==="move"),safe=move?.targets.find(id=>!red.has(id));
      return safe?"Choose Move, then "+nameOfCell(safe)+" or another highlighted hex without red stripes. Select the tile on the field or use the target selector.":"Resolve this round and look for a clear escape route.";
    }
    if(lesson.id==="support"){
      if(!run.checks.heal){
        if(!fighter(s,"bulma").ap)return "Bulma has used her actions. Resolve the round to refresh her AP.";
        return u.id==="bulma"?"Select Medical Capsule and target Goku. If he is out of range, move within five hexes first.":"Select Bulma’s squad card. Her Medical Capsule restores up to 26 HP to a wounded ally.";
      }
      const g=fighter(s,"goku");
      if(!g.ap)return "Resolve the round to give Goku a fresh pair of actions.";
      if(u.id!=="goku")return "Select Goku’s squad card. Look for an attack that reaches either opponent.";
      const hit=E.moves(s).find(m=>["blast","beam","strike"].includes(m.id)&&m.enabled);
      return hit?"Choose "+hit.name+" and target "+liveAt(s,hit.targets[0]).name+".":"Move Goku closer to an opponent, then use an attack.";
    }
    if(lesson.id==="formation"){
      const mates=s.units.filter(f=>f.team==="hero"&&f.hp>0),link=E.moves(s).find(m=>m.kind==="team");
      if(link?.enabled)return "The formation is ready. Choose "+link.name+" and target "+liveAt(s,link.targets[0]).name+".";
      if(s.rage<70)return "Focus Ki or guard to build Spirit to 70. Leave one action on each partner before using the finisher.";
      if(mates.length<2)return "Both partners must be standing. Retry this drill to reassemble the pair.";
      if(mates.some(v=>v.ap<1))return "Resolve the round. The finisher needs one available action from each partner.";
      const [a,b]=mates,targetList=s.units.filter(v=>v.team==="enemy"&&v.hp>0);
      const destinations=v=>[v.cell,...(v.ap>=2?s.cells.filter(c=>!liveAt(s,c.id)&&E.distance(v.cell,c.id)<=3).map(c=>c.id):[])];
      const xCells=destinations(a),yCells=destinations(b);let best=null;
      for(const enemy of targetList)for(const x of xCells)for(const y of yCells){
        if(x===y)continue;
        const d=E.distance(x,y),left=E.distance(x,enemy.cell),right=E.distance(y,enemy.cell);
        const legal=run.stage===0?d<=2&&Math.max(left,right)<=4:Math.max(left,right)<=2&&left+right===d;
        if(!legal)continue;
        const score=Number(x!==a.cell)*10+Number(y!==b.cell)*10+left+right;
        if(!best||score<best.score)best={score,enemy,x,y};
      }
      if(best){
        const orders=[[a,best.x],[b,best.y]].filter(([v,id])=>v.cell!==id).map(([v,id])=>v.name+" to "+nameOfCell(id));
        return "Aim for "+best.enemy.name+". Move "+orders.join(", then ")+". Keep one AP on each fighter.";
      }
      return run.stage===0?"Stand within two hexes of your partner and four of the same opponent.":"Move around an opponent. Each partner must be within two hexes, on opposite sides along a shortest hex path.";
    }
    const hurt=s.units.find(v=>v.team==="hero"&&v.hp>0&&v.hp<v.maxHp*.55);
    if(hurt&&fighter(s,"bulma")?.ap)return hurt.name+" is hurt. Check Bulma’s Medical Capsule before resolving the round.";
    const link=E.moves(s).find(m=>m.kind==="team"&&m.enabled);
    if(link)return u.name+" has a formation ready. "+link.name+" can hit "+liveAt(s,link.targets[0]).name+".";
    return "Focus your squad on one opponent. A ki blast marks them for a stronger follow-up from a different ally.";
  }

  function open({app,profile,save=()=>{},art=path=>"art/"+path,home=()=>{}}){
    closeActive?.();const E=window.DBEngine,renderer=window.DBArena;
    const data=(profile.dojo?.version===1&&profile.dojo.completed&&profile.dojo.runs)?profile.dojo:
      (profile.dojo={version:1,completed:{},runs:{}});
    let lesson=null,run=null,arena=null,aim="",target="",status="",hintOpen=false,busy=false,alive=true,epoch=0,waiter=null;
    const reduced=()=>!!profile.fast||window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const $=selector=>app.querySelector(selector),picture=(path,alt,cls="")=>'<img class="'+cls+'" src="'+escape(art(path))+'" alt="'+escape(alt)+'">';
    const button=(action,text,cls="",attrs="")=>'<button type="button" class="'+cls+'" data-dj="'+action+'" '+attrs+'>'+text+'</button>';
    const record=()=>{if(lesson&&run)data.runs[lesson.id]=run;save();};
    function cancel(){
      epoch++;busy=false;
      if(waiter){clearTimeout(waiter.id);waiter.resolve();waiter=null;}
      arena?.destroy();arena=null;
    }
    function destroy(){
      if(!alive)return;alive=false;cancel();app.classList.remove("dojo-host");
      app.removeEventListener("click",click);app.removeEventListener("change",change);app.removeEventListener("keydown",key);
      if(closeActive===destroy)closeActive=null;
    }
    const sleep=ms=>new Promise(resolve=>{waiter={resolve,id:setTimeout(()=>{waiter=null;resolve();},ms)};});
    const completeCount=()=>lessons.filter(l=>data.completed[l.id]).length;
    const checkpoint=r=>!!r&&r.state?.version>=2&&r.state?.cells?.length===70&&r.checks&&Array.isArray(r.recent);
    function hub(){
      cancel();lesson=null;run=null;aim="";target="";
      const next=lessons.find(l=>!data.completed[l.id])||lessons[3],total=completeCount();
      app.innerHTML='<section class="dojo-shell"><div class="dojo-topline">'+button("home","← Campaign","dojo-back")+
      '</div><header class="dojo-banner" style="--dojo-bg:url(&quot;'+escape(art("fields/arc1.webp"))+'&quot;)">'+
      '<div class="dojo-banner-copy"><p class="dojo-kicker">MASTER ROSHI’S TRAINING HALL</p><h1>Turtle School Dojo</h1>'+
      '<p>Read an attack, protect a teammate, then put two fighters into formation. Roshi is waiting in the final bout.</p>'+
      button("enter",total===4?"Spar again →":checkpoint(data.runs[next.id])?"Resume training →":"Begin training →","dojo-primary",'data-id="'+next.id+'"')+'</div>'+
      picture("sprites/roshi.webp","Master Roshi in a fighting stance","dojo-master")+'</header><div class="dojo-sectionhead"><h2>Training program</h2><span>'+total+' / 4 passed</span></div>'+
      '<div class="dojo-lessongrid">'+lessons.map((l,i)=>{const done=data.completed[l.id],r=data.runs[l.id];return button("enter",
      '<span class="dojo-lessonhead">'+picture("faces/"+l.face+".webp","")+'<span class="dojo-small">'+(done?"PASSED":checkpoint(r)?"IN PROGRESS":"LESSON "+String(i+1).padStart(2,"0"))+'</span></span>'+
      '<strong>'+l.title+'</strong><span class="dojo-cardcopy">'+l.summary+'</span><span class="dojo-cardlink">'+(done?"Practice again":checkpoint(r)?"Resume lesson":"Enter lesson")+' →</span>',
      'dojo-lessoncard'+(done?" passed":""),'data-id="'+l.id+'"');}).join("")+'</div></section>';
      window.scrollTo(0,0);
    }
    function enter(id,reset=false,stage=0){
      const l=byId.get(id);if(!l)return;
      cancel();lesson=l;
      run=!reset&&checkpoint(data.runs[id])?data.runs[id]:begin(E,l,stage);
      data.runs[id]=run;aim="";target="";hintOpen=false;status="";record();
      shell();refresh();window.scrollTo(0,0);
    }
    function shell(){
      app.innerHTML='<section class="dojo-shell dojo-active"><div class="dojo-topline">'+button("hub","← All lessons","dojo-back")+
      '<span>TURTLE SCHOOL DOJO</span></div><header class="dojo-practice-head"><div><p class="dojo-kicker">LESSON '+(lessons.indexOf(lesson)+1)+' / 4 · '+lesson.short.toUpperCase()+'</p><h1>'+lesson.title+'</h1></div><b id="dj-round"></b></header>'+
      '<div class="dojo-layout"><div class="dojo-play"><div class="dojo-field"><canvas tabindex="0" aria-label="Practice battlefield. Select a command, then click a tile or use the target selector."></canvas><div class="dojo-field-tools">'+
      button("zoomout","−","","aria-label=\"Zoom out\"")+button("zoomin","+","","aria-label=\"Zoom in\"")+'</div><div id="dj-end"></div></div>'+
      '<div class="dojo-caption"><span><i class="dj-threat"></i> Threat</span><span><i class="dj-target"></i> Target</span><span id="dj-phase"></span></div>'+
      '<div class="dojo-console"><div class="dojo-sectionhead"><h2 id="dj-commandtitle">Commands</h2>'+button("pass","Resolve round →","dojo-quiet")+'</div><div id="dj-commands"></div>'+
      '<div id="dj-aim"></div><div id="dj-status" role="status" aria-live="polite"></div><details class="dojo-log"><summary>Recent actions</summary><ol id="dj-log"></ol></details></div></div>'+
      '<aside class="dojo-rail"><section class="dojo-mentor"><div class="dojo-mentorhead">'+picture("faces/roshi.webp","")+'<div><p class="dojo-kicker">YOUR INSTRUCTOR</p><h2>Master Roshi</h2></div></div>'+
      '<div id="dj-objectives"></div>'+button("hint","Show a hint","dojo-hintbutton",'aria-expanded="false"')+'<p id="dj-hint" hidden></p></section>'+
      '<section class="dojo-roster"><h2>Your squad</h2><div id="dj-team"></div></section><section class="dojo-roster"><h2>Sparring partners</h2><div id="dj-foes"></div></section>'+
      '<div class="dojo-railfoot">'+button("retry","Retry this drill","dojo-quiet")+button("hub","Leave training","dojo-quiet")+'</div></aside></div></section>';
      arena=renderer.mount($(".dojo-field canvas"),{onCell:(q,r)=>chooseCell(q+","+r)});renderer.preload?.(run.state);
    }
    function available(){
      if(run.state.phase!=="player")return [];
      return E.moves(run.state).filter(m=>m.id!=="end"&&(!lesson.commands||lesson.commands.includes(m.id)||(lesson.id==="formation"&&m.kind==="team")));
    }
    function currentMove(){return aim?available().find(m=>m.id===aim):null;}
    function isCheckpoint(){return lesson.id==="formation"&&run.stage===0&&run.checks.tandem&&!run.done;}
    function isFinished(){return run.done||isCheckpoint()||run.state.phase!=="player";}
    function rosterCard(u,team){
      const active=team&&u.id===run.state.active,selected=currentMove()?.targets.includes(u.cell)&&u.hp>0;
      const meta=team?u.ap+" / "+u.maxAp+" AP · "+u.ki+" Ki":(u.leader?"Leader":"Wing");
      return button(team?"fighter":"opponent",picture("faces/"+faceFor(u)+".webp","")+'<span><strong>'+escape(u.name)+'</strong><small>'+escape(meta)+' · '+u.hp+'/'+u.maxHp+' HP</small>'+
        '<i class="dj-hp"><i style="width:'+100*u.hp/u.maxHp+'%"></i></i></span>',"dojo-unit"+(active?" active":"")+(selected?" target":"")+(u.hp?"":" down"),
        'data-id="'+escape(u.id)+'"'+(active?' aria-current="true"':"")+(busy||!u.hp?' disabled':""));
    }
    function drawAim(){
      const s=run.state,m=currentMove(),box=$("#dj-aim");
      if(!m||busy){box.innerHTML="";arena.setHover?.(null);return;}
      if(!m.targets.includes(target))target=m.targets[0]||"";
      const red=new Set(E.intent(s).targets);
      box.innerHTML='<label>Target <select aria-label="Choose target">'+m.targets.map(c=>{
        const u=liveAt(s,c),tile=s.cells.find(x=>x.id===c);
        return '<option value="'+c+'"'+(c===target?" selected":"")+'>'+nameOfCell(c)+' · '+escape(u?.name||tile.terrain)+(m.id==="move"?(red.has(c)?" · threatened":" · safe"):"")+'</option>';
      }).join("")+'</select></label>'+button("confirm","Confirm "+(m.id==="move"?"move":"target"),"dojo-primary")+button("cancel","Cancel","dojo-quiet");
      arena.setHover?.(target);
    }
    function refresh(){
      if(!alive||!run)return;
      const s=run.state,u=fighter(s,s.active),ended=isFinished();
      $("#dj-round").textContent="ROUND "+s.round;
      $("#dj-phase").textContent=busy?"Resolving action":ended?"Drill ended":s.rage+" / 100 Spirit";
      $("#dj-commandtitle").textContent=u.name+"’s commands";
      $("#dj-team").innerHTML=s.units.filter(u=>u.team==="hero").map(u=>rosterCard(u,true)).join("");
      $("#dj-foes").innerHTML=s.units.filter(u=>u.team==="enemy").map(u=>rosterCard(u,false)).join("");
      $("#dj-objectives").innerHTML='<ol>'+checklist(lesson,run).map(([id,name])=>'<li class="'+(run.checks[id]||run.done?"passed":"")+'"><span aria-hidden="true">'+(run.checks[id]||run.done?"✓":"○")+'</span>'+escape(name)+'</li>').join("")+'</ol>';
      const hintButton=$('[data-dj="hint"]');hintButton.setAttribute("aria-expanded",String(hintOpen));hintButton.textContent=hintOpen?"Hide hint":"Show a hint";
      $("#dj-hint").hidden=!hintOpen;if(hintOpen)$("#dj-hint").textContent=ended?"Return to the program or retry the drill.":battleHint(E,lesson,run);
      $("#dj-commands").innerHTML=available().map(m=>button("action",'<strong>'+escape(m.name)+'</strong><small>'+escape(!m.enabled?m.reason:m.kind==="team"?"70 Spirit · 1 AP each":m.cost?m.cost+' Ki · 1 AP':m.apCost===0?"Free action":"1 AP")+'</small>',
        'dojo-command'+(m.id===aim?' selected':'')+(m.kind==="team"?' combo':''),'data-id="'+escape(m.id)+'" title="'+escape(m.description)+'"'+(!m.enabled||busy||ended?' disabled':""))).join("");
      $('[data-dj="pass"]').disabled=busy||ended;
      $("#dj-status").textContent=status||(lesson.id==="footwork"?"Red stripes show the next enemy attacks.":"Select a fighter or choose a command.");
      $("#dj-log").innerHTML=run.recent.length?run.recent.map(line=>'<li>'+escape(line)+'</li>').join(""):"<li>The bout has just begun.</li>";
      const m=currentMove();arena.setState(s,{mode:m?.id==="move"?"move":m?"attack":null,targets:m?.targets||[],threats:E.intent(s).targets});
      drawAim();renderEnd();
    }
    function renderEnd(){
      const box=$("#dj-end");
      if(busy||!isFinished()){box.innerHTML="";return;}
      const mid=isCheckpoint(),won=run.done,i=lessons.indexOf(lesson),next=lessons[i+1];
      let title=mid?"Tandem landed":won?lesson.id==="mastery"?"Training complete":"Lesson passed":"Try the drill again";
      let copy=mid?"Now put an opponent between Goku and Krillin.":won?lesson.id==="mastery"?"Roshi and Yamcha are down. Your squad earned its graduation.":"You demonstrated "+lesson.short.toLowerCase()+" in a live battle.":"Roshi resets the match. Your other lesson results are saved.";
      box.innerHTML='<section class="dojo-result" aria-label="'+title+'"><div><p class="dojo-kicker">TURTLE SCHOOL</p><h2>'+title+'</h2><p>'+copy+'</p>'+
        (mid?button("pincer","Train the pincer →","dojo-primary"):won&&next?button("enter","Next lesson →","dojo-primary",'data-id="'+next.id+'"'):won?button("hub","Training program →","dojo-primary"):button("retry","Retry drill →","dojo-primary"))+'</div></section>';
    }
    function learnResult(){
      if(!run.done)return;
      const prev=data.completed[lesson.id],s=run.state;
      data.completed[lesson.id]={bestRounds:Math.min(prev?.bestRounds||Infinity,s.round),bestActions:Math.min(prev?.bestActions||Infinity,s.stats.actions)};
    }
    async function perform(id,cell){
      if(busy||isFinished())return;
      const s=run.state,before=clone(s),result=E.act(s,id,cell);
      if(!result.ok){status=result.message;refresh();return;}
      checkOutcome(lesson,run,before,id,result,E);learnResult();aim="";target="";busy=true;
      const token=epoch,events=result.events;
      run.recent.push(...events.map(e=>e.text));run.recent=run.recent.slice(-7);
      status=result.message;record();refresh();
      const presentation=before;
      for(const event of events){
        if(!alive||token!==epoch)return;
        const actor=fighter(presentation,event.actor);
        if(actor){
          if(event.type==="move")actor.cell=event.to;
          if(event.type==="hit")actor.hp=Math.max(0,actor.hp-event.amount);
          const recipient=liveAt(presentation,event.to)||actor;
          if(event.type==="heal")recipient.hp=Math.min(recipient.maxHp,recipient.hp+event.amount);
          if(event.type==="guard")recipient.guard=true;
          if(event.type==="transform"){actor.form=fighter(s,event.actor)?.form;presentation.form=s.form;}
        }
        arena.setState(presentation,{threats:E.intent(before).targets,targets:[]});
        const duration=arena.play(event,{fast:reduced()})||0;
        $("#dj-status").textContent=event.text;
        if(duration)await sleep(reduced()?45:event.type==="team"?duration:Math.min(duration,360));
      }
      if(!alive||token!==epoch)return;
      busy=false;status=events.filter(e=>!["round","pass"].includes(e.type)).at(-1)?.text||result.message;
      refresh();
      if(isFinished())$("#dj-end button")?.focus({preventScroll:true});
    }
    async function resolveRound(){
      if(busy||isFinished())return;aim="";const token=epoch,round=run.state.round;
      for(let i=0;i<4&&alive&&epoch===token&&run.state.round===round&&!isFinished();i++)await perform("end");
    }
    function selectAction(id){
      if(busy||isFinished())return;
      const m=available().find(m=>m.id===id);if(!m?.enabled)return;
      if(!m.requiresTarget){perform(id);return;}
      aim=aim===id?"":id;target="";status=aim?m.description:"Command cancelled.";refresh();
      if(aim)$(".dojo-field canvas").focus({preventScroll:true});
    }
    function chooseCell(cell){
      if(busy||isFinished())return;
      const m=currentMove(),u=liveAt(run.state,cell);
      if(m){if(m.targets.includes(cell))perform(m.id,cell);else{status="Choose one of this command’s highlighted targets.";refresh();}return;}
      if(u?.team==="hero"){if(E.select(run.state,u.id)){status=u.name+" is ready.";record();}else status=u.name+" has no actions left this round.";refresh();}
      else if(u){status=u.name+" has "+u.hp+" HP. Choose an attack to target them.";refresh();}
    }
    function click(event){
      const b=event.target.closest("[data-dj]");if(!b||!app.contains(b)||b.disabled)return;
      const {dj,id}=b.dataset;
      if(dj==="home"){destroy();home();return;}
      if(dj==="hub"){hub();return;}
      if(dj==="enter"){if(data.runs[id]?.done)delete data.runs[id];enter(id);return;}
      if(!run)return;
      if(dj==="retry"){enter(lesson.id,true,run.stage);return;}
      if(dj==="pincer"){enter(lesson.id,true,1);return;}
      if(dj==="hint"){hintOpen=!hintOpen;refresh();return;}
      if(dj==="zoomin"||dj==="zoomout"){arena.zoomBy(dj==="zoomin"?1:-1);return;}
      if(busy||isFinished())return;
      if(dj==="action"){selectAction(id);return;}
      if(dj==="fighter"||dj==="opponent"){const u=fighter(run.state,id);if(u)chooseCell(u.cell);return;}
      if(dj==="confirm"){if(target)chooseCell(target);return;}
      if(dj==="cancel"){aim="";status="Command cancelled.";refresh();return;}
      if(dj==="pass")resolveRound();
    }
    function change(e){if(e.target.matches("#dj-aim select")){target=e.target.value;arena.setHover?.(target);}}
    function key(e){
      if(!run||!aim||busy||e.target!==$(".dojo-field canvas"))return;
      const m=currentMove();if(!m?.targets.length)return;
      if(e.key==="Escape"){e.preventDefault();aim="";refresh();return;}
      if(e.key==="Enter"){e.preventDefault();chooseCell(target||m.targets[0]);return;}
      const dir={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[e.key];if(!dir)return;
      e.preventDefault();target=m.targets[(Math.max(0,m.targets.indexOf(target))+dir+m.targets.length)%m.targets.length];
      $("#dj-aim select").value=target;arena.setHover?.(target);
    }
    app.addEventListener("click",click);app.addEventListener("change",change);app.addEventListener("keydown",key);
    app.classList.add("dojo-host");closeActive=destroy;hub();
    return {destroy};
  }
  window.SagaDojo={open,close(){closeActive?.();}};
})();
