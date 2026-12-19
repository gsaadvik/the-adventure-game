"use strict";

const canvas = document.querySelector("#game");
const state = { paused:false, time:0, level:0 };
const player = {};
const down = new Set(), pointers = new Map();
const controls = [...document.querySelectorAll("[data-key]")];
let previous, frame, renderer, drawWorld, objects, exploration, models, survival, towns, water;
const notice = document.querySelector("#message");
const complete = document.querySelector("#complete");
const advance = document.querySelector("#advance");
const boost = document.querySelector("#boost");
const charge = document.querySelector("#charge");
const progress = document.querySelector("#progress");
const markers = document.querySelector("#markers");
const nextButton = document.querySelector("#next");
const replay = document.querySelector("#replay");
const returnRoad = document.querySelector("#return-road");
const BURN = 1.45, REFILL = 4;

function showProgress() {
  const index = state.level;
  const last = index === courses.length-1;
  const locked = !last && !unlocked(index+1);
  const target = locked || (last && !profile.completed) ? "/"+requirement(index) : "";
  document.querySelector("#wins").textContent = "Wins "+profile.balance+target;
  const back=document.querySelector("#prev");
  back.disabled=index===0;
  back.title=index ? "Return to "+courses[index-1].name : "First world";
  back.setAttribute("aria-label",back.title);
  nextButton.disabled = last;
  nextButton.classList.toggle("locked",locked);
  nextButton.title = last ? "Final world" : locked ? "Earn "+requirement(index)+" wins for "+courses[index+1].name : index>=profile.visited ? "New world · resets wins" : "Next world";
  nextButton.setAttribute("aria-label",nextButton.title);
}

function selectLevel(index) {
  if (!renderer || !unlocked(index)) return;
  if (index!==state.level) {
    if (index>profile.visited) profile.balance=0;
    // Returning to an unlocked world cannot duplicate a previously found win.
    profile.fieldWins[state.level]=profile.collected;
    profile.collected=profile.fieldWins[index] || [];
    delete profile.fieldWins[index];
  }
  profile.visited=Math.max(profile.visited,index);
  state.level = index;
  course = courses[index];
  document.body.dataset.level = index;
  document.querySelector("#course-name").textContent = (index+1)+" · "+course.name;
  markers.replaceChildren();
  for (const barrier of course.barriers) {
    const tick = document.createElement("i");
    tick.style.left = (checkpointAt(barrier)*100/course.finish)+"%";
    markers.append(tick);
  }
  renderer.clearModels();
  drawWorld = createWorld(renderer);
  water = createWater(renderer);
  towns = createTowns(renderer);
  objects = createCourseObjects(renderer);
  exploration = createExploration(renderer,profile.seed ^ Math.imul(index,374761393));
  models = Object.fromEntries(cars.map(car => [car.id,createCoupe(renderer,car)]));
  const vitals=readVitals(survival);
  survival=createSurvival(renderer);
  Object.assign(survival,vitals);
  resetCar();
  showProgress();
  saveProgress();
  if (state.paused) togglePause();
  else syncPlayback();
}

function roadSpawn(segment,lane) {
  const angle=segment*STEP;
  const [x,,z]=onRoad(angle,lane);
  return { x,z,yaw:bearingAt(angle) };
}

function spawn(point) {
  const { x,z,yaw } = point;
  state.passedBarrier=false;
  state.sinking=null;
  survival.parked = null;
  survival.aiming=survival.swimming=false;
  Object.assign(player,{ x,z,yaw,cameraYaw:yaw, steer:0, speed:0, travel:0, braking:false,
    boost:0, cooldown:0, angle:Math.atan2(z,-x), offset:roadOffset(x,z) });
  clearInput();
}

function resetCar() {
  if (!survival) return;
  if (survival.health<=0) survival.revive();
  Object.assign(state,{ checkpoint:0, cleared:0, respawn:0, finished:false, hits:0,
    messageTime:0, spawn:roadSpawn(0,2.52), route:0 });
  for (const tick of markers.children) tick.classList.remove("saved");
  spawn(state.spawn);
  complete.hidden = notice.hidden = true;
  render();
}

function message(text,seconds=1.55,crash=false) {
  notice.textContent = text;
  notice.classList.toggle("crash",crash);
  notice.hidden = false;
  state.messageTime = seconds;
}

function dialogOpen() { return garage.open || inventory.open; }
function busy() { return state.paused || state.finished || state.respawn>0 || dialogOpen(); }
function activateBoost() {
  if (busy() || survival.parked || player.cooldown > 0) return;
  player.boost = BURN;
  player.cooldown = BURN+REFILL;
}

