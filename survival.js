"use strict";

// Replace this one model builder to give the runner a new design. The origin
// is between the feet. The character faces local +Z, just like the car.
function createRunner(renderer) {
  const body=new Mesh(), leg=new Mesh(), arm=new Mesh();
  const navy=0x1b2740, red=0xee3930, blue=0x3571d2;
  body.box(0,.99,0,.52,.59,.32,blue);
  body.box(0,1.51,0,.56,.52,.51,0xffcc90);
  body.box(0,1.59,-.19,.57,.29,.15,0x603728);
  body.box(0,1.79,0,.61,.2,.56,red);
  body.box(0,1.72,.25,.62,.07,.26,red);
  body.box(0,1.006,-.209,.45,.47,.18,navy);
  body.box(0,1.025,-.302,.36,.29,.056,0xffb02a);
  for (const s of [-1,1]) body.box(.12*s,1.53,.258,.06,.095,.02,navy);
  leg.box(0,-.20,0,.21,.8,.24,navy);
  leg.box(0,-.635,.04,.24,.15,.35,0xfef7df);
  leg.box(0,-.69,.04,.241,.039,.351,0x464b64);
  arm.box(0,-.18,0,.18,.42,.23,blue);
  arm.box(0,-.46,0,.16,.2,.18,0xffcc90);
  const coats={};
  for(const [tier,{color,trim}] of Object.entries(armorTiers)) {
    const coat=new Mesh();
    coat.box(0,0,-.06,.61,.54,.57,color);
    coat.box(0,-.21,-.06,.64,.08,.59,trim);
    for(const side of [-1,1]) {
      coat.box(side*.35,.18,0,.22,.2,.42,color);
      coat.box(side*.35,.12,0,.24,.05,.44,trim);
      coat.box(side*.21,.04,-.355,.06,.43,.05,trim);
    }
    if(tier==="chain") for(let j=0;j<3;j++) coat.box(0,j*.115-.08,-.37,.43,.04,.04,trim);
    if(tier==="iron") coat.box(0,.066,-.37,.19,.21,.05,0xffffff);
    if(tier==="diamond") {
      for(const side of [-1,1]) coat.tri([-.15,.045,-.38],[.15,.045,-.38],[0,.045+side*.16,-.38],side>0?0xffffff:trim);
    }
    coats[tier]=renderer.upload(coat);
  }
  const torso=renderer.upload(body), boot=renderer.upload(leg), sleeve=renderer.upload(arm);
  // A horizontal torso, lifted head, alternating crawl strokes and a kick.
  const swimmer=new Mesh(), ripple=new Mesh(), paddle=new Mesh();
  swimmer.box(0,.12,0,.54,.34,.85,blue);
  swimmer.box(0,.30,0,.4,.13,.52,navy);
  swimmer.box(0,.37,.47,.52,.49,.49,0xffcc90);
  swimmer.box(0,.44,.27,.54,.29,.16,0x603728);
  swimmer.box(0,.65,.47,.59,.19,.53,red);
  swimmer.box(0,.59,.76,.61,.065,.25,red);
  paddle.box(0,0,.14,.2,.2,.33,blue);
  paddle.box(0,0,.5,.16,.16,.45,0xffcc90);
  for(let i=0;i<9;i++) {
    const t=i/9;
    ripple.disc(.44+t*.45,0,.45-1.6*t,.11,.08,0xebffff,6);
  }
  const floating=renderer.upload(swimmer),foam=renderer.upload(ripple),stroke=renderer.upload(paddle);
  function swim(p,y,time) {
    const kick=Math.min(1,Math.abs(p.speed)/3.6);
    const phase=time*1.5+p.travel*1.38;
    const bob=y+.042*Math.sin(phase*2);
    renderer.draw(floating,p.x,bob,p.z,p.yaw);
    const coat=equippedArmor();
    if(coat) renderer.draw(coats[armorTier(coat)],p.x,bob+.14,p.z,p.yaw,0,Math.PI/2);
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
    for (const side of [-1,1]) {
      const cycle=phase+(side===1 ? 0 : Math.PI);
      renderer.draw(stroke,p.x+.4*side*c+.22*s,bob+.14,p.z-.4*side*s+.22*c,p.yaw,0,
        cycle);
      renderer.draw(boot,p.x+.14*side*c-.39*s,bob+.09,p.z-.14*side*s-.39*c,p.yaw,0,
        Math.PI/2+(.15+.13*kick)*Math.sin(cycle*3));
      renderer.draw(foam,p.x,y+.027,p.z,p.yaw+(side===1?0:Math.PI));
    }
  }
  return (p,y,swimming,time) => {
    if(swimming) {swim(p,y,time);return;}
    const swing=Math.sin(p.travel*2.2)*Math.min(1,Math.abs(p.speed)/3);
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
    const hips=[];
    // Transform the four sole corners just as the shader does. Each boot
    // lifts independently over slopes, and the torso follows the higher leg.
    for(const side of [-1,1]) {
      const angle=swing*side*.74,cos=Math.cos(angle),sin=Math.sin(angle);
      const x=p.x+.137*side*c,z=p.z-.137*side*s;
      let h=y+.71+.065*Math.abs(swing);
      for(const u of [-.12,.12]) for(const v of [-.135,.215]) {
        const forward=-.71*sin+v*cos;
        const ground=surfaceHeight(x+c*u+s*forward,z-s*u+c*forward);
        h=Math.max(h,ground+.71*cos+v*sin+.014);
      }
      hips.push(h);
      renderer.draw(boot,x,h,z,p.yaw,0,angle);
    }
    const lift=Math.max(...hips)-.71;
    renderer.draw(torso,p.x,lift,p.z,p.yaw);
    const coat=equippedArmor();
    if(coat) renderer.draw(coats[armorTier(coat)],p.x,lift+1.03,p.z,p.yaw);
    for(const side of [-1,1]) {
      renderer.draw(sleeve,p.x+.35*side*c,lift+1.19,p.z-.35*side*s,p.yaw,0,-swing*side*.73);
    }
  };
}

