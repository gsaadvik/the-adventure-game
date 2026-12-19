"use strict";

function addPine(m, x, y, z, height, random) {
  const r = height * (.18+random()*.08);
  const lean = random()*3;
  if (y === 0) m.disc(x+.6, .012, z+.35, r*1.24, r*.83, course.hills, 8);
  m.box(x, y + height*.16, z, r*.26, height*.52, r*.26, 0x63442e);
  const shades = course.trees[random() < .58 ? 0 : 1];
  for (let j = 0; j < 3; j++) {
    const q = r * (1 - j*.19), base = y + (.16 + j*.20)*height;
    const tip = [x, base + height*.44, z];
    const pt = a => [x + q*Math.cos(a), base, z + q*Math.sin(a)];
    for (let i=0; i<7; i++) {
      const a = lean + i*TAU/7;
      m.tri(pt(a), pt(a+TAU/7), tip, shades[j], .93 - .22*Math.cos(a+.1) - .13*Math.sin(a));
      m.tri(pt(a), pt(a+TAU/7), [x,base-.1,z], course.trees[0][0]);
    }
  }
  return r;
}
function createWorld(renderer) {
  const trunks = [];
  let seed = 430 + course.finish - 84;
  function rand(min = 0, max = 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return min + (max-min) * seed / 4294967296;
  }
  const ground = new Mesh(), ranges = new Mesh(), clouds = new Mesh();
  const green = course.grass;
  const pick = colors => colors[Math.floor(rand(0, colors.length))];

  function mountain(angle, dist, height, width) {
    const x = Math.sin(angle)*dist, z = Math.cos(angle)*dist;
    const peak = [x + rand(-.2,.2)*width, height, z];
    const count = 12;
    const ridges = [];
    for (let i=0; i<count; i++) {
      const a = TAU*i/count;
      const r = width * rand(.7,1.24);
      const foot = [x+r*Math.sin(a), -14, z+r*Math.cos(a)];
      const mid = rand(.44,.76);
      const snow = [peak[0]+(foot[0]-peak[0])*(1-mid), height*mid, z+(foot[2]-z)*(1-mid)];
      ridges.push({foot,snow});
    }
    for (let i=0; i<count; i++) {
      const p = ridges[i], q = ridges[(i+1)%count];
      const lit = Math.sin(TAU*(i+.5)/count) < -.12;
      const ice = lit ? 0xfffdf2 : 0xb6daf9;
      const stone = lit ? 0x709ace : 0x4769a2;
      const shade = rand(.88,1.04);
      const drop = rand(.13,.29);
      const notch = [(p.snow[0]+q.snow[0])*.5 + (peak[0]-p.snow[0])*drop,
        (p.snow[1]+q.snow[1])*.5 + height*drop*.46,
        (p.snow[2]+q.snow[2])*.5 + (peak[2]-p.snow[2])*drop];
      ranges.tri(peak,p.snow,notch,ice,shade);
      ranges.tri(peak,notch,q.snow,ice,shade+.045);
      ranges.tri(p.snow,notch,p.foot,stone,shade+.12);
      ranges.tri(p.foot,notch,q.foot,stone,shade);
      ranges.tri(q.foot,notch,q.snow,stone,shade-.08);
    }
  }

  for (let i=0; i<27; i++) {
    mountain(i * TAU/27, rand(375,475), rand(66,137), rand(85,178));
  }
  mountain(-.37, 425, 116, 130);
  mountain(.19, 403, 82, 120);
  for (let i=0; i<20; i++) {
    const a = TAU*i/20;
    const x = Math.sin(a)*570, z = Math.cos(a)*570, y = rand(91,213);
    const s = rand(14,31);
    for (let j=-2; j<=2; j++) {
      const h = (3-Math.abs(j))*s*rand(.44,.86);
      const px=x+j*s*Math.cos(a), pz=z-j*s*Math.sin(a);
      const edge = (k,v,r) => [px+r*Math.cos(k),y+v,pz+r*Math.sin(k)];
      for (let k=0; k<8; k++) {
        const t=k*TAU/8, u=(k+1)*TAU/8;
        const low=edge(t,0,s*.85), next=edge(u,0,s*.85);
        const top=edge(t,.65*h,s*.74), other=edge(u,.65*h,s*.74);
        clouds.tri(low,next,[px,y-.1*h,pz],0xd2e6fc);
        clouds.quad(low,next,other,top,0xfffdf5);
        clouds.tri(top,other,[px,y+h,pz],0xffffff);
      }
    }
  }

  // Lake, sunlight on the water and an irregular band of hills beyond the road.
  ground.disc(0,-.32,0,188,188,course.water,96);
  for (let i=0; i<950; i++) {
    const a = rand(0,TAU), r = rand(20,radiusAt(a)-12);
    ground.disc(-Math.cos(a)*r,-.30,Math.sin(a)*r,rand(.5,4),rand(.06,.3),
      pick([0x92e8ed,0x38cedf,0x62dbe6]),5);
  }

  // Signs face oncoming drivers. Build the chevron directly on the sign face.
  function sign(m, a) {
    const [x,,z] = onRoad(a,-6.65);
    const yaw = bearingAt(a);
    const turn = Math.sign(bearingAt(a+.06) - bearingAt(a-.06));
    const p = (dx,dy) => [x+turn*dx*Math.cos(yaw)-.09*Math.sin(yaw), 1.82+dy, z-turn*dx*Math.sin(yaw)-.09*Math.cos(yaw)];
    m.box(x,.92,z,.104,1.83,.104,0xa2adad,yaw);
    m.box(x,1.82,z,1.11,1.35,.12,0x24273a,yaw);
    m.box(x-.06*Math.sin(yaw),1.82,z-.06*Math.cos(yaw),1.01,1.25,.04,0xffc732,yaw);
    for (const dir of [-1,1]) {
      m.quad(p(-.36,dir*.52),p(.015,dir*.52),p(.39,0),p(.01,0),0x202336);
    }
  }

  // Split the detailed roadside into chunks so distant trees need no draw call.
  const chunks = [];
  const count = 384, step = STEP;
  let detail;
  for (let i=0; i<count; i++) {
    const a = i*step, b = (i+1)*step;
    if (i % 12 === 0) detail = new Mesh();
    const point = onRoad;
    function strip(l,r,y0,y1,color,mesh = ground) {
      mesh.quad(point(a,l,y0), point(a,r,y1), point(b,r,y1), point(b,l,y0), color);
    }
    if (course.meadow) {
      // Continuous turf down to the water. No asphalt, shoulders or center line.
      strip(-11,-5.79,-.07,0,green[1]);
      strip(-5.79,10,0,0,green[1]);
    } else {
      strip(-5.3,5.3,0,0,0x505567);
      if (i % 3 === 0) strip(-.095,.095,.009,.009,0xfffbe6);
      for (const side of [-1,1]) {
        strip(5.03*side,5.21*side,.009,.009,0xfffbe6);
        strip(5.3*side,5.79*side,0,0,course === courses[2] ? 0xc0cfdb : 0xd3bd8d);
      }
      strip(-11,-5.79,-.07,0,pick(green));
      strip(5.79,10,0,0,pick(green));
    }
    strip(10,11,0,-.43,0xd8ca8f);

    // Leave wide gaps for driving out into the meadows and shallows.
    if ((i%8===0 || i%8===2) && i>=8 && i<377) {
      const [x,,z] = point(a,-rand(10.5,13.5),0);
      const height = rand(4.4,10);
      const r=addPine(detail,x,surfaceHeight(x,z),z,height,rand);
      trunks.push({x,z,r});
    }
    if (i%41===23 || i%41===26) {
      const [x,,z] = point(a,9,0);
      const height = rand(4.6,7.3);
      const r=addPine(detail,x,0,z,height,rand);
      trunks.push({x,z,r});
    }

    if (course.signs.includes(i)) sign(detail,a);
    if (!course.meadow && i>=15 && i<380 && i%10===5) {
      const [x,,z] = point(a,-5.95,0);
      const yaw = bearingAt(a);
      detail.box(x,.44,z,.17,.88,.17,0xf8f6d7,yaw);
      detail.box(x,.7,z,.18,.22,.18,0x242a34,yaw);
      detail.box(x,.7,z,.125,.11,.20,0xff8417,yaw);
    }

    // Tufts, flecks of gravel and small alpine flowers.
    for (let j=0; j<16; j++) {
      const t=rand(a,b);
      const offset=course.meadow ? rand(-10,9.5) : rand()<.5 ? rand(-10,-6.05) : rand(6,9.5);
      const [x,,z] = point(t,offset,0);
      const h=rand(.09,.26);
      if (course.meadow && j%4===0) {
        detail.disc(x,.004,z,.25+rand()*.42,.12+rand()*.25,pick([0x83be40,0x90c949]),6);
      }
      detail.tri([x-.12,0,z],[x+.12,0,z],[x-.09,h,z+.1],pick([course.hills,green[0],green[2]]));
      if (rand()<.15) detail.box(x-.05,h,z+.07,.105,.083,.1,rand()<.6 ? 0xffcf23 : 0xfffaf0);
    }
    if (i%12 === 11) {
      chunks.push({ center: onRoad(a-step*5.5), model: renderer.upload(detail) });
    }
  }
  const terrain = renderer.upload(ground);
  const peaks = renderer.upload(ranges);
  const sky = renderer.upload(clouds);
  function drawWorld(x,z,time) {
    // The far skyline follows the camera outside the lake basin.
    const factor = Math.max(0,1-115/Math.max(1,Math.hypot(x,z)));
    renderer.draw(sky,x*factor,0,z*factor,time*.0015,.04);
    renderer.draw(peaks,x*factor,0,z*factor,0,.44);
    renderer.draw(terrain);
    for (const chunk of chunks) {
      const [u,,v] = chunk.center;
      if ((x-u)**2 + (z-v)**2 < 155**2) renderer.draw(chunk.model);
    }
  }
  drawWorld.trunks = trunks;
  return drawWorld;
}