function displayResult() {
  const next = courses[state.level+1];
  const more = next ? !unlocked(state.level+1) : !profile.completed;
  const remaining = requirement(state.level)-profile.balance;
  document.querySelector("#result").textContent = course.name+" complete!";
  document.querySelector("#award").textContent = "+1 win";
  document.querySelector("#unlock").textContent = more
    ? winText(remaining)+" to "+(next ? "unlock "+next.name : "clear all worlds")
    : next ? next.name+" unlocked!" : "All worlds complete!";
  advance.textContent = more ? "Race again" : next ? "Next world →" : "Back to world 1";
  replay.hidden = more;
  complete.hidden = false;
}

function finish() {
  if (busy() || survival.parked || state.cleared!==objects.checkpoints.length) return;
  state.finished = true;
  player.speed = player.boost = 0;
  clearInput();
  notice.hidden = true;
  // Finishing replenishes field rewards for the next run.
  exploration.collected.clear();
  profile.collected = [];
  awardWin();
  displayResult();
}

function continueGame() {
  if (!state.finished) return;
  if (unlocked(state.level+1)) selectLevel(state.level+1);
  else if (state.level===courses.length-1 && profile.completed) selectLevel(0);
  else resetCar();
}

function crash(death=false,sinking=null) {
  if (state.respawn || state.finished) return;
  state.hits++;
  state.sinking=sinking;
  state.respawn=sinking ? SINK_SECONDS : .45;
  player.speed = player.boost = 0;
  player.braking = true;
  clearInput();
  message(sinking ? "Car sinking!" : death ? "Out of hearts" : "Crash!",state.respawn,true);
}

function returnToRoad() {
  if (busy()) return;
  if (survival.parked) { survival.returnOnFoot(player); return; }
  const last = course.barriers[state.cleared-1];
  spawn(roadSpawn(state.checkpoint,last ? -Math.sign(last)*2.52 : 2.52));
  state.route=state.checkpoint;
  message("Back on course");
}

document.querySelector("#prev").addEventListener("click", () => selectLevel(state.level-1));
nextButton.addEventListener("click", () => {
  if (unlocked(state.level+1)) selectLevel(state.level+1);
  else if (!state.finished && !state.respawn) message(nextButton.title,1.8);
});
advance.addEventListener("click",continueGame);
replay.addEventListener("click",resetCar);
boost.addEventListener("click",activateBoost);
returnRoad.addEventListener("click",returnToRoad);
document.querySelector("#reset").addEventListener("click",resetCar);

function held(code) { return down.has(code) || [...pointers.values()].includes(code); }
function highlight() {
  for (const button of controls) button.classList.toggle("pressed",held(button.dataset.key));
}
function clearInput() {
  cancelHold();
  down.clear();
  pointers.clear();
  cameraPointers.clear();
  highlight();
}

for (const button of controls) {
  button.addEventListener("pointerdown", event => {
    if (busy() || event.button !== 0) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId,button.dataset.key);
    highlight();
  });
  function release(event) {
    pointers.delete(event.pointerId);
    highlight();
  }
  for (const name of ["lostpointercapture","pointerup","pointercancel"]) button.addEventListener(name,release);
  button.addEventListener("contextmenu", e => e.preventDefault());
}
function action(code) {
  if (busy()) return;
  if (code==="KeyE") { beginHold(); return; }
  if (code==="KeyP") { wearPack(); return; }
  if (code==="KeyQ") activateBoost();
  if (code==="KeyC") returnToRoad();
  survival.action(code,player);
}
for (const button of document.querySelectorAll("[data-action]")) {
  button.addEventListener("click",() => action(button.dataset.action));
}
window.addEventListener("keydown", event => {
  if (event.ctrlKey || event.altKey || event.metaKey) return;
  if (event.code==="Space" && !dialogOpen()) {
    event.preventDefault();
    if (!event.repeat) collectWin();
    return;
  }
  if (!dialogOpen() && (event.code.startsWith("Arrow") || event.code==="Home")) event.preventDefault();
  if (event.code==="Home" && !busy() && !survival.aiming) {resetCamera();return;}
  if (event.repeat) return;
  if (event.code==="KeyI" || event.code==="KeyT") {
    if (inventory.open) {
      const which=event.code==="KeyT"?"pack":"base";
      if (which==="pack" && !gear.worn) info.textContent="Find a backpack and press P to wear it.";
      else if (container!==which) drawBag(which);
      else inventory.close();
    }
    else if (!garage.open && !state.respawn) openBag(event.code==="KeyT");
    return;
  }
  if (event.code==="KeyK" && !garage.open) {removeArmor();render();return;}
  if (inventory.open) { if (event.code==="KeyP") wearPack(); return; }
  if (event.code==="KeyG") { if (garage.open) garage.close(); else openGarage(); return; }
  if (garage.open) return;
  if (event.code==="KeyR") resetCar();
  if (event.code==="Enter" && state.finished && event.target.tagName!=="BUTTON") {
    event.preventDefault();
    continueGame();
  }
  if (!busy()) {
    down.add(event.code);
    action(event.code);
  }
  highlight();
});
window.addEventListener("keyup", event => {
  if (event.code==="KeyE") cancelHold();
  down.delete(event.code);
  highlight();
});
window.addEventListener("blur",clearInput);

