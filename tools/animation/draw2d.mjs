const ink = '#44344a';
const lerp = (a, b, w) => a + (b - a) * w;
const clamp = (n, max = 1) => Math.max(0, Math.min(max, n));
const smooth = n => { const w = clamp(n); return w * w * (3 - 2 * w); };

function paint(ctx, color, edge, width = 2) {
  if (color) { ctx.fillStyle = color; ctx.fill(); }
  if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = width; ctx.stroke(); }
}

function oval(ctx, x, y, rx, ry, color, edge, tilt = 0, width = 2) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2);
  paint(ctx, color, edge, width);
}

function box(ctx, x, y, w, h, r, color, edge, width = 2) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  paint(ctx, color, edge, width);
}

function polygon(ctx, points, color, edge, width = 2) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  paint(ctx, color, edge, width);
}

function line(ctx, points, color = ink, width = 3) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function curve(ctx, from, bend, to, color, width = 3) {
  ctx.beginPath();
  ctx.moveTo(...from);
  ctx.quadraticCurveTo(...bend, ...to);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function fade(ctx, top, bottom, y0, y1) {
  const color = ctx.createLinearGradient(0, y0, 0, y1);
  color.addColorStop(0, top);
  color.addColorStop(1, bottom);
  return color;
}

function sparkle(ctx, x, y, r, color) {
  polygon(ctx, [[x,y-r],[x+r*.24,y-r*.24],[x+r,y],[x+r*.24,y+r*.24],[x,y+r],[x-r*.24,y+r*.24],[x-r,y],[x-r*.24,y-r*.24]], color);
}

export { ink, lerp, clamp, smooth, paint, oval, box, polygon, line, curve, fade, sparkle };
