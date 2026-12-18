"use strict";

function roadOffset(x,z) {
  return radiusAt(Math.atan2(z,-x))-Math.hypot(x,z);
}

// Every chunk samples the same height field on a shared grid. The ring road
// stays flat. Beyond its verges the hills continue as far as the player drives.
const TILE = 64, GRID = 4;
function groundSample(x,z) {
  const outward = -roadOffset(x,z);
  if (outward < -4) return -.65;
  const t = Math.max(0,Math.min(1,(outward-12)/54));
  let normal=-.07+t*t*(3-2*t)*(6+3.5*Math.sin(x/30)+3.2*Math.cos(z/26)+2.4*Math.sin((x-z)/19));
  const city=cityAt(x,z);
  if (city.d<73) {
    const blend=Math.min(1,(73-city.d)/20);
    normal+=(TOWN_Y-normal)*blend*blend*(3-2*blend);
  }
  const lake=pondAt(x,z);
  if (lake && lake.d<lake.r+14) {
    const blend=Math.min(1,(lake.r+14-lake.d)/11);
    return normal+(2.7-normal)*blend*blend*(3-2*blend);
  }
  return normal;
}

function surfaceHeight(x,z) {
  const city=cityAt(x,z);
  if (city.d<=48) return townHeight(x-city.x,z-city.z);
  const offset = roadOffset(x,z);
  if (offset > 10) return Math.max(-.32,-.43*(offset-10));
  if (offset >= -5.79) return 0;
  if (offset >= -11) return (offset+5.79)*.07/5.21;
  const lake=pondAt(x,z);
  if (lake && lake.d<=lake.r+1.5) return lake.d<=lake.r ? 2.78 : 2.73;
  const u = Math.floor(x/GRID)*GRID, v = Math.floor(z/GRID)*GRID;
  const a = (x-u)/GRID, b = (z-v)/GRID;
  const p = groundSample(u,v), q = groundSample(u+GRID,v+GRID);
  if (a>=b) return p*(1-a)+groundSample(u+GRID,v)*(a-b)+q*b;
  return p*(1-b)+groundSample(u,v+GRID)*(b-a)+q*a;
}