installCameraControls(canvas);

function approach(value,target,delta) {
  return value + Math.max(-delta,Math.min(delta,target-value));
}
function angleDelta(a,b) {
  return Math.atan2(Math.sin(a-b),Math.cos(a-b));
}

function drive(p,gas,turn,dt) {
  const car=activeCar(), limit=car.speed*course.limit;
  if (gas<0 && p.boost) { p.boost=0; p.cooldown=REFILL; }
  p.boost = Math.max(0,p.boost-dt);
  p.cooldown = Math.max(0,p.cooldown-dt);
  p.braking = gas*p.speed < 0;
  const target = p.boost ? limit+13 : gas<0 ? -8 : gas*limit;
  let acceleration = gas===0 ? 4.8 : gas<0 ? 7 : 10.6*car.accel;
  if (p.boost) acceleration = 28*car.accel;
  else if (p.braking) acceleration = 20*car.speed;
  else if (p.speed>limit) acceleration = 13;
  p.speed = approach(p.speed,target,acceleration*dt);
  p.steer = approach(p.steer,turn,dt*5.8);
  p.yaw += p.steer*p.speed*dt/(6+.029*(p.speed/car.speed)**2);
}

// The car is a rectangle. Project each trunk or rock into its local frame.
function hitScenery(p,walking=false) {
  const c=Math.cos(p.yaw), s=Math.sin(p.yaw);
  function touches(item) {
    const x=item.x-p.x, z=item.z-p.z;
    if (Math.abs(x)>6 || Math.abs(z)>6) return false;
    if (walking) return x*x+z*z<(item.r+.33)**2;
    const dx=Math.max(0,Math.abs(x*c-z*s)-1.04);
    const dz=Math.max(0,Math.abs(x*s+z*c)-2.18);
    return dx*dx+dz*dz<=item.r*item.r;
  }
  return towns.collides(p,walking) || exploration.nearby(p).obstacles.some(touches) || drawWorld.trunks.some(touches);
}

// Pointer and keyboard holds share a single target and timer. Release, pause,
// leaving range or changing targets cancels the hold before it has any effect.
const interact = document.querySelector("#interact");
const holdLabel = document.querySelector("#hold-label");
const holdBar = document.querySelector("#hold-progress");
const hold = { target:null, time:0 };
const HOLD_SECONDS=.6;
const collectButton=document.querySelector("#collect-win");
function nearbyWin() {
  return exploration.nearby(player).tokens.find(t =>
    !exploration.collected.has(t.id) && Math.hypot(t.x-player.x,t.z-player.z)<=1.85);
}
function collectWin() {
  if (busy()) return;
  const token=nearbyWin();
  if (!token) return;
  exploration.collected.add(token.id);
  profile.collected.push(token.id);
  const newlyUnlocked=awardWin();
  message(newlyUnlocked ? "+1 win · World unlocked!" : "Found +1 win");
  collectButton.hidden=true;
}
collectButton.addEventListener("click",collectWin);
function interaction() { return survival.interaction(player); }
function beginHold() {
  if (busy() || hold.target) return;
  hold.target=interaction()?.id;
  hold.time=0;
}
function cancelHold() {
  hold.target=null;
  hold.time=0;
}
function updateHold(dt) {
  if (!hold.target) return;
  const target=interaction();
  if (target?.id!==hold.target) { cancelHold();return; }
  hold.time+=dt;
  if (hold.time<HOLD_SECONDS) return;
  cancelHold();
  if (target.id==="drink") { survival.thirst=100; message("Drank lake water · Thirst restored"); }
  else {
    survival.action(target.item ? "pickup" : "KeyE",player,target.item);
  }
}
function showInteraction() {
  const target=interaction();
  interact.hidden=!target || !!state.respawn || state.finished;
  if (!target) return;
  if (holdLabel.textContent!==target.label) {
    holdLabel.textContent=target.label;
    interact.setAttribute("aria-label","Hold E to "+target.label.toLowerCase());
  }
  interact.classList.toggle("available",target.id!=="exit");
  holdBar.style.transform="scaleX("+Math.min(1,hold.time/HOLD_SECONDS)+")";
}
interact.addEventListener("pointerdown",event => {
  if (event.button!==0) return;
  event.preventDefault();
  interact.setPointerCapture(event.pointerId);
  beginHold();
});
for (const name of ["pointerup","pointercancel","lostpointercapture"]) interact.addEventListener(name,cancelHold);
interact.addEventListener("contextmenu",e=>e.preventDefault());

