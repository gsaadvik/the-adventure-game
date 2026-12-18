"use strict";

// Right-handed model coordinates: x across the road, y up, z along the car.
// Colors are baked into the geometry so the world needs no texture requests.
class Mesh {
  constructor() { this.data = []; }

  tri(a, b, c, color, gain = 1) {
    const r = (color >> 16) * gain / 255;
    const g = (color >> 8 & 255) * gain / 255;
    const blue = (color & 255) * gain / 255;
    this.data.push(...a,r,g,blue, ...b,r,g,blue, ...c,r,g,blue);
  }

  quad(a, b, c, d, color, gain) {
    this.tri(a, b, c, color, gain);
    this.tri(a, c, d, color, gain);
  }

  box(x, y, z, width, height, depth, color, yaw = 0) {
    const dx = width / 2, dy = height / 2, dz = depth / 2;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const p = (i,j,k) => [x + i*c + k*s, y+j, z + k*c - i*s];
    const a = p(-dx,-dy,-dz), b = p(dx,-dy,-dz), e = p(-dx,dy,-dz), f = p(dx,dy,-dz);
    const d = p(-dx,-dy,dz), g = p(dx,-dy,dz), h = p(-dx,dy,dz), k = p(dx,dy,dz);
    this.quad(a,b,f,e,color);
    this.quad(g,d,h,k,color,.91);
    this.quad(d,a,e,h,color,.9);
    this.quad(b,g,k,f,color,.76);
    this.quad(e,f,k,h,color,1.18);
    this.quad(a,b,g,d,color,.58);
  }

  disc(x, y, z, rx, rz, color, count = 12) {
    const p = i => [x + rx * Math.cos(2*Math.PI*i/count), y, z + rz * Math.sin(2*Math.PI*i/count)];
    for (let i = 0; i < count; i++) this.tri([x,y,z], p(i), p(i+1), color);
  }
}

function createRenderer(canvas) {
  const gl = canvas.getContext("webgl", { alpha:true, antialias:true, powerPreference:"high-performance" });
  if (!gl) return null;
  const program = gl.createProgram();
  function shader(type, source) {
    const stage = gl.createShader(type);
    gl.shaderSource(stage, source);
    gl.compileShader(stage);
    if (!gl.getShaderParameter(stage, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(stage));
    gl.attachShader(program, stage);
    gl.deleteShader(stage);
  }
  shader(gl.VERTEX_SHADER, `
    attribute vec3 position, color;
    uniform vec3 eye, translation;
    uniform vec2 heading, pitch, lens, rotation, spin;
    uniform float mist;
    uniform mat3 terrainTilt;
    varying lowp vec3 tint;
    void main(){
      vec3 p = position;
      p.yz = mat2(spin.x,spin.y,-spin.y,spin.x) * p.yz;
      p.xz = mat2(rotation.x,-rotation.y,rotation.y,rotation.x) * p.xz;
      p = terrainTilt*p + translation - eye;
      float forward = dot(p.xz, heading.yx);
      float depth = forward*pitch.x - p.y*pitch.y;
      vec2 screen = vec2(dot(p.xz,vec2(heading.x,-heading.y)), p.y*pitch.x + forward*pitch.y);
      gl_Position = vec4(screen*lens, depth*1.00024 - 0.26, depth);
      float fog = mist * smoothstep(10.0, 430.0, length(p));
      tint = mix(color, vec3(0.71,0.86,0.99),fog);
    }`);
  shader(gl.FRAGMENT_SHADER, `
    precision mediump float;
    varying lowp vec3 tint;
    void main() { gl_FragColor = vec4(tint,1.0); }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const pos = gl.getAttribLocation(program, "position"), rgb = gl.getAttribLocation(program, "color");
  gl.enableVertexAttribArray(pos);
  gl.enableVertexAttribArray(rgb);
  const u = {};
  for (const key of ["eye","translation","heading","pitch","lens","rotation","mist","spin","terrainTilt"]) {
    u[key] = gl.getUniformLocation(program, key);
  }

  // Rotate the car's up vector onto the sampled ground normal.
  function incline(dx=0,dz=0) {
    const y = 1/Math.hypot(dx,1,dz), x = -dx*y, z = -dz*y, k = 1/(1+y);
    gl.uniformMatrix3fv(u.terrainTilt,false,[
      1-x*x*k,-x,-x*z*k, x,y,z, -x*z*k,-z,1-z*z*k
    ]);
  }
  incline();
  const buffers = new Set();
  function upload(mesh) {
    const buffer = gl.createBuffer();
    buffers.add(buffer);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh.data), gl.STATIC_DRAW);
    return { buffer, count: mesh.data.length / 6 };
  }

  function camera(x,y,z,yaw,pitch,focal) {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(u.eye,x,y,z);
    gl.uniform2f(u.heading, Math.cos(yaw), Math.sin(yaw));
    gl.uniform2f(u.pitch, Math.cos(pitch), Math.sin(pitch));
    gl.uniform2f(u.lens, focal*canvas.height/canvas.width, focal);
  }

  function draw(model, x=0, y=0, z=0, yaw=0, mist=0.88, spin=0) {
    gl.bindBuffer(gl.ARRAY_BUFFER, model.buffer);
    gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,0);
    gl.vertexAttribPointer(rgb,3,gl.FLOAT,false,24,12);
    gl.uniform3f(u.translation,x,y,z);
    gl.uniform2f(u.rotation,Math.cos(yaw),Math.sin(yaw));
    gl.uniform1f(u.mist,mist);
    gl.uniform2f(u.spin, Math.cos(spin), Math.sin(spin));
    gl.drawArrays(gl.TRIANGLES,0,model.count);
  }
  function clearModels() {
    for (const buffer of buffers) gl.deleteBuffer(buffer);
    buffers.clear();
  }
  function release(model) {
    if (buffers.delete(model.buffer)) gl.deleteBuffer(model.buffer);
  }
  return { upload, camera, draw, clearModels, release, incline };
}