function createExploration(renderer,seed) {
  const tiles = new Map();
  const collected = new Set(profile.collected);
  const token = new Mesh(), flag = new Mesh(), spray = new Mesh();
  const cylinder = (r,t) => [r*Math.cos(t),r*Math.sin(t),-.135];
  for (let i=0; i<16; i++) {
    const t=i*TAU/16, u=(i+1)*TAU/16;
    const a=cylinder(.93,t), b=cylinder(.93,u);
    token.quad(a,b,[b[0],b[1],.135],[a[0],a[1],.135],0xff9724);
    for (const s of [-1,1]) {
      const p = (r,angle) => [r*Math.cos(angle),r*Math.sin(angle),s*.136];
      token.quad(p(.93,t),p(.93,u),p(.75,u),p(.75,t),0xfff17e);
      token.tri(p(.75,t),p(.75,u),[0,0,s*.136],0xffb10a);
    }
  }
  for (let i=0; i<10; i++) {
    const point=(k,s) => [.01+(k%2 ? .29 : .64)*Math.sin(k*Math.PI/5),(k%2 ? .29 : .64)*Math.cos(k*Math.PI/5),.145*s];
    for (const s of [-1,1]) token.tri(point(i,s),point(i+1,s),[0,0,s*.145],0xffffde);
  }
  // Cyan flags mark a drive-through zone. They have no solid posts.
  for (const side of [-1,1]) {
    flag.box(side*3.45,2.1,0,.10,4.3,.10,0x173355);
    flag.box(side*3.45,2.6,0,.54,3.12,.15,0x10c4d3);
    for(let j=0;j<4;j++) flag.box(side*3.45,3.95-j*.38,0,.56,.19,.17,0xf1ffff);
    flag.box(0,.055,side*.21,6.9,.085,.14,0x5ffff6);
  }
  for (let i=0; i<14; i++) {
    const t=i/14;
    for (const s of [-1,1]) {
      const x=s*(1.01+t*.9), z=-1.1-t*3.4;
      spray.tri([x,.12,z],[x+s*.35,.12,z-.2],[x+s*.24,.27+.18*Math.sin(i*9),z+.18],0xdcffff);
    }
  }
  const coinModel = renderer.upload(token), flagModel = renderer.upload(flag), wake = renderer.upload(spray);

  function makeTile(ix,iz) {
    let n = seed ^ Math.imul(ix,73856093) ^ Math.imul(iz,19349663);
    function random() {
      n = (Math.imul(n,1664525)+1013904223)>>>0;
      return n/4294967296;
    }
    const worldX=ix*TILE, worldZ=iz*TILE;
    const mesh = new Mesh();
    const heights = [];
    for(let z=0;z<=TILE;z+=GRID) {
      const row=[];
      for(let x=0;x<=TILE;x+=GRID) {
        const px=worldX+x, pz=worldZ+z;
        row.push([px,groundSample(px,pz),pz]);
      }
      heights.push(row);
    }
    for(let j=1;j<heights.length;j++) for(let i=1;i<heights.length;i++) {
      const p=heights[j-1][i-1], q=heights[j-1][i], r=heights[j][i], s=heights[j][i-1];
      const tone = 1 + .06*Math.cos(p[0]/19+p[2]/12) + .04*random();
      const color = p[1]>7 ? course.hills : course.grass[1];
      mesh.tri(p,q,r,color,tone+.12*(q[1]-p[1]));
      mesh.tri(p,r,s,color,tone+.12*(r[1]-s[1]));
    }
    const obstacles=[], flags=[], tokens=[];
    // Each quadrant reserves a separate clearing. No other tile can place a
    // trunk, rock or reward inside a checkpoint's 12 m safety radius.
    const first = Math.floor(random()*4);
    for(let k=0;k<4;k++) {
      const slot=(first+k)%4;
      const x=worldX+32*(slot%2)+12+random()*8;
      const z=worldZ+32*Math.floor(slot/2)+12+random()*8;
      const offset=roadOffset(x,z);
      const y=surfaceHeight(x,z);
      const id=ix+"/"+iz+"/"+slot;
      const lake=pondAt(x,z);
      if (Math.abs(offset)<20 || cityAt(x,z).d<56 || (lake && lake.d<lake.r+9)) continue;
      if (k===0 && random()<.54 && Math.abs(offset)>29) {
        flags.push({id,x,y,z,yaw:Math.floor(random()*4)*TAU/4});
      } else if (k===1 && offset< -80 && random()<.18) {
        tokens.push({id,x,y,z});
      } else if (offset<0 && random()<.57) {
        const h=5+random()*6;
        const r=addPine(mesh,x,y,z,h,random);
        obstacles.push({x,z,r});
      } else {
        const r=1.35+random()*1.45, h=r*(.88+random()*.74);
        const peak=[x-.24*r,y+h,z+.18*r];
        const point=(i,lift) => {
          const a=i*TAU/7, scale=lift ? .68 : 1;
          return [x+r*scale*Math.sin(a),y+(lift ? h*(.54+.14*Math.cos(3*a)) : -1.15),z+r*scale*Math.cos(a)];
        };
        for (let i=0;i<7;i++) {
          const shade=.82+.22*Math.sin(i);
          mesh.quad(point(i,0),point(i+1,0),point(i+1,1),point(i,1),0x636678,shade);
          mesh.tri(point(i,1),point(i+1,1),peak,course===courses[2]?0xe5f0ff:0xa4a5aa,shade+.2);
        }
        obstacles.push({x,z,r});
      }
    }
    // Leave the tile edges and every checkpoint open for through travel.
    for (let i=0;i<23;i++) {
      const x=worldX+7+random()*50, z=worldZ+7+random()*50;
      if (roadOffset(x,z)>-23 || cityAt(x,z).d<53) continue;
      const lake=pondAt(x,z);
      if (lake && lake.d<lake.r+4) continue;
      if (Math.hypot(x-worldX-32,z-worldZ-32)<9) continue;
      if (flags.some(o=>Math.hypot(o.x-x,o.z-z)<15) ||
          tokens.some(o=>Math.hypot(o.x-x,o.z-z)<7) ||
          obstacles.some(o=>Math.hypot(o.x-x,o.z-z)<8)) continue;
      const h=3.8+random()*4.2;
      const r=addPine(mesh,x,surfaceHeight(x,z),z,h,random);
      obstacles.push({x,z,r});
    }
    const lake=pondAt(worldX+32,worldZ+32);
    if (lake && Math.floor(lake.x/TILE)===ix && Math.floor(lake.z/TILE)===iz) {
      mesh.disc(lake.x,2.73,lake.z,lake.r+1.5,lake.r+1.5,0xe7d38a,24);
      mesh.disc(lake.x,2.77,lake.z,lake.r,lake.r,0x28bed5,24);
      mesh.disc(lake.x,2.78,lake.z,lake.r*.80,lake.r*.8,0x358fcc,24);
      for(let i=0;i<15;i++) mesh.disc(lake.x+random()*13-7,2.79,lake.z+random()*14-7,random()*1.5+.3,.08,0xc0fcff,5);
    }
    for (let i=0;i<90;i++) {
      const x=worldX+random()*TILE, z=worldZ+random()*TILE;
      if (roadOffset(x,z)>-12 || cityAt(x,z).d<49 || (lake && Math.hypot(lake.x-x,lake.z-z)<lake.r)) continue;
      const y=surfaceHeight(x,z);
      mesh.tri([x-.25,y-.09,z],[x+.28,y-.08,z],[x+.16,y+.13+random()*.3,z+.16],
        i%3 ? course.grass[2] : course.hills);
    }
    const supplies=[], animals=[];
    const cx=worldX+32, cz=worldZ+32;
    if (roadOffset(cx,cz)<-18 && cityAt(cx,cz).d>58) {
      const kinds=["knife","gun","backpack","medkit","armor","knife","gun","supply crate"];
      supplies.push({id:"field/"+state.level+"/"+ix+"/"+iz,x:cx-4,z:cz-2,kind:kinds[Math.floor(random()*kinds.length)]});
    }
    // Scatter small herds across clear ground, including the open town streets.
    // Keep their entire wandering radius clear of water and solid objects.
    for(let i=0;i<32 && animals.length<7;i++) {
      const x=worldX+4+56*random(), z=worldZ+4+56*random();
      const pond=pondAt(x,z),city=cityAt(x,z);
      if (roadOffset(x,z)>-8 || (pond && pond.d<pond.r+3)) continue;
      if (city.d<51 && Math.abs(z-city.z)>8) continue;
      if (obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+2.6) ||
          drawWorld.trunks.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+2.6) ||
          animals.some(o=>Math.hypot(x-o.x,z-o.z)<9)) continue;
      const phase=random()*TAU;
      animals.push({id:ix+"/"+iz+"/"+i,x,z,phase,kind:animalKind(x,z,phase)});
    }
    return {ix,iz,obstacles,flags,tokens,supplies,animals,model:renderer.upload(mesh)};
  }

  function tileAt(i,j) {
    const id=i+"/"+j;
    if (!tiles.has(id)) tiles.set(id,makeTile(i,j));
    return tiles.get(id);
  }

  function nearby(p) {
    const i=Math.floor(p.x/TILE), j=Math.floor(p.z/TILE);
    return tileAt(i,j);
  }
  function draw(p,time) {
    const u=Math.floor(p.x/TILE), v=Math.floor(p.z/TILE);
    for (const [id,tile] of tiles) {
      if (Math.abs(tile.ix-u)>4 || Math.abs(tile.iz-v)>4) {
        renderer.release(tile.model);
        tiles.delete(id);
      }
    }
    for (let i=u-4;i<=u+4;i++) for (let j=v-4;j<=v+4;j++) {
      const tile=tileAt(i,j);
      renderer.draw(tile.model);
      for (const t of tile.tokens) {
        if (!collected.has(t.id) && Math.hypot(p.x-t.x,p.z-t.z)<25) {
          renderer.draw(coinModel,t.x,t.y+1.52+.17*Math.sin(time*3),t.z,time*2.25);
        }
      }
      for (const f of tile.flags) renderer.draw(flagModel,f.x,f.y,f.z,f.yaw);
    }
    if (!survival.parked && p.offset>11 && Math.abs(p.speed)>1) renderer.draw(wake,p.x,-.32,p.z,p.yaw);
  }
  return { draw,nearby,collected,tiles };
}