function visitField(p) {
  const tile=exploration.nearby(p);
  for (const flag of tile.flags) {
    if (state.spawn.id===flag.id || Math.hypot(flag.x-p.x,flag.z-p.z)>3.5) continue;
    state.spawn={ ...flag,label:"field checkpoint" };
    message("Field checkpoint saved");
  }
}

function crossGates(p,oldX,oldZ) {
  const next=state.cleared;
  if (objects.passages[next]?.(oldX,oldZ,p)) state.passedBarrier=true;
  if (objects.checkpoints[next]?.(oldX,oldZ,p)) {
    if (!state.passedBarrier) {
      message("Missed the open side · C to retry");
      return;
    }
    state.passedBarrier=false;
    markers.children[next].classList.add("saved");
    state.cleared++;
    const barrier=course.barriers[next];
    state.checkpoint=checkpointAt(barrier);
    state.spawn={...roadSpawn(state.checkpoint,-Math.sign(barrier)*2.52),
      label:"checkpoint "+state.cleared};
    message("Checkpoint "+state.cleared,.85);
  }
  if (!objects.finishLine(oldX,oldZ,p)) return;
  if (state.cleared===objects.checkpoints.length) finish();
  else message("Reach gate "+(state.cleared+1)+" first · C to retry");
}

function parkedCarAt(p) {
  const car=survival.parked;
  if (!car) return false;
  const x=p.x-car.x,z=p.z-car.z,c=Math.cos(car.yaw),s=Math.sin(car.yaw);
  return Math.abs(x*c-z*s)<1.38 && Math.abs(x*s+z*c)<2.54;
}
function walkingBlocked(p) {
  return parkedCarAt(p) || hitScenery(p,true) || objects.collision(p,true);
}
// Resolve the two axes separately so walking along a wall is still possible.
function moveWalker(p,dx,dz) {
  if (!dx && !dz) return;
  if (!walkingBlocked({x:p.x+dx,z:p.z+dz,yaw:p.yaw})) {
    p.x+=dx;p.z+=dz;
  } else if (dx && !walkingBlocked({x:p.x+dx,z:p.z,yaw:p.yaw})) p.x+=dx;
  else if (dz && !walkingBlocked({x:p.x,z:p.z+dz,yaw:p.yaw})) p.z+=dz;
}

// Substep to keep even a boosted car from tunnelling through a barrier.
function update(dt) {
  if (state.finished || state.paused || dialogOpen()) return;
  state.time+=dt;
  if (state.messageTime>0 && (state.messageTime-=dt)<=0) notice.hidden=true;
  if (state.respawn>0) {
    state.respawn=Math.max(0,state.respawn-dt);
    if (state.sinking) advanceSink(player,state.sinking,state.respawn);
    if (!state.respawn) {
      spawn(state.spawn);
      if (survival.health<=0) survival.revive();
      state.route=state.checkpoint;
      message("Respawned · "+(state.spawn.label || "Start"),1.45,true);
    }
    return;
  }
  const p=player, oldX=p.x, oldZ=p.z;
  const gas=Number(held("KeyW"))-Number(held("KeyS"));
  const turn=Number(held("KeyD"))-Number(held("KeyA"));
  cameraKeys(dt);
  survival.drain(dt);
  if (survival.parked) survival.walk(p,gas,turn,dt);
  else drive(p,gas,turn,dt);
  const dx=Math.sin(p.yaw)*p.speed*dt,dz=Math.cos(p.yaw)*p.speed*dt;
  if (survival.parked) {
    moveWalker(p,dx,dz);
    const actual=Math.hypot(p.x-oldX,p.z-oldZ);
    p.travel+=actual*Math.sign(p.speed);
    if(actual<1e-8) p.speed=0;
    survival.swimming=swimmingAt(p);
  } else {
    p.x+=dx;p.z+=dz;
    p.travel+=p.speed*dt;
    const entry=waterEntry(p);
    if (entry) {
      crash(false,entry);
      return;
    }
    if (hitScenery(p) || objects.collision(p)) {
      crash();
      return;
    }
  }
  p.cameraYaw+=angleDelta(p.yaw,p.cameraYaw)*(1-Math.exp(-6.8*dt));
  p.offset=roadOffset(p.x,p.z);
  survival.wildlife.update(p,dt,!!survival.parked);
  if (state.respawn) return;
  p.angle=Math.atan2(p.z,-p.x);
  visitField(p);
  updateHold(dt);
  if (!survival.parked && Math.abs(p.offset)<9) {
    const segment=(p.angle/STEP+384)%384;
    crossGates(p,oldX,oldZ);
    const next=course.barriers[state.cleared];
    const limit=next ? checkpointAt(next) : course.finish;
    if (segment<=limit+1) state.route=Math.max(state.checkpoint,Math.min(limit,segment));
    if (state.finished) state.route=course.finish;
  } else state.passedBarrier=false;
}

