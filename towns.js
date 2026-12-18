"use strict";

// A district repeats on the world grid. A stable offset, building palette
// and loot layout give each settlement a persistent identity.
function cityAt(x,z) {
  const i=Math.round((x+248)/512), j=Math.round((z-52)/512);
  const hash=(Math.imul(i,73856093)^Math.imul(j,19349663))>>>0;
  const cx=-248+i*512+Math.round(9*Math.sin(hash)), cz=52+j*512+Math.round(11*Math.sin(hash*3));
  return {x:cx,z:cz,d:Math.max(Math.abs(x-cx),Math.abs(z-cz)),i,j,hash,id:i+":"+j};
}

function pondAt(x,z) {
  const i=Math.round((x+200)/128), j=Math.round((z+34)/128);
  const px=i*128-200+10*Math.sin(i*17+j*13), pz=j*128-34+11*Math.sin(i*9+j*21);
  if (cityAt(px,pz).d<78 || roadOffset(px,pz)>-33) return null;
  return {x:px,z:pz,r:12+2*Math.sin(i*3+j),d:Math.hypot(x-px,z-pz)};
}

function drinkingWater(p) {
  if (roadOffset(p.x,p.z)>9.2) return true;
  const lake=pondAt(p.x,p.z);
  return lake && lake.d<=lake.r+2.3;
}

// One set of top surfaces for the renderer, tires, walking and pickups.
const TOWN_Y=3;
const depotSites=Array.from({length:6},(_,i)=>({
  x:(1-i%3)*28,z:(i<3?-1:1)*19.5,dir:i<3?-1:1
}));
const townSlabs=[
  [0,0,96,94,.007,0xb29f78], [0,0,96,13,.023,0x736c6c],
  ...[-1,1].flatMap(side=>[[side*14,0,8,94,.027,0x736c6c],[0,side*34,96,9,.0255,0x736c6c]]),
  ...depotSites.map(({x,z})=>[x,z,19,15,.037,0x8d8274])
];
function townHeight(x,z) {
  let top=0;
  for(const [u,v,w,d,h] of townSlabs) {
    if(Math.abs(x-u)<=w/2 && Math.abs(z-v)<=d/2) top=Math.max(top,h);
  }
  return TOWN_Y+top;
}

