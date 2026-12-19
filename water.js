"use strict";

const SINK_SECONDS=1.6;

// Use the same shoreline for tires and swimmers. Check the leading axle too,
// so a car can't hang out over the lake with its front wheels on the water.
function waterEntry(p) {
  const direction=p.speed<0 ? -1 : 1;
  const dx=direction*Math.sin(p.yaw),dz=direction*Math.cos(p.yaw);
  const axle={x:p.x+1.48*dx,z:p.z+1.48*dz};
  if (!swimmingAt(axle) && !swimmingAt(p)) return null;
  return {x:p.x,z:p.z,y:surfaceHeight(p.x,p.z),dx,dz,t:0};
}

function advanceSink(p,entry,remaining) {
  entry.t=1-remaining/SINK_SECONDS;
  const glide=2.75*(1-(1-entry.t)**4);
  p.x=entry.x+glide*entry.dx;
  p.z=entry.z+glide*entry.dz;
  p.offset=roadOffset(p.x,p.z);
}

// Tilt the leading axle down and submerge the body while the camera stays
// above the lake. The regular crash timer handles the return to dry land.
function sinkPose(p,entry) {
  const t=entry.t, tilt=.39*Math.sin(Math.PI*t);
  p.y=entry.y-.32*t-2.55*t*t;
  p.slopeX=-tilt*entry.dx;
  p.slopeZ=-tilt*entry.dz;
}

// Faceted bodies point down local +Z. The tail swings about its own joint.
function swimmerModel(renderer,shark) {
  const body=new Mesh(), tail=new Mesh();
  const back=shark ? 0x325775 : 0xf76125;
  const flank=shark ? 0x739cba : 0xffb52c;
  const belly=shark ? 0xd1edf4 : 0xffefb1;
  const length=shark ? 3.55 : 1.06, width=shark ? .59 : .23;
  const section=(z,w,h)=>[
    [0,h*width,z*length],[w*width,.19*h*width,z*length],
    [w*.74*width,-.52*h*width,z*length],[0,-.72*h*width,z*length],
    [-w*.74*width,-.52*h*width,z*length],[-w*width,.19*h*width,z*length]
  ];
  const rings=[section(-.48,.16,.26),section(-.17,.82,.9),section(.19,1,1),section(.43,.6,.62),section(.56,0,.04)];
  for(let i=1;i<rings.length;i++) for(let k=0;k<6;k++) {
    const j=(k+1)%6;
    body.quad(rings[i-1][k],rings[i-1][j],rings[i][j],rings[i][k],
      [back,flank,belly,belly,flank,back][k],k<3?1.12:1);
  }
  for(const s of [-1,1]) {
    body.tri([s*.13*width,.54*width,-.19*length],[0,(shark?2.36:1.5)*width,-.11*length],
      [s*.13*width,.82*width,.11*length],back,s===1?1.25:1);
    body.tri([s*.74*width,.18*width,.20*length],[s*2.12*width,.15*width,-.17*length],
      [s*.78*width,.12*width,-.06*length],flank);
    body.box(s*.75*width,.41*width,.32*length,width*.2,width*.26,width*.24,0x111c37);
    if (shark) for(let g=0;g<3;g++) body.box(s*.99*width,.13,.36+g*.095,.04,.21,.044,0x32465a);
    tail.tri([s*.085*width,-.36*width,0],[0,1.3*width,-.20*length],
      [s*.085*width,.34*width,0],back);
    tail.tri([s*.085*width,.34*width,0],[0,-.9*width,-.16*length],
      [s*.085*width,-.36*width,0],flank);
  }
  return {body:renderer.upload(body),tail:renderer.upload(tail),length};
}

function createWater(renderer) {
  const shark=swimmerModel(renderer,true), fish=swimmerModel(renderer,false);
  const wake=new Mesh(),splash=new Mesh();
  for(const side of [-1,1]) {
    for(let j=0;j<5;j++) wake.disc(side*(.45+j*.094),0,.13-.25*j,.063,.13,0xc4f8ff,6);
  }
  for(let i=0;i<20;i++) {
    const a=TAU*i/20;
    splash.disc(Math.cos(a)*1.55,0,Math.sin(a)*1.55,.16,.12,0xdcfdff,6);
  }
  const foam=renderer.upload(wake),ripples=renderer.upload(splash);

  function swim(model,x,z,level,yaw,phase) {
    const big=model===shark;
    const leap=big ? 0 : .36*Math.max(0,Math.sin(phase*.22)-.82)/.18;
    const y=level+(big ? -.09 : -.038)+.04*Math.sin(phase)+leap;
    const joint=.48*model.length;
    renderer.draw(model.body,x,y,z,yaw);
    renderer.draw(model.tail,x-joint*Math.sin(yaw),y,z-joint*Math.cos(yaw),yaw+.52*Math.sin(phase));
    if (big) renderer.draw(foam,x,level+.036,z,yaw);
  }

  function school(p,time,x,z,y,phase,r) {
    if ((p.x-x)**2+(p.z-z)**2>72**2) return;
    for(let i=0;i<5;i++) {
      const a=phase+time*.55+i*.4, radius=r+.65*(i%2);
      swim(fish,x+radius*Math.sin(a),z+radius*Math.cos(a),y,a+Math.PI/2,time*6+phase+i*1.83);
    }
  }

  function draw(p,time,sinking) {
    // Follow the winding shore with a generous buffer, including on bends.
    if (p.offset> -80) {
      for(let i=0;i<28;i++) {
        const a=i*TAU/28;
        const [x,,z]=onRoad(a,19);
        school(p,time,x,z,-.32,a*11,3.3);
      }
      for(let i=0;i<12;i++) {
        const a=time*.024+i*TAU/12+.06;
        const offset=26+6*Math.sin(4*a+i);
        const [x,,z]=onRoad(a,offset);
        if ((p.x-x)**2+(p.z-z)**2>118**2) continue;
        const [u,,v]=onRoad(a+.002,26+6*Math.sin(4*(a+.002)+i));
        swim(shark,x,z,-.32,Math.atan2(u-x,v-z),time*4+i);
      }
      for(let i=0;i<4;i++) {
        const a=i*TAU/4+time*.056,r=24+i*15;
        swim(shark,Math.sin(a)*r,Math.cos(a)*r,-.32,a+Math.PI/2,time*4+i);
      }
    }
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) {
      const pond=pondAt(p.x+i*128,p.z+j*128);
      if (pond) school(p,time,pond.x,pond.z,2.78,pond.x,pond.r*.54);
    }
    if (sinking) renderer.draw(ripples,p.x,surfaceHeight(p.x,p.z)+.04,p.z,time*.9);
  }
  return {draw};
}
