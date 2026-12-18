// Each strip is painted once. Independent wrap distances keep the landscape
// moving continuously without a scene reset.
function createLandscape() {
  const { surface, brush, random } = Pixels;

  function sky() {
    const ctx = surface(1, 140);
    const gradient = ctx.createLinearGradient(0, 0, 0, 140);
    gradient.addColorStop(0, "#3786e6");
    gradient.addColorStop(0.58, "#76d1fb");
    gradient.addColorStop(1, "#fff4ca");
    for (let y = 0; y < 140; y += 2) {
      ctx.fillStyle = gradient;
      ctx.fillRect(0, y, 1, 2);
    }
    return ctx.canvas;
  }

  function clouds() {
    const ctx = surface(1024, 140);
    const { box, oval } = brush(ctx);
    const rand = random(54);
    for (let n = 0; n < 38; n++) {
      const x = rand(0, 1000), y = rand(38, 102), w = rand(5, 23);
      box("#e0faff99", x, y, w);
      box("#e0faff99", x + w / 2, y - 1, w / 3);
    }
    // Overlap tiered puffs and crop them to a flat cloud base.
    function cloud(x, y, size, flip) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(flip, 1);
      ctx.beginPath();
      ctx.rect(-100, -90, 200, 90);
      ctx.clip();
      const puffs = [[-61,1,9],[-48,-2,11],[-36,-5,11],[-23,-10,15],
        [-9,-12,14],[5,-19,22],[22,-12,16],[32,-5,12],[44,-8,9],[57,0,10]];
      for (const [px, py, radius] of puffs) {
        const u = Math.round(px * size), v = Math.round(py * size);
        const r = Math.round(radius * size);
        oval("#c3dffb", u, v, r, r);
        oval("#ebf8ff", u - 1, v - 2, r, r - 1);
        oval("#fffef0", u - 1, v - 3, r, r - 1);
      }
      for (let i = -55; i <= 55; i += rand(6, 12)) {
        const u = i * size, r = Math.round(rand(6, 14) * size);
        const v = (-3 - 8 * Math.cos(i / 18)) * size;
        oval("#e2efff", u, Math.round(v + r * 0.5), r, r);
        oval("#c6e1fb", u + 3, Math.round(v + r * 0.6) + 1, r, r);
      }
      for (let i = 0; i < 15; i++) {
        const u = rand(-53, 46) * size;
        oval("#ebf7ff", u, 0, Math.round(rand(4, 11) * size), Math.round(rand(2, 8) * size));
      }
      box("#d7efff", -56 * size, -2, 111 * size, 2);
      ctx.restore();
      for (let k = 0; k < 7; k++) {
        box("#e3f5ff", x + rand(-70, 50) * size, y + rand(0, 3), rand(4, 17) * size);
      }
    }
    for (const [x, y, size, flip = 1] of [
      [70,76,1,1],[161,68,0.4,-1],[235,91,0.64],[429,65,1.17,-1],
      [532,78,0.48],[615,57,0.6,-1],[710,81,1.13],[845,62,0.79,-1],[942,86,0.95]
    ]) cloud(x, y, size, flip);
    return ctx.canvas;
  }

  function mountains() {
    const ctx = surface(1152, 140);
    const { box, shape } = brush(ctx);
    const rand = random(284);
    // Hand-shaped ridgelines with broken snowfields on the lit and shaded faces.
    function peak(x, y, w, h, far = false) {
      const rock = far ? "#90bfeb" : "#729dd8";
      const shade = far ? "#85b0df" : "#547cbb";
      const reflected = far ? "#b0d3f1" : "#87b4e6";
      const light = far ? "#e8f7ff" : "#fffef4";
      const snow = far ? "#cae6f9" : "#b8ddfa";
      const ridge = [-100,100, -85,72, -78,69, -66,51, -60,50, -47,32,
        -40,35, -27,18, -22,20, -7,4, 0,0, 8,8, 12,9, 24,24, 31,21,
        42,37, 53,40, 62,56, 71,55, 88,80, 100,100];
      function face(color, points) {
        shape(color, points.map((v, i) => Math.round(i % 2 ? y + v * h / 100 : x + v * w / 100)));
      }
      face(rock, ridge);
      face(shade, [0,0, ...ridge.slice(24), 32,100, 19,75, 12,55, 5,51,
        9,43, 0,34, -2,27, 3,20, -3,13]);
      face(shade, [-46,33, -31,43, -15,75, -28,65, -34,65, -38,56, -47,53, -44,44]);
      face(reflected, [-71,63, -46,33, -54,52, -51,53, -64,64, -71,77, -86,86]);
      face(reflected, [-56,81, -40,64, -39,60, -34,58, -19,33, -23,45, -20,44,
        -29,59, -31,69, -44,77, -55,96]);
      face(reflected, [31,21, 40,40, 36,39, 42,55, 29,43, 27,34, 19,34]);
      face(rock, [10,29, 29,53, 25,51, 36,72, 30,68, 18,54]);
      face(rock, [54,43, 64,63, 68,65, 78,89, 58,67]);
      face(shade, [-19,47, -18,38, -12,33, -10,25, -9,43, -14,43, -20,59, -21,53, -36,74]);
      face(light, [-66,51, -60,50, -47,32, -40,35, -27,18, -22,20, -7,4, 0,0,
        5,11, 1,31, -4,38, -2,23, -5,28, -5,21, -12,30, -12,23, -20,40,
        -22,37, -30,48, -25,32, -30,34, -29,28, -40,43, -44,37, -49,39, -57,53]);
      face(snow, [0,0, 8,8, 12,9, 24,24, 31,21, 42,37, 53,40, 57,48, 46,42,
        42,42, 33,29, 35,37, 29,29, 22,31, 15,22, 20,37, 9,27, 8,22, 5,18,
        6,26, 1,20, 1,32, -3,19, 0,13, -3,11]);
      face(snow, [-4,9, -11,21, -17,22, -20,28, -22,21, -18,22]);
      face(light, [-13,40, -6,30, -9,39, -16,48]);
      face(snow, [8,29, 16,39, 15,45, 12,39]);
      face(snow, [-60,56, -49,47, -57,60, -66,66]);
      // Fragments of snow along the gullies.
      for (let i = 0; i < 24; i++) {
        const u = rand(-48, 44), v = Math.abs(u) * 0.55 + rand(24, 40);
        const dir = Math.sign(u);
        face(i % 4 ? reflected : snow, [u,v, u + dir * 4,v + 7, u - 1,v + 3]);
      }
    }
    for (let i = 0; i < 14; i++) {
      const y = rand(74, 96);
      peak(i * 89, y, rand(72, 108), 155 - y, true);
    }
    for (const group of [[-12,81,96,80],[83,68,110,87],[180,91,84,63],
      [357,73,112,90],[306,52,116,108],[444,84,87,72],[551,61,94,92],
      [633,79,105,81],[751,69,123,98],[824,52,110,102],[936,81,108,72],
      [1047,66,99,96],[1140,81,96,80]]) peak(...group);
    const haze = ctx.createLinearGradient(0, 80, 0, 139);
    haze.addColorStop(0, "#b4ebff00");
    haze.addColorStop(1, "#a9dffaef");
    ctx.globalCompositeOperation = "source-atop";
    box(haze, 0, 80, 1152, 60);
    return ctx.canvas;
  }

  function foothills() {
    const ctx = surface(960, 65);
    const { box } = brush(ctx);
    const rand = random(52);
    const tau = Math.PI * 2;
    for (const [i, color] of ["#699ecc", "#487fb1", "#2c698c", "#205474"].entries()) {
      for (let x = 0; x < 960; x++) {
        const a = x / 960 * tau;
        const b = 0.45 * Math.sin(a * 3 + i * 1.6) + 0.39 * Math.cos(a * 5 + i) +
          0.12 * Math.sin(13 * a) + 0.04 * Math.cos(31 * a);
        const y = Math.round(37 + i * 7 + b * (15 - i * 2.4) - rand(0, 1 + i * 0.6));
        box(color, x, y, 1, 66 - y);
        if (i >= 2 && rand() > 0.71) {
          const h = Math.floor(rand(1, 6));
          box(color, x, y - h, 1, h);
          box(color, x - 1, y - h + 3, 3, h);
        }
      }
    }
    box("#9adbd5", 0, 64, 960);
    return ctx.canvas;
  }

  function lake() {
    const ctx = surface(640, 44);
    const { box } = brush(ctx);
    const rand = random(108);
    box("#4db7dc", 0, 0, 640, 44);
    box("#38bedd", 0, 9, 640, 35);
    box("#32c9d9", 0, 23, 640, 21);
    for (let i = 0; i < 320; i++) {
      const y = rand(0, 42);
      box(i % 3 === 0 ? "#a9f5e8" : "#419cc966", rand(0, 640), y, rand(2, 16));
    }
    for (let x = 0; x < 640; x++) {
      const h = 2 + Math.sin(x / 16) + 1.5 * Math.cos(x / 10) + rand(-0.5, 0.8);
      box("#408fc3", x, 0, 1, h);
      if (rand() > 0.87) box("#70d8e4", x, h, rand(3, 10));
    }
    return ctx.canvas;
  }

  // Triangular sprays overlap around a visible trunk. Sunlight catches the
  // tips on the left, while the undersides remain in cool shadow.
  function pine(pen, rand, x, foot, h, colors) {
    const [shade, mid, green, light] = colors;
    const y = foot - h;
    const { box, shape } = pen;
    const width = h * rand(0.15, 0.24);
    box(shade, x - Math.floor(h / 47), y, 1 + 2 * Math.floor(h / 47), h);
    shape(shade, [x,y, x + width * 0.64,foot - h * 0.13, x,foot - h * 0.09,
      x - width * 0.7,foot - h * 0.14]);
    const step = Math.max(2, h * 0.08);
    for (let v = h * 0.86; v > 1; v -= step) {
      const b = Math.round(y + v);
      for (const dir of [-1, 1]) {
        const len = Math.max(1, Math.round(width * (0.13 + v / h) * rand(0.74, 1.19)));
        const tip = x + dir * len;
        const top = b - Math.max(2, Math.round(step * rand(1.7, 2.6)));
        const drop = Math.round(rand(0, step * 0.6));
        shape(shade, [x,top, tip,b + drop, x,b - 1]);
        shape(mid, [x,top, tip,b + drop - 1, x,b - step * 0.6]);
        const color = dir < 0 ? green : mid;
        for (let j = 1; j <= len; j += 2) {
          const u = x + j * dir;
          const z = Math.round(top + (b + drop - top) * (j / len) + rand(-1, 1));
          box(color, u, z - 1, 2, rand(1, 4));
          if (j > len * 0.4 && rand() > 0.4) {
            box(dir < 0 ? light : green, u, z - 1, rand(1, 3));
          }
          if (rand() < 0.38) box(shade, u, b + drop - 1, 1, rand(1, 4));
        }
      }
    }
    box(green, x, y, 1, Math.max(2, h / 17));
  }

  function headlands() {
    const ctx = surface(960, 86);
    const pen = brush(ctx);
    const rand = random(388);
    // Two small wooded peninsulas with gently broken reflections.
    for (const [x, w, y] of [[-68,197,57],[332,164,65],[535,231,53],[874,195,57]]) {
      const colors = ["#185473","#226d81","#338a89","#64b695"];
      for (let i = 0; i < w; i++) {
        const h = 10 * Math.sin(Math.PI * i / w);
        pen.box("#3294a8", x + i, y, 1, rand(2, 4) + h * 0.5);
        pen.box(colors[0], x + i, y - h, 1, h + 1);
        if (i % 3 === 0) {
          pine(pen, rand, x + i, y - 1, Math.round(5 + h * rand(1, 3.4)), colors);
        }
      }
      pen.box("#124969", x, y, w);
      for (let j = 0; j < 18; j++) pen.box("#43bccc", x + rand(0, w), y + rand(2, 7), rand(2, 11));
    }
    return ctx.canvas;
  }

  function trees() {
    const ctx = surface(1280, 124);
    const pen = brush(ctx);
    const rand = random(19);
    const far = ["#114261", "#13616d", "#1b8476", "#55a969"];
    const close = ["#112e48", "#114958", "#167164", "#50a663"];
    for (const [x, height] of [[46,91],[386,64],[454,103],[687,76],[754,56],[919,96],[1174,85]]) {
      for (let n = -3; n <= 3; n++) {
        pine(pen, rand, x + 13 * n + rand(-4, 4), 122,
          Math.round(height * rand(0.32, 0.73) - Math.abs(n) * 3), far);
      }
      pine(pen, rand, x - 19, 123, Math.round(height * 0.77), close);
      pine(pen, rand, x, 124, height, close);
      pine(pen, rand, x + 25, 124, Math.round(height * 0.61), close);
    }
    return ctx.canvas;
  }

  function verge() {
    const ctx = surface(640, 38);
    const { box, oval } = brush(ctx);
    const rand = random(251);
    for (let n = 0; n < 240; n++) {
      const x = rand(-5, 650), y = rand(23, 30);
      const r = Math.floor(rand(2, 8));
      oval("#166258", x, y, r + 2, r);
      oval("#41954f", x - 1, y - 2, r, r - 2);
      box("#8ecf45", x - r + 1, y - r, r - 1);
    }
    box("#67ae36", 0, 27, 640, 11);
    box("#b2da3e", 0, 30, 640, 7);
    for (let n = 0; n < 235; n++) {
      const x = rand(0, 640), y = rand(22, 37);
      box(y < 30 ? "#69ae34" : "#81bf2d", x, y, rand(1, 8), 2);
      if (n % 2 === 0) box("#d8eb4c", x - 1, y, rand(1, 4));
    }
    box("#87ae35", 0, 37, 640);
    return ctx.canvas;
  }

  function guardrail() {
    const ctx = surface(144, 18);
    const { box } = brush(ctx);
    for (let x = 8; x < 144; x += 48) {
      box("#303b58", x, 3, 5, 15);
      box("#7388a1", x, 6, 3, 11);
      box("#4b5572", x, 6, 4, 4);
      box("#d1d9ce", x, 9, 1, 8);
    }
    box("#273852", 0, 1, 144, 7);
    box("#fff8d9", 0, 0, 144, 2);
    box("#9faeba", 0, 2, 144, 2);
    box("#d7ded7", 0, 4, 144, 2);
    box("#6e8197", 0, 6, 144);
    for (let x = 10; x < 144; x += 48) {
      box("#565c76", x, 3);
      box("#f4f3dd", x + 1, 3);
    }
    box("#3a4053", 53, 0, 10, 7);
    box("#ff661f", 54, 1, 8, 5);
    box("#ffb31a", 54, 1, 8, 3);
    box("#fff4a3", 54, 1, 8);
    return ctx.canvas;
  }

  function asphalt() {
    const ctx = surface(576, 66);
    const { box } = brush(ctx);
    const rand = random(301);
    box("#494a61", 0, 0, 576, 66);
    box("#34384d", 0, 1, 576, 5);
    box("#636476", 0, 6, 576, 3);
    box("#41445b", 0, 20, 576, 18);
    box("#43455c", 0, 52, 576, 8);
    for (let i = 0; i < 240; i++) {
      box(i % 2 ? "#83839844" : "#292f4944", rand(0, 576), rand(1, 65), rand(2, 17));
    }
    box("#d5c8a0", 0, 0, 576);
    box("#fff1c0", 0, 7, 576, 2);
    box("#fff2c8", 0, 59, 576, 3);
    box("#bbb2a4", 0, 62, 576);
    for (let x = 0; x < 576; x += 96) {
      box("#fffbe1", x, 43, 53, 4);
      box("#b6b4b8", x, 47, 53);
    }
    return ctx.canvas;
  }

  function foreground() {
    const ctx = surface(768, 35);
    const { box } = brush(ctx);
    const rand = random(821);
    box("#9eaa52", 0, 0, 768, 35);
    box("#ccdd4d", 0, 1, 768, 3);
    box("#83bf31", 0, 4, 768, 7);
    box("#4e9a36", 0, 11, 768, 24);
    for (let i = 0; i < 360; i++) {
      const x = rand(0, 768), y = rand(2, 24);
      const c = y < 8 ? "#a9d83a" : "#75bf2b";
      box(c, x, y, rand(3, 19), rand(1, 3));
      box(y < 8 ? "#eef268" : "#add433", x, y, rand(2, 9));
    }
    for (let x = 0; x < 768; x += rand(2, 7)) {
      const y = Math.round(17 + rand(-2, 3) + 4 * Math.sin(x / 24) + 2 * Math.sin(x / 9));
      box("#23703e", x, y, 8, 20);
      box("#358e3d", x - 1, y - 1, 9, 4);
      box("#61ac29", x, y - 1, 5, 2);
      box("#1a553c", x + 1, y + 6, 7, 12);
    }
    for (let i = 0; i < 36; i++) {
      const x = rand(0, 768), y = rand(7, 21);
      box("#397737", x, y, 1, 5);
      box("#458833", x - 2, y + 3, 3);
      box(i % 3 ? "#ffcf28" : "#fff9ec", x - 2, y, 5, 2);
      box(i % 3 ? "#fff56b" : "#fffbe0", x - 1, y - 1, 3);
      box("#ff9929", x, y + 1, 2);
    }
    return ctx.canvas;
  }

  const blue = sky(), white = clouds(), peaks = mountains(), hills = foothills();
  const water = lake(), shores = headlands(), pines = trees(), shrubs = verge();
  const rail = guardrail(), road = asphalt(), grass = foreground();
  const rand = random(23);
  const glints = Array.from({ length: 58 }, () => [rand(0, 530), rand(0.1, 0.9), rand(0, 6.28)]);

  function draw(ctx, width, height, floor, { distance, time }) {
    const horizon = Math.round(height * 0.51);
    const zoom = height / 270;
    const lakeHeight = floor - 36 - horizon;

    function strip(image, top, speed, h = image.height, scale = 1) {
      const w = image.width * scale;
      const x = width / 2 - 240 * scale - distance * speed;
      const start = x - Math.ceil(x / w) * w;
      for (let left = start; left < width; left += w) {
        ctx.drawImage(image, left, top, w, h);
      }
    }

    ctx.drawImage(blue, 0, 0, width, horizon);
    strip(white, 0, 0.009, horizon, Math.sqrt(zoom));
    strip(peaks, 0, 0.022, horizon, Math.sqrt(zoom));
    strip(hills, horizon - 65 * zoom, 0.061, 65 * zoom);
    strip(water, horizon, 0.104, lakeHeight);

    const { box } = brush(ctx);
    for (const [u, v, offset] of glints) {
      const intensity = Math.sin(3 * time + offset);
      if (intensity < 0) continue;
      const y = horizon + v * lakeHeight;
      for (let x = ((u - distance * 0.104) % 530 + 530) % 530; x < width; x += 530) {
        box("#e6fff6", x, y, Math.ceil(6 * intensity));
        if (intensity > 0.97) box("#ffffff", x + 2, y - 1, 1, 3);
      }
    }
    // A distant flock in the open sky.
    for (const [u, v] of [[0,0], [13,-5], [25,2], [-14,6], [9,7]]) {
      const x = Math.round((width * 0.43 + u + width + 92 - (time * 5) % (width + 92)) % (width + 92) - 46);
      const y = Math.round(zoom * 44 + v + 2 * Math.sin(time * 0.9 + u));
      const flap = Math.round(Math.sin(time * 3.4 + u));
      box("#265489", x, y, 3);
      box("#265489", x - 2, y - 1 + flap, 2);
      box("#265489", x + 3, y - 1 + flap, 2);
    }

    const nearZoom = Math.sqrt(zoom);
    strip(shores, horizon - 42 * nearZoom, 0.18, 86 * nearZoom, nearZoom);
    strip(pines, floor - 36 - 124 * nearZoom, 0.48, 124 * nearZoom, nearZoom);
    strip(shrubs, floor - 68, 0.78);
    strip(rail, floor - 49, 1);
    strip(road, floor - 31, 1, 66 * zoom);
    const grassTop = floor - 31 + Math.floor(66 * zoom);
    strip(grass, grassTop, 1.22, Math.max(35, height - grassTop + 1));
  }
  return draw;
}
