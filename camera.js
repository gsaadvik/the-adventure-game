"use strict";

// Orbit offsets are relative to the chase heading. They never steer the car
// or change the runner's heading. Aiming has its own independent sight.
const orbit={yaw:0,tilt:0,zoom:1};
const cameraPointers=new Map();
const cameraGuide=document.querySelector("#camera-guide");
function resetCamera() {
  orbit.yaw=orbit.tilt=0;
  orbit.zoom=1;
  player.cameraYaw=player.yaw;
}
function rotateCamera(dx,dy) {
  orbit.yaw=angleDelta(orbit.yaw+dx,0);
  orbit.tilt=Math.max(-.65,Math.min(1.28,orbit.tilt+dy));
}
function zoomCamera(factor) {
  orbit.zoom=Math.max(.45,Math.min(3.2,orbit.zoom*factor));
}
function cameraKeys(dt) {
  if (survival.aiming) return;
  rotateCamera((held("ArrowRight")-held("ArrowLeft"))*dt*2.25,
    (held("ArrowUp")-held("ArrowDown"))*dt*1.3);
  const amount=Number(held("Minus") || held("NumpadSubtract"))-Number(held("Equal") || held("NumpadAdd"));
  if (amount) zoomCamera(Math.exp(amount*dt));
}
function installCameraControls(canvas) {
  document.querySelector("#reset-camera").addEventListener("click",resetCamera);
  canvas.addEventListener("wheel",e=>{
    if (busy() || survival.aiming || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    zoomCamera(Math.exp(Math.max(-.32,Math.min(.32,e.deltaY*(e.deltaMode ? .06 : .0018)))));
  },{passive:false});
  function span() {
    const [a,b]=cameraPointers.values();
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
  }
  canvas.addEventListener("pointerdown",e=>{
    if (e.button!==0 || busy() || cameraPointers.size>=2) return;
    canvas.setPointerCapture(e.pointerId);
    cameraPointers.set(e.pointerId,{x:e.clientX,y:e.clientY,moved:false,aim:survival.aiming});
    if (cameraPointers.size===2) for(const p of cameraPointers.values()) p.moved=true;
  });
  canvas.addEventListener("pointermove",e=>{
    const p=cameraPointers.get(e.pointerId);
    if (!p || busy()) return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    if (!p.moved && Math.hypot(dx,dy)<3) return;
    const pinch=cameraPointers.size===2,previousSpan=pinch && span();
    p.moved=true;p.x=e.clientX;p.y=e.clientY;
    if (pinch) {
      if (!survival.aiming) zoomCamera(previousSpan/span());
      return;
    }
    const scale=1/Math.min(canvas.clientWidth,canvas.clientHeight);
    if (survival.aiming) survival.aim(dx*scale*.75,dy*scale*.75);
    else rotateCamera(dx*scale*4,-dy*scale*2.5);
  });
  canvas.addEventListener("pointerup",e=>{
    const p=cameraPointers.get(e.pointerId);
    if (p?.aim && !p.moved && survival.aiming) action("KeyJ");
    cameraPointers.delete(e.pointerId);
  });
  for (const type of ["lostpointercapture","pointercancel"]) {
    canvas.addEventListener(type,e=>cameraPointers.delete(e.pointerId));
  }
}

function cameraView(p,speed,walking) {
  const focal=Math.min(1.79,canvas.width/canvas.height*2.52);
  const ground=surfaceHeight(p.x,p.z);
  if (walking && survival.aiming) {
    const zoom=weapons[survival.weapon]>10 ? 2.6 : 1;
    return {x:p.x,y:ground+survival.eye(),z:p.z,yaw:p.yaw,pitch:survival.pitch,focal:focal*zoom};
  }
  const yaw=p.cameraYaw+orbit.yaw;
  const base=walking ? 4.8 : 7.32+speed*.003+.25*Math.sin(Math.PI*p.boost/BURN);
  const elevation=.144+orbit.tilt;
  const distance=base*orbit.zoom*Math.cos(elevation)/Math.cos(.144);
  const dx=-distance*Math.sin(yaw),dz=-distance*Math.cos(yaw);
  const x=p.x+dx,z=p.z+dz;
  const height=(walking ? survival.swimming ? 1.61 : 2.22 : 3.14)+(1.79-focal)*1.24;
  const focus=ground+(height-base*Math.tan(.144))*Math.min(1,.45+orbit.zoom*.55);
  const behind=surfaceHeight(x,z);
  let y=focus+distance*Math.tan(elevation)+Math.max(-.24*distance,Math.min(.24*distance,behind-ground));
  // Keep the line from the eye to the feet above every intervening ridge,
  // including when the camera faces uphill or is zoomed far out.
  const count=Math.ceil(distance/.65);
  for(let i=1;i<=count;i++) {
    const t=i/count;
    const floor=surfaceHeight(p.x+t*dx,p.z+t*dz);
    y=Math.max(y,ground+(floor-ground)/t+.38,floor+.46);
  }
  return {x,y,z,yaw,pitch:Math.atan2(y-focus,distance),focal};
}