function createTowns(renderer) {
  const dark=0x253045, rust=0x99462e, wood=0x95623c;
  const ground=new Mesh(), details=new Mesh(), solids=[], buildings=[];
  const loot=["nova rifle","armor","supply crate","sun blade","backpack","medkit"];
  const wallColors=[0xcf8b5a,0xabb9a1,0xae6253,0xf0c587,0x858984,0x7aaba4];
  function solid(m,x,z,w,d,h,color) {
    m.box(x,h/2,z,w,h,d,color);
    solids.push({x,z,w:w/2,d:d/2});
  }
  for(const [x,z,w,d,top,color] of townSlabs) ground.box(x,top-.025,z,w,.05,d,color);
  for(let i=-45;i<46;i+=7) ground.box(i,.034,0,3,.012,.21,0xf0d183);
  for(const [i,{x,z,dir}] of depotSites.entries()){
    const start=solids.length;
    const color=wallColors[i];
    const room=new Mesh();
    // Roof, floor, wide open central door, boarded glass and shelving.
    room.box(x,5.94,z,20,.44,16,i%2 ? 0x496270 : rust);
    room.box(x,6.35,z,19,.45,14,i%2 ? 0x557985 : 0xad583b);
    for(const side of [-1,1]){
      solid(room,x+side*9,z,.5,14,5.85,color);
      solid(room,x+side*6.3,z-dir*7,5.9,.5,5.85,color);
      room.box(x+side*6.3,2.65,z-dir*7.3,3.7,2,.18,dark);
      for(const y of [2.3,3]) room.box(x+side*6.3,y,z-dir*7.45,4.1,.31,.13,wood);
      for(const y of [1,2.35,3.7]) room.box(x+side*8.45,y,z,1,.18,9,dark);
    }
    solid(room,x,z+dir*7,18,.5,5.85,color);
    room.box(x,5.02,z-dir*7,7,1.66,.55,color);
    room.box(x,5.01,z-dir*7.36,6.4,1.49,.2,dark);
    // Weathered stock numbers on the depot lintels.
    const glyphs=[[2,6,2,2,7],[7,1,7,4,7],[7,1,7,1,7],[5,5,7,1,1],[7,4,7,1,7],[7,4,7,5,7]];
    glyphs[i].forEach((bits,k)=>{
      for(let n=0;n<3;n++) if (bits & 4>>n)
        room.box(x+dir*(n-1)*.22,5.01+(2-k)*.22,z-dir*7.51,.23,.23,.08,0xffe497);
    });
    for (let j=0;j<3;j++) {
      solid(room,x-6.3+j*1.48,z+dir*5.5,1.4,1.3,1.22,wood);
    }
    buildings.push({x,z,parts:solids.slice(start),model:renderer.upload(room)});
  }
  // A rusted water tower and an abandoned row of high-rise shells.
  for(const x of [-1,1])for(const z of [-1,1]) {
    solid(details,40+x*2.3,37+z*2.3,.53,.53,13,0x48404a);
  }
  details.box(40,13,37,8,.5,8,0x383849);
  details.box(40,16,37,6.6,6,6.6,rust);
  for(const y of [14,17.9,19]) details.box(40,y,37,6.8,.26,6.8,0x473c42);
  details.box(40,19.5,37,7.5,.7,7.5,dark);
  for (const x of [-36,-20,-4,15,31]) {
    const block=new Mesh();
    const h=11+4*(Math.round(x+37)%4);
    solid(block,x,-41,11,8,h,0x8c8281);
    block.box(x,h,-41,11.7,.45,8.7,dark);
    for(let y=3;y<h-1;y+=3.4) for (const d of [-3,0,3]) {
      for(const side of [-1,1]) block.box(x+d,y,-41+side*4.02,1.7,1.9,.14,dark);
    }
    buildings.push({parts:solids.slice(-1),model:renderer.upload(block)});
  }
  const base=renderer.upload(ground), tower=renderer.upload(details);
  const sign=document.querySelector("#landmark");
  function drops(city) {
    return depotSites.map((room,i) => ({
      id:"city/"+state.level+"/"+city.id+"/"+i,
      kind:loot[(i+city.hash%6)%6],
      x:city.x+room.x,z:city.z+room.z-room.dir*2.2,rare:true
    }));
  }
  function collides(p,walking) {
    const city=cityAt(p.x,p.z);
    if (city.d>51) return false;
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
    const a=walking ? .32 : Math.abs(c)*1.03+Math.abs(s)*2.15;
    const b=walking ? .32 : Math.abs(c)*2.15+Math.abs(s)*1.03;
    const x=p.x-city.x,z=p.z-city.z;
    return solids.some(o=>Math.abs(x-o.x)<o.w+a && Math.abs(z-o.z)<o.d+b);
  }
  // Cut away only buildings that actually intersect the chase camera line.
  // This also handles the camera crossing a corner or backing into a tower.
  function obstructs(o,x,z,dx,dz) {
    let near=0,far=1;
    for(const [a,b,r] of [[o.x-x,dx,o.w+.26],[o.z-z,dz,o.d+.26]]) {
      if(Math.abs(b)<1e-6) { if(Math.abs(a)>r) return false; continue; }
      near=Math.max(near,a/b-r/Math.abs(b));
      far=Math.min(far,a/b+r/Math.abs(b));
    }
    return near<=far;
  }
  function draw(p,eyeX,eyeZ,eyeY) {
    const current=cityAt(p.x,p.z);
    const dx=current.x-p.x,dz=current.z-p.z;
    const dist=Math.round(Math.hypot(dx,dz));
    const angle=angleDelta(Math.atan2(dx,dz),p.yaw);
    const dirs=["↑","↗","→","↘","↓","↙","←","↖"];
    const name=current.hash ? "Outpost "+(current.hash%900+100) : "Pine Hollow";
    sign.textContent=(current.d<48 ? "" : dirs[(Math.round(angle*4/Math.PI)+8)%8]+" ")+name+(current.d<48 ? " · Abandoned" : " · "+dist+" m");
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){
      const city=cityAt(current.x+i*512,current.z+j*512);
      if (Math.hypot(city.x-p.x,city.z-p.z)>430) continue;
      renderer.draw(base,city.x,TOWN_Y,city.z);
      renderer.draw(tower,city.x,TOWN_Y,city.z);
      for(const building of buildings) {
        if (eyeY>TOWN_Y+5.55 && Math.abs(p.x-city.x-building.x)<10 && Math.abs(p.z-city.z-building.z)<8) continue;
        if (city.d<78 && building.parts.some(o=>obstructs(o,p.x-city.x,p.z-city.z,eyeX-p.x,eyeZ-p.z))) continue;
        renderer.draw(building.model,city.x,TOWN_Y,city.z);
      }
    }
  }
  return {draw,collides,drops};
}

// Shorelines allow drinking from the bank. Only open water changes the gait.
function swimmingAt(p) {
  const pond=pondAt(p.x,p.z);
  return roadOffset(p.x,p.z)>10.8 || !!(pond && pond.d<pond.r-.15);
}