function drawCar(p) {
  const x=p.x,z=p.z;
  p.y=surfaceHeight(x,z);
  p.slopeX=(surfaceHeight(x+1,z)-surfaceHeight(x-1,z))/2;
  p.slopeZ=(surfaceHeight(x,z+1)-surfaceHeight(x,z-1))/2;
  if (state.sinking && p===player) sinkPose(p,state.sinking);
  models[profile.selected](p);
}

function render() {
  if (!models) return;
  const p=player, speed=Math.abs(p.speed)*3.6;
  const walking=!!survival.parked;
  if (!walking || !weapons[survival.weapon]) survival.aiming=false;
  cameraGuide.hidden=survival.aiming;
  const {x,y,z,yaw,pitch,focal}=cameraView(p,speed,walking);
  renderer.camera(x,y,z,yaw,pitch,focal);
  drawWorld(p.x,p.z,state.time);
  exploration.draw(p,state.time);
  water.draw(p,state.time,state.sinking);
  towns.draw(p,x,z,y);
  objects.draw();
  // Don't put the parked car between the chase camera and the runner.
  if (!walking || ![.25,.5,.75,1].some(t=>parkedCarAt({x:p.x+(x-p.x)*t,z:p.z+(z-p.z)*t}))) {
    drawCar(survival.parked || p);
  }
  survival.draw(p,state.time,yaw);
  showInteraction();
  collectButton.hidden=busy() || !nearbyWin();
  if ((walking || Math.abs(p.offset)>8) && !state.finished) drawMap(p);
  else returnRoad.hidden=true;
  progress.style.transform="scaleX("+Math.min(1,state.route/course.finish)+")";
  const fraction=p.boost ? p.boost/BURN : 1-p.cooldown/REFILL;
  charge.style.transform="scaleX("+Math.max(0,fraction)+")";
  boost.disabled=busy() || p.cooldown>0;
  boost.classList.toggle("firing",p.boost>0);
  speedometer(Math.round(speed));
  engine(walking ? 0 : speed,state.time);
}

function resize() {
  const ratio=Math.min(devicePixelRatio || 1,2,2048/Math.max(1,canvas.clientWidth));
  canvas.width=Math.max(1,Math.round(canvas.clientWidth*ratio));
  canvas.height=Math.max(1,Math.round(canvas.clientHeight*ratio));
  render();
}

function loop(now) {
  let dt=Math.max(0,Math.min(.1,(now-(previous ?? now))/1000));
  previous=now;
  while (dt>0) {
    const step=Math.min(dt,1/120);
    update(step);
    dt-=step;
  }
  render();
  frame=requestAnimationFrame(loop);
}

function syncPlayback(keepInput=false) {
  if (!keepInput) clearInput();
  cancelAnimationFrame(frame);
  previous=undefined;
  setVolume();
  if (renderer && !state.paused && !document.hidden && !dialogOpen()) frame=requestAnimationFrame(loop);
  else boost.disabled=true;
}

function start() {
  try {
    renderer=createRenderer(canvas);
    if (!renderer) throw Error("WebGL unavailable");
    selectLevel(state.level);
    resize();
    document.querySelector("#fallback").hidden=true;
  } catch (error) {
    console.error(error);
    document.querySelector("#fallback").hidden=false;
  }
}
canvas.addEventListener("webglcontextlost", event => {
  event.preventDefault();
  cancelAnimationFrame(frame);
});
canvas.addEventListener("webglcontextrestored",start);
window.addEventListener("resize",resize);
restoreProgress();
start();