// Off-road compass. A small local map keeps the route and field checkpoints
// visible while leaving the locations of hidden wins undisclosed.
function drawMap(p) {
  returnRoad.hidden=false;
  const m=document.querySelector("#map").getContext("2d");
  m.setTransform(1,0,0,1,0,0);
  m.fillStyle="#182a43"; m.fillRect(0,0,236,236);
  m.translate(118,118);
  m.scale(1.16,-1.16);
  m.translate(-p.x,-p.z);
  m.beginPath();
  for(let i=0;i<=384;i++) {
    const [x,,z]=onRoad(i*STEP);
    m.lineTo(x,z);
  }
  m.strokeStyle="#dae1c8"; m.lineWidth=9; m.stroke();
  m.strokeStyle="#59677d"; m.lineWidth=6; m.stroke();
  for (const tile of exploration.tiles.values()) {
    m.fillStyle="#52f4f2";
    for (const f of tile.flags) m.fillRect(f.x-4,f.z-4,8,8);
    m.fillStyle="#b09686";
    for (const o of tile.obstacles) m.fillRect(o.x-2,o.z-2,4,4);
  }
  const city=cityAt(p.x,p.z);
  m.fillStyle="#d6a468";
  for(const room of towns.drops(city)) m.fillRect(room.x-8,room.z-7,16,14);
  for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) {
    const pond=pondAt(p.x+128*i,p.z+128*j);
    if (pond) {m.fillStyle="#27b6e9";m.beginPath();m.arc(pond.x,pond.z,pond.r,0,TAU);m.fill();}
  }
  if (survival.parked) {
    m.fillStyle="#ff8a48";
    m.fillRect(survival.parked.x-5,survival.parked.z-5,10,10);
  }
  m.translate(p.x,p.z);
  m.rotate(-p.yaw);
  m.fillStyle="#ffda3e";m.strokeStyle="#142442";m.lineWidth=2;
  m.beginPath();m.moveTo(0,12);m.lineTo(8,-8);m.lineTo(0,-4);m.lineTo(-8,-8);
  m.closePath();m.fill();m.stroke();
}
