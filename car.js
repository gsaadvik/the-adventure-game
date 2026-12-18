function createCar() {
  const { surface, brush } = Pixels;
  const ink = "#11162c", black = "#0b1022", dark = "#680f2e";
  const red = "#f02432", sun = "#ff5a45", cherry = "#be1232";
  const body = surface(150, 52);
  const { box, shape, oval } = brush(body);

  // Silhouette, roofline, rear deck and hood.
  shape(ink, [1,18, 4,16, 22,14, 44,2, 52,0, 78,0, 85,2, 109,15,
    135,18, 144,21, 147,24, 147,30, 150,33, 150,43, 145,46,
    12,46, 2,42, 0,39, 0,33, 2,31]);
  shape(red, [3,19, 25,15, 46,4, 52,2, 78,2, 85,4, 108,17,
    135,20, 143,23, 145,26, 145,32, 148,34, 148,41, 140,43,
    14,43, 3,39, 2,33, 4,31]);
  shape(sun, [4,18, 24,15, 46,3, 52,2, 78,2, 85,4, 108,17,
    135,20, 142,23, 117,21, 103,19, 28,19, 4,21]);
  box("#ffac76", 50, 2, 30);
  box("#ffdfab", 53, 2, 14);
  box("#ffb47d", 8, 18, 14);
  shape("#ffb47d", [109,17, 135,20, 141,22, 133,21, 106,18]);

  // Glass, reflected sky, pillars, seals and mirror.
  shape(ink, [26,18, 48,5, 53,4, 79,4, 85,6, 107,18, 106,20, 26,20]);
  shape("#233254", [32,18, 50,6, 78,6, 83,7, 102,18]);
  shape("#426893", [33,17, 50,6, 78,6, 84,8, 99,17, 85,15, 63,14, 41,16]);
  shape("#78b4d2", [36,16, 51,6, 75,6, 64,12, 54,12, 40,16]);
  shape("#97d9e3", [59,6, 67,6, 56,13, 48,14]);
  shape("#78b4d2", [69,6, 78,6, 84,8, 97,16, 90,14, 82,11, 62,11]);
  shape("#a9e4e9", [84,8, 100,17, 96,17, 82,8]);
  shape(ink, [52,5, 57,5, 54,19, 48,19]);
  shape("#283153", [56,6, 57,6, 55,18, 54,18]);
  shape("#294164", [62,6, 64,6, 60,12, 59,12]);
  shape("#172039", [59,17, 60,13, 65,13, 66,17, 70,18, 59,18]);
  box(ink, 89, 16, 10, 5);
  box(ink, 91, 15, 6);
  box(cherry, 90, 17, 8, 2);
  box(sun, 91, 16, 6);
  box("#ffd38d", 92, 16, 3);

  // Bodywork and lower rocker, shaded as a single piece across the doors.
  shape("#ff3d37", [6,21, 104,21, 131,22, 137,26, 105,25, 96,27,
    42,27, 34,24, 6,25]);
  box("#ff7955", 46, 21, 42);
  box("#ff8e5d", 14, 21, 20);
  shape(cherry, [2,31, 21,30, 43,32, 93,32, 108,29, 145,30, 148,35,
    148,41, 13,43, 3,39]);
  shape("#941032", [4,35, 29,37, 94,38, 112,34, 147,35, 147,41,
    125,43, 22,43, 5,40]);
  box(dark, 3, 31, 142, 2);
  box(ink, 7, 32, 136);
  box("#ff5041", 46, 34, 54);
  box("#ff3836", 46, 40, 56, 2);
  box("#ff8653", 47, 40, 46);
  box(dark, 46, 42, 55);
  box(ink, 43, 44, 62);
  box(cherry, 49, 22, 1, 9);
  box(dark, 49, 33, 1, 4);
  box(dark, 50, 37, 2, 1);
  box(dark, 52, 38, 44);
  box(dark, 96, 36, 1, 3);
  box(dark, 97, 33, 1, 3);
  box(cherry, 98, 21, 1, 10);
  box(dark, 53, 24, 8, 2);
  box(ink, 54, 24, 6);
  box(sun, 54, 26, 5);

  // Spoiler, tail lights, exhaust, headlight and front splitter.
  shape(ink, [2,11, 15,11, 19,13, 19,15, 12,15, 13,18, 6,18, 5,15, 2,15]);
  box(red, 4, 12, 11, 2);
  box("#ff9661", 4, 12, 10);
  box(ink, 2, 22, 12, 7);
  box("#a4193b", 3, 23, 10, 5);
  box("#ff5536", 3, 23, 7, 3);
  box("#ffbc53", 3, 23, 6);
  box("#fff5b1", 11, 23, 2, 3);
  box(ink, 1, 35, 8, 3);
  box("#fc4534", 9, 35, 4, 2);
  box(ink, 0, 40, 12, 4);
  box("#8384a1", 1, 40, 6);
  box("#434665", 1, 41, 7);
  shape(ink, [130,22, 143,22, 147,26, 147,30, 134,30, 130,26]);
  shape("#ffad40", [132,23, 142,23, 145,25, 145,29, 135,29, 132,26]);
  shape("#fff5a0", [134,23, 142,23, 145,25, 145,28, 137,28]);
  box("#ffffed", 137, 24, 7, 3);
  box("#ffb53e", 131, 30, 4);
  box("#ff7651", 137, 31, 8);
  box(red, 131, 33, 17, 7);
  box(sun, 140, 33, 7);
  box(ink, 139, 35, 9, 4);
  box("#ffac36", 134, 35, 4, 3);
  box("#fff3b6", 134, 35, 3, 2);
  box(cherry, 132, 40, 16);
  box("#ff7550", 133, 41, 15);
  box(ink, 132, 43, 17, 2);

  const axles = [31, 115];
  const radius = 13;
  for (const x of axles) {
    oval(cherry, x, 38, 16, 16);
    oval(sun, x, 38, 15, 16);
    oval(dark, x, 39, 15, 16);
    oval(black, x, 39, 15, 15);
    // Trim the arches below the sill. The wheels stay planted as the body moves.
    body.clearRect(x - 17, 46, 35, 6);
  }

  const tire = surface(27, 27);
  const rubber = brush(tire);
  rubber.oval(black, 13, 13, 13, 13);
  rubber.oval("#333246", 13, 12, 12, 11);
  rubber.oval("#1d2034", 13, 13, 12, 11);
  rubber.oval("#0c1022", 13, 13, 10, 10);
  rubber.oval("#80849a", 13, 13, 9, 9);
  rubber.oval("#e1e4e4", 13, 12, 9, 8);
  rubber.oval("#454762", 13, 13, 8, 8);
  rubber.oval("#1b2036", 13, 13, 7, 7);
  rubber.box("#fcf6dc", 10, 4, 7);

  // Precompute one fifth of a revolution. Five spokes make this periodic.
  const rims = Array.from({ length: 48 }, (_, frame) => {
    const rim = surface(19, 19);
    const metal = brush(rim);
    for (let i = 0; i < 5; i++) {
      const angle = (i + frame / 48) * Math.PI * 2 / 5;
      const c = Math.cos(angle), s = Math.sin(angle);
      const spoke = [1,-1, 8,-2, 8,1, 1,2].map((a, j, p) =>
        9.5 + (j % 2 ? p[j - 1] * s + a * c : a * c - p[j + 1] * s));
      metal.shape("#7b839e", spoke.map((v, j) => v + j % 2));
      metal.shape("#e2e6ef", spoke);
    }
    metal.oval("#959aae", 9, 9, 3, 3);
    metal.oval("#313449", 9, 9, 2, 2);
    metal.oval("#ff633a", 9, 9, 1, 1);
    return rim.canvas;
  });

  const shadow = surface(166, 11);
  const ground = brush(shadow);
  ground.oval("#171b3844", 83, 5, 82, 5);
  ground.oval("#17172fc7", 83, 5, 75, 3);
  ground.box("#111428", 23, 4, 116, 3);

  return function drawCar(ctx, center, floor, { time, distance }) {
    const x = center - 75 + 2 * Math.sin(1.4 * time);
    const y = floor - 51;
    const bounce = 0.45 * Math.sin(12 * time) + 0.24 * Math.sin(19 * time);
    const phase = (distance / (2 * Math.PI * radius) * 5) % 1;
    const rim = rims[Math.floor(phase * rims.length)];
    ctx.drawImage(shadow.canvas, x - 8, floor - 5);
    ctx.drawImage(body.canvas, x, y + bounce);
    for (const axle of axles) {
      ctx.drawImage(tire.canvas, x + axle - 13, y + 25);
      ctx.drawImage(rim, x + axle - 9, y + 29);
    }
  };
}
