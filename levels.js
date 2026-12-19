"use strict";

const TAU = 2 * Math.PI;
const STEP = TAU / 384;
// Distances along the course are expressed in road segments. Negative numbers
// in the barrier list block the left lane, positive numbers the right.
const courses = [
  { name:"Alpine Lake", bends:[148,14,6,5], limit:22, finish:84,
    meadow:true, barriers:[-9,31,-51,70], signs:[],
    grass:[0x93c847,0x8ac444,0x9bce49,0x82bf47], hills:0x60ad54, water:0x31bdd7,
    trees:[[0x175649,0x197451,0x329351],[0x1b6050,0x26875a,0x53a949]] },
  { name:"Amber Ridge", bends:[152,-16,-8,5], limit:26, finish:128,
    barriers:[12,-31,49,-65,-80,98,-114], signs:[4,8,12,32,36,40,95,99],
    grass:[0xf7c563,0xeeb454,0xfac966,0xe9a848], hills:0xc97b3c, water:0x5992b6,
    trees:[[0x9e361e,0xde5421,0xff9121],[0x96412a,0xe38924,0xfbb631]] },
  { name:"Frost Pass", bends:[154,9,7,8], limit:30, finish:176,
    barriers:[-10,25,-40,56,69,-82,95,-109,122,-136,150,-163], signs:[4,8,12,41,45,49,86,90,94,139,143],
    grass:[0xcfe7fa,0xdbeffe,0xf3f9ff,0xe2f1ff], hills:0xafcfe8, water:0x76d4ee,
    trees:[[0x164967,0x337392,0xd2f6ff],[0x1f526a,0x4a8fa8,0xe8faff]] },
  { name:"Rose Valley", bends:[158,-13,6,7], limit:31, finish:201,
    barriers:[12,-28,43,-59,73,87,-101,117,-132,146,-161,-175,189], signs:[7,11,15,63,67,71,111,115,119,166,170],
    grass:[0x83cc79,0x8dd789,0xa2dd8a,0x92cb78], hills:0x5bad82, water:0x51ceda,
    trees:[[0x912855,0xe4678d,0xffbad4],[0xb53771,0xee7196,0xffccb7]] },
  { name:"Dusk Pines", bends:[164,13,-8,7], limit:32, finish:234,
    barriers:[-12,30,-45,60,-74,-88,101,-115,130,145,-160,174,-188,202,-218], signs:[5,9,13,39,43,47,92,96,100,158,162,166],
    grass:[0x5890a4,0x558799,0x6097a3,0x568096], hills:0x455589, water:0x4b67a3,
    trees:[[0x252b65,0x334a83,0x7162ba],[0x1f2754,0x345086,0x4381a5]] }
];

let course = courses[0];
// Save after the rear bumper has cleared the obstacle, with room for the
// chase camera between the new spawn point and the barrier behind it.
function checkpointAt(barrier) { return Math.abs(barrier)+4; }

function radiusAt(a) {
  const [r,u,v,n] = course.bends;
  return r + u*Math.cos(3*a) + v*Math.cos(n*a);
}

function bearingAt(a) {
  const [,u,v,n] = course.bends;
  const slope = -3*u*Math.sin(3*a) - n*v*Math.sin(n*a);
  return a - Math.atan2(slope, radiusAt(a));
}

function onRoad(a, offset = 0, height = 0) {
  const radius = radiusAt(a) - offset;
  return [-Math.cos(a) * radius, height, Math.sin(a) * radius];
}

