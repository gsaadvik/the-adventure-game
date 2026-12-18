"use strict";

function createCoupe(renderer, spec) {
  const car = new Mesh(), brake = new Mesh(), reverse = new Mesh(), contact = new Mesh();
  const ink = 0x14192b, [red,ruby,hot] = spec.paint;
  const gt = spec.id === "gt", rally = spec.id === "rally";
  const glass = 0x18304a, chrome = 0xbccbd6;
  for (const [w,y,l,shade] of [[1.28,.018,2.28,0x373e50],[1.12,.024,2.16,0x202637]]) {
    const patch = section(w,y,-l,l,.32);
    for (let i=0; i<8; i++) contact.tri(patch[i],patch[(i+1)%8],[0,y,0],shade);
  }

  // The perimeter sections taper at both ends and bevel the corners.
  function section(w,y,rear,front,cut) {
    return [[-w+cut,y,rear],[w-cut,y,rear],[w,y,rear+cut],[w,y,front-cut],
      [w-cut,y,front],[-w+cut,y,front],[-w,y,front-cut],[-w,y,rear+cut]];
  }
  function connect(low,high,color) {
    for (let i=0; i<8; i++) {
      const j=(i+1)%8;
      car.quad(low[i],low[j],high[j],high[i],color,[1,.82,.73,.79,.87,1,1.04,1.1][i]);
    }
  }
  const base = section(1.0,.344,-2.101,2.1,.12);
  const bumper = section(1.06,.406,-2.2,2.16,.12);
  const belt = section(1.06,.56,-2.2,2.16,.12);
  const seam = section(1.045,.598,-2.16,2.12,.12);
  const edge = section(1.035,.91,-2.12,2.08,.14);
  const hood = section(.958,.99,-2.04,1.97,.15);
  connect(base,bumper,ink);
  connect(bumper,belt,red);
  connect(belt,seam,ink);
  connect(seam,edge,red);
  connect(edge,hood,hot);
  for (let i=0; i<8; i++) car.tri(hood[i],hood[(i+1)%8],[0,.99,0],hot);

  // Roof and rear glass. Leave a painted border around the inset window.
  const cabin = section(.93,.985,-1.54,1.33,.17);
  const roof = section(.76,1.52,-.62,.53,.095);
  connect(cabin,roof,red);
  for (let i=0; i<8; i++) car.tri(roof[i],roof[(i+1)%8],[0,1.545,0],hot);
  let depth = -1.56;
  const rear = (x,t) => [x,.99+.535*t,depth+.92*t];
  function windowStrip(t0,t1,w0,w1,color) {
    depth -= .009;
    car.quad(rear(-w0,t0),rear(w0,t0),rear(w1,t1),rear(-w1,t1),color);
  }
  windowStrip(.025,.965,.778,.674,ink);
  windowStrip(.09,.90,.746,.633,glass);
  windowStrip(.47,.90,.69,.633,0x254761);
  windowStrip(.72,.90,.65,.633,0x366182);
  depth -= .008;
  car.quad(rear(-.65,.47),rear(-.47,.47),rear(-.16,.89),rear(-.34,.89),0x447293);
  car.quad(rear(-.41,.47),rear(-.35,.47),rear(-.04,.89),rear(-.10,.89),0x447293);
  car.quad([-.73,1.04,1.28],[.73,1.04,1.28],[.64,1.49,.59],[-.64,1.49,.59],glass);
  for (const s of [-1,1]) {
    const side = (t,z) => [s*(.948-.17*t),.985+.535*t,z];
    car.quad(side(.06,-1.23),side(.06,1.08),side(.91,.41),side(.91,-.59),ink);
    car.quad(side(.12,-.35),side(.12,1.00),side(.86,.37),side(.86,-.35),glass);
    car.quad(side(.12,-1.15),side(.12,-.43),side(.86,-.43),side(.86,-.57),glass);
    car.box(s*1.02,1.046,.80,.29,.072,.105,ink);
    car.box(s*1.15,1.105,.79,.235,.144,.174,red);
    car.box(s*1.15,1.10,.698,.184,.087,.015,glass);
    car.box(s*1.06,.56,0,.022,.055,3.85,ink);
    car.box(s*1.05,.814,-.27,.025,.052,.23,ink);
    car.box(s*.63,.778,2.112,.52,.15,.065,0xffed9f);
    car.box(s*.65,1.06,-1.89,.09,.178,.15,ruby);
  }

  // A raised spoiler, divided tail lamps, plate, lower valance and twin pipes.
  if (rally) {
    for (const s of [-1,1]) {
      car.box(s*.175,1.55,-.05,.193,.014,1.08,0xffffff);
      car.box(s*.175,1.0,-1.795,.193,.015,.47,0xffffff);
      car.box(s*.175,1.0,1.65,.193,.015,.61,0xffffff);
    }
    car.box(0,1.59,-.11,.75,.105,.41,ink);
    car.box(0,1.65,-.11,.8,.04,.43,hot);
    car.box(0,1.27,-1.91,2.11,.1,.24,ink);
    for (const s of [-1,1]) car.box(s*.99,1.23,-1.91,.115,.28,.33,red);
  }
  if (gt) {
    for (let i=0;i<5;i++) {
      car.box(0,1.065+.087*i,-1.53+.154*i,1.42-.04*i,.047,.109,ink);
    }
    car.box(0,1.55,-.046,1.28,.036,1.08,ink);
    for (const s of [-1,1]) {
      car.box(s*.72,1.175,-1.89,.079,.37,.19,ink);
      car.box(s*1.04,1.355,-1.93,.093,.24,.4,red);
      car.box(s*1.067,.355,0,.14,.129,2.1,ink);
    }
    car.box(0,1.345,-1.92,2.12,.071,.32,ink);
    car.box(0,1.39,-2.063,2.12,.022,.05,hot);
  }
  car.box(0,1.16,-1.91,2.08,.09,.24,red);
  car.box(0,1.201,-1.91,2.09,.024,.24,hot);
  car.box(0,1.122,-1.99,2.00,.027,.086,ruby);
  car.box(0,.745,-2.144,1.84,.243,.058,ink);
  car.box(0,.711,-2.18,.61,.17,.025,0x252033);
  car.box(0,.773,-2.201,.17,.036,.016,chrome);
  car.box(0,.735,-2.201,.085,.032,.016,chrome);
  car.box(0,.38,-2.195,1.82,.042,.03,ruby);
  car.box(0,.316,-2.10,1.46,.102,.125,ink);
  car.box(0,.481,-2.216,.59,.218,.035,ink);
  car.box(0,.481,-2.24,.535,.175,.018,0xffdb59);
  const letters = [[2,5,7,5,5],[4,4,4,4,7],[6,5,6,4,4],[7,2,2,2,7],[5,7,7,5,5],[7,4,6,4,7]];
  letters.forEach((rows,i) => rows.forEach((row,j) => {
    for (let k=0;k<3;k++) if (row & (4 >> k)) {
      car.box((i*4+k-11)*.020,.481+.021*(2-j),-2.253,.0205,.0215,.01,ink);
    }
  }));
  for (const s of [-1,1]) {
    car.box(s*.66,.748,-2.183,.466,.17,.018,0x900e27);
    for (const y of [.716,.785]) {
      car.box(s*.672,y,-2.195,.39,.044,.014,0xff392d);
      brake.box(s*.672,y,-2.208,.392,.052,.015,0xffb16b);
    }
    car.box(s*.405,.782,-2.194,.112,.06,.021,0xff9121);
    car.box(s*.405,.714,-2.194,.112,.05,.021,0xced4dc);
    reverse.box(s*.405,.714,-2.209,.118,.06,.01,0xfffff0);
    car.box(s*.693,.309,-2.183,.196,.106,.17,chrome);
    car.box(s*.693,.309,-2.272,.16,.08,.018,ink);
  }
  brake.box(0,1.136,-2.04,.46,.037,.018,0xff9c67);

  // The wheels share a mesh. The local x axis is the rolling axle.
  const wheel = new Mesh();
  const pt = (x,r,i) => [x,Math.cos(i*TAU/16)*r,Math.sin(i*TAU/16)*r];
  for (let i=0; i<16; i++) {
    wheel.quad(pt(-.142,.366,i),pt(.142,.366,i),pt(.142,.366,i+1),pt(-.142,.366,i+1),0x151728);
    for (const s of [-1,1]) {
      const face = s*.143;
      wheel.tri([face,0,0],pt(face,.366,i),pt(face,.366,i+1),ink);
      wheel.quad(pt(face*1.01,.265,i),pt(face*1.01,.21,i),pt(face*1.01,.21,i+1),pt(face*1.01,.265,i+1),chrome);
      if (!(i%2)) wheel.tri([face*1.02,0,0],pt(face*1.02,.225,i),pt(face*1.02,.225,i+1),chrome);
    }
  }
  const fire = new Mesh();
  for (const s of [-1,1]) {
    const x=s*.693;
    for (let i=0; i<8; i++) {
      fire.tri([x+.089*Math.cos(i*TAU/8),.3+.068*Math.sin(i*TAU/8),-2.28],
        [x+.089*Math.cos((i+1)*TAU/8),.3+.068*Math.sin((i+1)*TAU/8),-2.28],
        [x,.31,-3.03],0x28d9ff);
    }
    fire.quad([x-.046,.29,-2.42],[x,.24,-2.42],[x+.046,.29,-2.42],[x,.29,-2.86],0xffffff);
  }
  const exhaust = renderer.upload(fire);
  const shell = renderer.upload(car), shadow = renderer.upload(contact);
  const stop = renderer.upload(brake), white = renderer.upload(reverse), tires = renderer.upload(wheel);
  return function drawCar(player) {
    const { x,z,yaw,travel,steer,y=0,slopeX=0,slopeZ=0 } = player;
    renderer.incline(slopeX,slopeZ);
    renderer.draw(shadow,x,y,z,yaw);
    const shift = y+.009 * Math.sin(travel*1.9);
    renderer.draw(shell,x,shift,z,yaw);
    if (player.boost>0) renderer.draw(exhaust,x,shift,z,yaw);
    if (player.braking) renderer.draw(stop,x,shift,z,yaw);
    if (player.speed < -.05) renderer.draw(white,x,shift,z,yaw);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (const dx of [-.953,.953]) for (const dz of [-1.52,1.42]) {
      const u=dx*c+dz*s, v=-dx*s+dz*c;
      renderer.draw(tires,x+u,y+.364+slopeX*u+slopeZ*v,z+v,yaw+(dz>0 ? steer*.36 : 0),0,travel/.366);
    }
    renderer.incline();
  };
}