const EYE_HEIGHT=1.58;

// Keep the three meters across level rebuilds and navigation. Checkpoints
// still belong to a single race. Storage is optional for local file play.
const vitalsKey=SAVE_KEY+".vitals";
function readVitals(life) {
  try {
    const saved=life || JSON.parse(localStorage.getItem(vitalsKey));
    if (!saved) return {};
    const {health,hunger,thirst}=saved;
    if (Number.isInteger(health) && health>0 && health<=10 &&
        [hunger,thirst].every(n=>Number.isFinite(n) && n>=0 && n<=100)) {
      return {health,hunger,thirst};
    }
  } catch { /* Use the starting values if the browser blocks storage. */ }
  return {};
}
function saveVitals() {
  if (!survival) return;
  try { localStorage.setItem(vitalsKey,JSON.stringify(readVitals(survival))); }
  catch { /* In-memory play continues. */ }
}
window.addEventListener("pagehide",saveVitals);
document.addEventListener("visibilitychange",()=>{if (document.hidden) saveVitals();});

function createSurvival(renderer) {
  const runner=createRunner(renderer);
  const ui=document.querySelector("#foot-actions"), bag=document.querySelector("#inventory");
  const hearts=document.querySelector("#health"), switcher=document.querySelector('[data-action="KeyF"]');
  const icon='<svg viewBox="0 0 16 15" aria-hidden="true"><path fill="#142442" d="M2 0h5v2h2V0h5v2h2v6h-2v2h-2v2h-2v2H9v1H7v-1H6v-2H4v-2H2V8H0V2h2z"/><path fill="currentColor" d="M2 2h4v2h4V2h4v5h-2v2h-2v2H9v1H7v-1H6V9H4V7H2z"/><path fill="#fffad2" d="M3 3h2v2H3z"/></svg>';
  hearts.innerHTML=icon.repeat(10);
  const hunger=document.querySelector("#hunger"), thirst=document.querySelector("#thirst");
  const shield=document.querySelector("#shield");
  const aimButton=document.querySelector('[data-action="KeyV"]');
  const fireButton=document.querySelector('[data-action="KeyJ"]');
  const sight=document.querySelector("#sight"), range=document.querySelector("#range");
  const life={parked:null,health:10,hunger:100,thirst:100,swimming:false,eye:()=>life.swimming ? .5 : EYE_HEIGHT,
    get weapon(){return equippedWeapon();},
    get tools(){return new Set(gear.base.filter(i=>weapons[i.kind]).map(i=>i.kind));},
    get meat(){return gear.base.filter(i=>i.kind==="meat").length;},
    hunted:new Set(),aiming:false,pitch:0,aim,action,walk,draw,revive,interaction,drain,returnOnFoot};
  const rifle=new Mesh(), blade=new Mesh(), marker=new Mesh();
  marker.tri([-.21,.35,0],[.21,.35,0],[0,0,0],0xffec4c);
  blade.box(-.385,0,0,.51,.19,.15,0x4d321c);
  blade.box(-.14,0,0,.08,.37,.20,0xffac24);
  blade.box(.17,.03,0,.57,.22,.10,0xc6faff);
  blade.tri([.45,.14,0],[.45,-.08,0],[.83,.14,0],0xf8ffff);
  rifle.box(-.34,-.025,0,.83,.26,.21,0x643f2a);
  rifle.box(.17,.05,0,.87,.18,.19,0x222940);
  rifle.box(.68,.05,0,.25,.18,.20,0xff8538);
  rifle.box(-.1,-.20,0,.21,.37,.17,0x21253e);
  rifle.box(0,.22,0,.32,.16,.14,0x263e53);
  const target=renderer.upload(marker);
  const food=new Mesh();
  food.box(0,0,0,.66,.42,.55,0xf5e1b2);
  food.box(0,.115,0,.58,.26,.47,0xf48169);
  food.box(.12,.211,0,.084,.094,.48,0xffe4c5);
  const tools={knife:renderer.upload(blade),gun:renderer.upload(rifle),meat:renderer.upload(food)};
  for (const [kind,color] of [...Object.entries(armorTiers).map(([tier,a])=>[tier,a.color]),["backpack",0xefad34],["medkit",0xee4244],["supply crate",0x56a562]]) {
    const item=new Mesh();
    item.box(0,0,0,.72,.54,.42,color);
    for(const s of [-1,1]) {
      item.box(.26*s,.04,0,.085,.58,.46,0x202d45);
      item.box(0,0,.226*s,.35,.1,.04,0xffffff);
      if (kind==="medkit") item.box(0,0,.226*s,.10,.35,.04,0xffffff);
    }
    if (armorTiers[kind]) item.box(0,.29,0,.94,.17,.47,armorTiers[kind].trim);
    tools[kind]=renderer.upload(item);
  }
  const rareGun=new Mesh(), rareBlade=new Mesh();
  rareGun.box(0,.08,0,1.56,.26,.25,0xffb526);
  rareGun.box(.89,.08,0,.4,.14,.21,0x70ffff);
  rareGun.box(-.28,-.16,0,.25,.4,.18,0x142442);
  rareGun.box(-.07,.29,0,.55,.14,.15,0x64458e);
  rareBlade.box(-.44,0,0,.72,.13,.15,0x774b42);
  rareBlade.box(-.25,0,0,.11,.58,.16,0xffbb22);
  rareBlade.box(.19,0,0,.80,.26,.092,0x60ffff);
  rareBlade.tri([.59,.13,0],[.59,-.13,0],[.99,0,0],0xfffbc0);
  tools["nova rifle"]=renderer.upload(rareGun);
  tools["sun blade"]=renderer.upload(rareBlade);
  const rz=radiusAt(0);
  const supplies=[
    {id:"knife/"+state.level,x:-rz-7.8,z:4+(profile.seed%3),kind:"knife"},
    {id:"gun/"+state.level,x:-rz-11,z:10,kind:"gun"},
    {id:"bag/"+state.level,x:-rz-12,z:-5,kind:"backpack"}
  ];
  const herd=[{id:"meadow",kind:"deer",x:-rz-10,z:15.5,phase:.7},{id:"meadow2",kind:"deer",x:-rz-17,z:8,phase:1.7}];
  life.wildlife=createWildlife(renderer,herd,life.hunted,attack);
  function revive() {life.health=10;life.hunger=life.thirst=100;}
  function drain(dt) {
    // Running uses more energy than driving. Both meters stop while paused.
    const rate=life.parked ? 1 : .55;
    life.hunger=Math.max(0,life.hunger-dt*rate*.22);
    life.thirst=Math.max(0,life.thirst-dt*rate*.85);
  }
  // Only a confirmed attack can spend armor or hearts. Empty meters do neither.
  function attack(kind,damage) {
    const armor=equippedArmor();
    let absorbed=0;
    if (armor) {
      absorbed=Math.min(damage,armor.hp);
      armor.hp-=absorbed;
      if (!armor.hp) {gear.base.splice(gear.base.indexOf(armor),1);gear.armor=null;}
      saveGear();
    }
    life.health=Math.max(0,life.health-(damage-absorbed));
    if (!life.health) crash(true);
    else message(kind+" attack · "+(absorbed===damage?"Armor blocked hit":life.health+" hearts left"),1.2,true);
  }
  function returnOnFoot(p) {
    life.aiming=false;
    const car=life.parked;
    Object.assign(p,car,{x:car.exitX,z:car.exitZ,speed:0,cameraYaw:car.yaw});
    p.offset=roadOffset(p.x,p.z);
    life.swimming=swimmingAt(p);
    message("Hold E to enter");
    clearInput();
  }
  function distance(p,o) { return Math.hypot(o.x-p.x,o.z-p.z); }
  function local(p,includeAnimals=false) {
    const city=cityAt(p.x,p.z);
    const items=[...supplies,...gear.dropped.filter(i=>i.level===state.level)];
    if (city.d<91) items.push(...towns.drops(city));
    const u=Math.floor(p.x/TILE), v=Math.floor(p.z/TILE);
    for(let i=u-1;i<=u+1;i++) for(let j=v-1;j<=v+1;j++) {
      const tile=exploration.tiles.get(i+"/"+j);
      if (tile) items.push(...tile.supplies);
    }
    const alive=includeAnimals ? life.wildlife.nearby(p,Math.max(75,life.aiming ? weapons[life.weapon] : 0)) : [];
    const drops=items.filter(o=>(o.dropped || !gear.claimed.includes(o.id)) && distance(p,o)<35);
    drops.sort((a,b)=>distance(p,a)-distance(p,b));
    return {drops,alive};
  }
  function aim(dx,dy) {
    if (!life.aiming) return;
    player.cameraYaw=player.yaw+=dx;
    life.pitch=Math.max(-1.2,Math.min(1.2,life.pitch+dy));
  }
  // Test the actual center of the zoomed view, nearest first. Terrain and
  // obstacles can screen a creature, even if its bearing matches the sight.
  function sighted(p,animals) {
    const eye=surfaceHeight(p.x,p.z)+life.eye();
    const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw);
    for(const a of animals) {
      const x=a.x-p.x,z=a.z-p.z,d=x*sin+z*cos;
      if (d<=0 || distance(p,a)>weapons[life.weapon]) continue;
      if (Math.abs(x*cos-z*sin)>.53+.003*d) continue;
      const dy=surfaceHeight(a.x,a.z)+species[a.kind].height-eye;
      if (Math.abs(dy+d*Math.tan(life.pitch))>.78+.002*d) continue;
      let clear=true;
      for(let t=.45;t<d-.35;t+=.45) {
        const point={x:p.x+x*t/d,z:p.z+z*t/d,yaw:p.yaw};
        const clearance=eye+dy*t/d-surfaceHeight(point.x,point.z);
        if(clearance<.02 || (clearance<1.45 && parkedCarAt(point)) || (clearance<6 && hitScenery(point,true)) ||
            (clearance<1.45 && objects.collision(point,true))) {clear=false;break;}
      }
      if (clear) return a;
    }
  }
  function interaction(p) {
    if (!life.parked) return {id:"exit",label:"Exit car"};
    const item=local(p).drops[0];
    if (item && distance(p,item)<=3.35) {
      return {id:"get-"+item.id,label:"Take "+itemLabel(item),item};
    }
    if (drinkingWater(p) && (life.thirst<95 || distance(p,life.parked)>4.5)) return {id:"drink",label:"Drink water"};
    if (distance(p,life.parked)<=4.5) return {id:"enter",label:"Enter car"};
    return null;
  }
  function action(code,p,item) {
    if (code==="KeyE") {
      if (life.parked) {
        if (distance(p,life.parked)>4.5) {message("Move closer to the car"); return;}
        life.aiming=false;
        Object.assign(p,life.parked);
        life.parked=null;
        life.swimming=false;
        message("Back in the car");
      } else {
        let out;
        for(const side of [-1,1,2,-2]) {
          const angle=p.yaw+(Math.abs(side)===1 ? side*Math.PI/2 : side>0 ? 0 : Math.PI);
          const d=Math.abs(side)===1 ? 2.15 : 3.1;
          const point={x:p.x+Math.sin(angle)*d,z:p.z+Math.cos(angle)*d,yaw:p.yaw};
          if(!hitScenery(point,true) && !objects.collision(point,true)) {out=point;break;}
        }
        if (!out) { message("Find room to exit");return; }
        p.speed=p.boost=p.steer=0;
        p.braking=false;
        life.parked={...p,exitX:out.x,exitZ:out.z};
        Object.assign(p,out,{offset:roadOffset(out.x,out.z)});
        life.swimming=swimmingAt(p);
        message("A/D turn · W run · Hold E near items",2.5);
      }
      clearInput();
      return;
    }
    if (!life.parked) return;
    if (code==="pickup" && item) acquire(item);
    if (code==="KeyV") {
      if (!weapons[life.weapon]) { message("Equip a weapon to aim");return; }
      life.aiming=!life.aiming;
      life.pitch=weapons[life.weapon]<=10 ? .29 : .018;
      p.cameraYaw=p.yaw;
      notice.hidden=true;
    }
    if (code==="KeyF" && life.tools.size>1) {
      life.aiming=false;
      const available=[...life.tools];
      const name=available[(available.indexOf(life.weapon)+1)%available.length];
      useItem(gear.base.find(i=>i.kind===name));
    }
    if (code==="KeyJ") {
      if (!life.weapon) {message("Pick up a knife or gun first");return;}
      if (!life.aiming) {message("V to aim first · Center the sight");return;}
      const animal=sighted(p,life.wildlife.nearby(p,weapons[life.weapon]));
      if (!animal) {message("Miss · Check aim and range",.9);return;}
      life.hunted.add(animal.id);
      const portions=life.weapon==="nova rifle" || life.weapon==="sun blade" ? 2 : 1;
      for(let i=0;i<portions;i++) supplies.push({id:"meat/"+state.level+"/"+animal.id+"/"+Date.now()+"/"+i,
        x:animal.x+.58*i,z:animal.z,kind:"meat"});
      message("Raw meat · "+Math.round(distance(p,animal))+" m · Hold E nearby");
    }
    if (code==="KeyH") {
      const meat=gear.base.find(i=>i.kind==="meat");
      if (!meat) {message("No raw meat in inventory");return;}
      useItem(meat);
    }
  }
  function walk(p,gas,turn,dt) {
    if (life.aiming) {
      const horizontal=Number(held("ArrowRight"))-Number(held("ArrowLeft"));
      const vertical=Number(held("ArrowDown"))-Number(held("ArrowUp"));
      const fine=weapons[life.weapon]>10;
      aim((turn*1.15+horizontal*(fine ? .23 : .85))*dt,vertical*(fine ? .17 : .76)*dt);
    } else p.yaw+=turn*dt*2.45;
    p.speed=approach(p.speed,gas*(life.swimming ? 3.6 : gas<0 ? 4 : 7.5),dt*33);
    life.parked.cooldown=Math.max(0,life.parked.cooldown-dt);
  }
  function draw(p,time,yaw) {
    const walking=!!life.parked;
    if (document.body.classList.contains("walking")!==walking) {
      document.body.classList.toggle("walking",walking);
      setVolume();
    }
    ui.hidden=!walking;
    switcher.hidden=life.tools.size<2;
    aimButton.hidden=!weapons[life.weapon];
    aimButton.textContent=life.aiming ? "V · Back" : "V · Aim";
    const strike=weapons[life.weapon]<=10?"Strike":"Fire";
    fireButton.textContent=life.aiming ? "J · "+strike : "J · Hunt";
    fireButton.hidden=!life.weapon;
    document.querySelector("#aim-tip").textContent="Arrows or drag to aim · J or tap to "+strike;
    sight.hidden=!life.aiming;
    hunger.value=life.hunger;
    thirst.value=life.thirst;
    const coat=equippedArmor();
    shield.hidden=!coat;
    if (coat) shield.textContent=armorTier(coat)+" "+coat.hp+"/"+armorTiers[armorTier(coat)].hp+" · K off";
    hearts.setAttribute("aria-label",life.health+" of 10 hearts");
    for(let i=0;i<10;i++) hearts.children[i].classList.toggle("empty",i>=life.health);
    const {alive,drops}=local(p,true);
    const lock=life.aiming && sighted(p,alive);
    if (life.aiming) {
      sight.classList.toggle("locked",!!lock);
      range.textContent=lock ? lock.kind+" · "+Math.round(distance(p,lock))+" m · "+strike : weapons[life.weapon]+" m range";
    }
    for (const item of drops) {
      const y=surfaceHeight(item.x,item.z)+.38+.045*Math.sin(time*3);
      renderer.draw(tools[item.kind==="armor"?armorTier(item):item.kind],item.x,y,item.z,time*.85);
      renderer.draw(target,item.x,y+.42,item.z,yaw);
    }
    for(const a of alive) {
      if ((a.x-p.x)*Math.sin(p.cameraYaw)+(a.z-p.z)*Math.cos(p.cameraYaw)<-9) continue;
      life.wildlife.draw(a,time,yaw);
    }
    if (!walking) return;
    if (!life.aiming) runner(p,surfaceHeight(p.x,p.z),life.swimming,time);
    if (!life.aiming && !life.swimming && life.weapon) renderer.draw(tools[life.weapon],p.x+.49*Math.cos(p.yaw),surfaceHeight(p.x,p.z)+.81,p.z-.49*Math.sin(p.yaw),p.yaw-1.17);
    const nearest=drops[0];
    const hint=nearest ? nearest.kind+" "+Math.round(distance(p,nearest))+" m" : "Find gear";
    const heldText=life.swimming ? "Swimming" : life.weapon || hint;
    bag.textContent=heldText+" · Meat "+life.meat+" · Car "+Math.round(distance(p,life.parked))+" m";

  }
  return life;
}
