// Small raster drawing helpers. Art is built at sprite resolution, then scaled
// with nearest-neighbor sampling on the display canvas.
const Pixels = (() => {
  function surface(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas.getContext("2d");
  }

  function random(seed) {
    return (min = 0, max = 1) => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return min + (max - min) * seed / 4294967296;
    };
  }

  function brush(ctx) {
    function box(color, x, y, w = 1, h = 1) {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    }

    // Rasterize polygons with integer scanlines for crisp stepped silhouettes.
    function shape(color, points) {
      const ys = points.filter((_, i) => i % 2);
      const bottom = Math.max(...ys);
      for (let y = Math.floor(Math.min(...ys)); y < bottom; y++) {
        const xs = [];
        const row = y + 0.5;
        for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
          const a = points[i + 1], b = points[j + 1];
          if ((a > row) !== (b > row)) {
            xs.push(points[i] + (points[j] - points[i]) * (row - a) / (b - a));
          }
        }
        xs.sort((a, b) => a - b);
        for (let i = 0; i < xs.length; i += 2) {
          box(color, Math.round(xs[i]), y, Math.round(xs[i + 1]) - Math.round(xs[i]));
        }
      }
    }

    function oval(color, x, y, rx, ry) {
      for (let i = -ry; i <= ry; i++) {
        const half = Math.round(rx * Math.sqrt(1 - (i / (ry + 0.25)) ** 2));
        box(color, x - half, y + i, 2 * half + 1);
      }
    }
    return { box, shape, oval };
  }

  return { surface, random, brush };
})();
