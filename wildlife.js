"use strict";

// Heights describe the center of each creature in the sight.
const species = {
  deer: {color:0xab5729,face:0xe58a44,height:.86,body:[.67,.66,.97],legs:.38},
  hare: {color:0xead6c0,face:0xfff4dc,height:.42,body:[.48,.43,.63],legs:.12},
  fox:  {color:0xea5a23,face:0xff832b,height:.51,body:[.50,.48,.98],legs:.21},
  boar: {color:0x684033,face:0x855035,height:.64,body:[.84,.70,1.12],legs:.18},
  wolf: {color:0x505870,face:0x8893a0,height:.73,body:[.64,.64,1.21],legs:.31,speed:4.2,damage:1},
  bear: {color:0x432e33,face:0x704433,height:1,body:[1.2,1.02,1.67],legs:.31,speed:2.9,damage:2}
};
const distribution=["deer","hare","fox","boar","wolf","hare","deer","fox","bear","boar","deer","hare"];
function animalKind(x,z,phase) {
  const kind=distribution[Math.floor(phase/TAU*distribution.length)];
  // A quiet area around the first supplies and the open depots.
  if (species[kind].damage && (cityAt(x,z).d<58 || Math.hypot(x+radiusAt(0),z)<40)) return "fox";
  return kind;
}

function animalModel(kind) {
  const m=new Mesh();
  const {color,face,legs,body:[w,h,l]}=species[kind];
  const dark=0x251e2b,cream=0xffefd0;
  const y=legs+h/2, head=y+(kind==="boar" ? .06 : .55)*h;
  const size=Math.min(.86,w*.96),front=l*.46+size*.44;
  m.box(0,y,0,w,h,l,color);
  m.box(0,head,l*.46,size,size*.94,size*.88,face);
  m.box(0,head-.15*size,front,size*.68,.36*size,.42*size,kind==="boar"?0xd58a7c:cream);
  m.box(0,head-.06*size,front+.22*size,size*.27,.13*size,.06,dark);
  for (const s of [-1,1]) {
    for (const t of [-1,1]) m.box(s*w*.31,legs/2,t*l*.32,w*.23,legs+.06,w*.24,dark);
    m.box(s*size*.27,head+.11*size,front,size*.14,size*.16,.05,kind==="wolf"?0xffbe33:dark);
    const ear=kind==="hare" ? .51 : kind==="bear" ? .22 : .28;
    m.box(s*size*.36,head+size*.4+ear*.41,.41*l,.16,ear,.15,kind==="hare"?0xfff3da:color);
    if (kind==="hare") m.box(s*size*.36,head+.39,.41*l+.08,.075,.36,.02,0xe5947e);
    if (kind==="deer") {
      m.box(s*.15,head+.51,.43,.07,.5,.08,0xffde93);
      m.box(s*.23,head+.64,.43,.21,.075,.076,0xffde93);
    }
    if (kind==="boar") m.box(s*.32,head-.12,front+.16,.08,.34,.08,cream);
  }
  if (kind==="wolf" || kind==="fox") {
    m.box(0,y,-l*.65,.32,.3,.56,color);
    m.box(0,y+.08,-l*.97,.27,.26,.23,cream);
    m.box(0,y-.06,.49*l,w*.76,h*.65,.13,cream);
  } else m.box(0,y,-l*.52,.23,.23,.22,kind==="bear"?color:cream);
  return m;
}

function createWildlife(renderer,herd,hunted,onAttack) {
  const models={};
  for(const kind of Object.keys(species)) models[kind]=renderer.upload(animalModel(kind));
  const warning=new Mesh();
  warning.box(0,.27,0,.115,.38,.10,0xff3726);
  warning.box(0,-.04,0,.115,.115,.1,0xffe959);
  const alert=renderer.upload(warning);
  const chasing=new Map();
  let nextScan=0, nextHit=0;
  function position(a) {
    const phase=state.time*.52+a.phase;
    return {id:a.id,kind:a.kind,x:a.x+1.3*Math.sin(phase),z:a.z+Math.cos(phase),yaw:phase+Math.PI/2};
  }
  function nearby(p,far) {
    const animals=[];
    function add(a) {
      if (hunted.has(a.id)) return;
      const animal=chasing.get(a.id) || position(a);
      const distance=Math.hypot(animal.x-p.x,animal.z-p.z);
      if (distance<far) animals.push({...animal,distance});
    }
    herd.forEach(add);
    const u=Math.floor(p.x/TILE),v=Math.floor(p.z/TILE);
    const n=Math.min(4,Math.ceil((far+22)/TILE));
    for(let i=u-n;i<=u+n;i++) for(let j=v-n;j<=v+n;j++) {
      const tile=exploration.tiles.get(i+"/"+j);
      if(tile) tile.animals.forEach(add);
    }
    return animals.sort((a,b)=>a.distance-b.distance);
  }
  function update(p,dt,walking) {
    if (!walking) {chasing.clear();return;}
    if (state.time>=nextScan) {
      nextScan=state.time+.2;
      for(const a of nearby(p,13)) {
        if (!species[a.kind].damage || chasing.has(a.id)) continue;
        chasing.set(a.id,{...a,ready:state.time+1.45,homeX:a.x,homeZ:a.z});
        message(a.kind+" nearby · Run or aim with V",1,true);
      }
    }
    for (const [id,a] of chasing) {
      const dx=p.x-a.x,dz=p.z-a.z,d=Math.hypot(dx,dz);
      const kind=species[a.kind];
      if (hunted.has(id) || d>20 || Math.hypot(a.x-a.homeX,a.z-a.homeZ)>21) {
        chasing.delete(id);continue;
      }
      a.yaw=Math.atan2(dx,dz);
      if (d>1.25) moveWalker(a,Math.sin(a.yaw)*kind.speed*dt,Math.cos(a.yaw)*kind.speed*dt);
      if (d>1.62 || state.time<a.ready || state.time<nextHit) continue;
      // A wall between a predator and the runner blocks the attack.
      if ([.25,.5,.75].some(t=>walkingBlocked({x:a.x+t*dx,z:a.z+t*dz,yaw:a.yaw}))) continue;
      nextHit=state.time+2.5;
      onAttack(a.kind,kind.damage);
      break;
    }
  }
  function draw(a,time,yaw) {
    const y=surfaceHeight(a.x,a.z);
    renderer.draw(models[a.kind],a.x,y+.025*Math.sin(time*5),a.z,a.yaw);
    if (chasing.has(a.id)) renderer.draw(alert,a.x,y+species[a.kind].height*2+.24,a.z,yaw);
  }
  return {nearby,update,draw};
}