function createCourseObjects(renderer) {
  const hazards = [], blocks = [];
  // A gate only counts when the car actually crosses between its endpoints.
  function gate(segment,halfWidth,blockedSide=0) {
    const angle = segment*STEP;
    const [x,,z] = onRoad(angle);
    const yaw = bearingAt(angle), c = Math.cos(yaw), s = Math.sin(yaw);
    return (fromX,fromZ,p) => {
      const start = (fromX-x)*s+(fromZ-z)*c;
      const end = (p.x-x)*s+(p.z-z)*c;
      if (start>=0 || end<0 || p.speed<=0) return false;
      const t = -start/(end-start);
      const side = (fromX-x+(p.x-fromX)*t)*c-(fromZ-z+(p.z-fromZ)*t)*s;
      return Math.abs(side)<=halfWidth && blockedSide*side<=0;
    };
  }
  // Require a forward pass through the gap beside each striped barrier
  // before the corresponding timing line can count.
  const passages=course.barriers.map(b=>gate(Math.abs(b),5.25,Math.sign(b)));
  const checkpoints = course.barriers.map(b => gate(checkpointAt(b),4.95));
  const finishLine = gate(course.finish,5.27);
  function add(segment,lane,halfWidth,halfDepth) {
    const angle = segment * STEP;
    const [x,,z] = onRoad(angle,lane);
    const yaw = bearingAt(angle);
    const object = { x,z,yaw,halfWidth,halfDepth };
    hazards.push(object);
    return object;
  }
  for (const segment of course.barriers) {
    blocks.push(add(Math.abs(segment),Math.sign(segment)*2.65,2.12,.38));
  }
  for (const segment of course.signs) add(segment,-6.65,.54,.08);
  if (!course.meadow) for (let i=15; i<380; i+=10) add(i,-5.95,.09,.1);

  const block = new Mesh();
  const ink = 0x202333, orange = 0xff5d18;
  block.box(0,.72,0,4.24,.87,.34,ink);
  block.box(0,.72,0,4.12,.74,.37,orange);
  for (let i=0; i<6; i++) {
    const x = -2.04+i*.69;
    for (const z of [-.19,.19]) {
      block.quad([x,.36,z],[x+.34,.36,z],[x+.67,1.08,z],[x+.33,1.08,z],0xfff9d9);
    }
  }
  for (const s of [-1,1]) {
    block.box(s*1.72,.1,0,.51,.2,.76,ink);
    block.box(s*1.72,.68,0,.19,1.32,.31,ink);
    block.box(s*1.72,1.33,0,.29,.26,.27,orange);
    block.box(s*1.72,1.38,0,.22,.18,.28,0xffdb45);
  }
  const barrier = renderer.upload(block);
  // The active gate marks the next destination across the meadow. Its
  // banners are timing guides, so the driver can pass through them safely.
  const lines=new Mesh(), banners=new Mesh();
  for (const side of [-1,1]) {
    lines.box(0,.014,side*.17,9.9,.012,.115,0x52f4f2);
    const x=5.1*side;
    banners.box(x,1.85,0,.13,3.7,.13,ink);
    banners.box(x,2.45,0,.73,2.8,.12,0x067f96);
    banners.box(x,3.87,0,.73,.2,.14,0x77ffff);
    for (let j=0;j<3;j++) {
      const y=1.5+j*.78;
      banners.quad([x-.36,y-.21,-.08],[x+.36,y+.04,-.08],
        [x+.36,y+.39,-.08],[x-.36,y+.14,-.08],0x8cfff5);
    }
  }
  const timing=renderer.upload(lines), active=renderer.upload(banners);
  const destinations=course.barriers.map(b=>{
    const a=checkpointAt(b)*STEP;
    const [x,,z]=onRoad(a);
    return {x,z,yaw:bearingAt(a)};
  });
  const line = new Mesh();
  for (const s of [-1,1]) {
    line.box(s*5.5,2.7,0,.32,5.4,.32,ink);
    line.box(s*5.5,1.1,0,.44,2.2,.44,orange);
    add(course.finish,s*5.5,.22,.22).finish=true;
  }
  line.box(0,5.05,0,11.4,1.31,.32,ink);
  for (let i=0; i<28; i++) for (let j=0; j<3; j++) {
    const color = (i+j)%2 ? 0xfff9e9 : ink;
    line.box((i-13.5)*.4,4.65+j*.4,0,.4,.4,.35,color);
    line.box((i-13.5)*.38,.008,(j-1)*.38,.38,.018,.38,color);
  }
  const flag = renderer.upload(line);
  const [fx,,fz] = onRoad(course.finish*STEP);
  const target=document.querySelector("#race-target");
  const finishVisible=()=>!course.meadow || state.cleared===checkpoints.length;
  function draw() {
    for (const [i,{x,z,yaw}] of destinations.entries()) {
      if (!course.meadow || i===state.cleared) renderer.draw(timing,x,0,z,yaw);
      if (i===state.cleared) renderer.draw(active,x,0,z,yaw);
    }
    for (const b of blocks) renderer.draw(barrier,b.x,0,b.z,b.yaw);
    if (finishVisible()) renderer.draw(flag,fx,0,fz,bearingAt(course.finish*STEP));
    target.hidden=!course.meadow || !!survival.parked || state.finished || !!state.respawn || Math.abs(player.offset)>12;
    if (!target.hidden) {
      const dest=destinations[state.cleared];
      const dx=(dest?.x ?? fx)-player.x, dz=(dest?.z ?? fz)-player.z;
      const angle=angleDelta(Math.atan2(dx,dz),player.yaw);
      const arrow="↑↗→↘↓↙←↖"[(8+Math.round(angle*4/Math.PI))%8];
      const label=dest ? "Gate "+(state.cleared+1)+"/"+checkpoints.length : "Finish";
      target.textContent=arrow+" "+label+" · "+Math.round(Math.hypot(dx,dz))+" m";
    }
  }

  // Separating axes of the car and obstacle. Testing both orientations catches
  // corner impacts without treating a diagonal near miss as a collision.
  function collision(p,walking=false) {
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
    for (const h of hazards) {
      if (h.finish && !finishVisible()) continue;
      const x = h.x-p.x, z = h.z-p.z;
      if (x*x + z*z > 25) continue;
      if (walking) {
        const u=x*Math.cos(h.yaw)-z*Math.sin(h.yaw), v=x*Math.sin(h.yaw)+z*Math.cos(h.yaw);
        if (Math.abs(u)<h.halfWidth+.3 && Math.abs(v)<h.halfDepth+.3) return true;
        continue;
      }
      const a = Math.abs(Math.sin(p.yaw-h.yaw)), b = Math.abs(Math.cos(p.yaw-h.yaw));
      if (Math.abs(x*c-z*s) > 1+h.halfWidth*b+h.halfDepth*a) continue;
      if (Math.abs(x*s+z*c) > 2.12+h.halfWidth*a+h.halfDepth*b) continue;
      const cos = Math.cos(h.yaw), sin = Math.sin(h.yaw);
      if (Math.abs(x*cos-z*sin) > h.halfWidth+b+2.12*a) continue;
      if (Math.abs(x*sin+z*cos) <= h.halfDepth+a+2.12*b) return true;
    }
    return false;
  }
  return { draw,collision,passages,checkpoints,finishLine };
}
