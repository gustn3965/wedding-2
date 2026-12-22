W.fill();
const open = W.$('#open');
if (!W.calm) W.onScroll(open, (_, r) => open.style.setProperty('--slide', `${W.clamp(-r.top / r.height) * -7}%`));

// 예식까지 남은 시간. 지난 뒤에는 인사말로 바뀐다
const count = W.$('#count');
const cells = ['일', '시간', '분', '초'].map((unit) => {
  const box = W.el('div');
  const num = W.el('b');
  box.append(num, W.el('span', '', unit));
  count.append(box);
  return num;
});
const tick = () => {
  const s = Math.floor((W.at - Date.now()) / 1000);
  if (s < 0) { count.replaceChildren(W.el('p', '', W.text.ddayLine)); clearInterval(timer); return; }
  [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach((n, i) => { cells[i].textContent = n; });
};
const timer = setInterval(tick, 1000);
tick();

// 꽃잎: 떨어지다가 종이의 둥근 가장자리에 닿으면 그 자리에 쌓인다
const canvas = W.$('#petals');
const ctx = canvas.getContext('2d');
const BEND = 46;
const rand = (a, b) => a + Math.random() * (b - a);
const sprites = getComputedStyle(document.documentElement).getPropertyValue('--petals').split(',').flatMap((color) => [0, 2.5].map((blur) => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.translate(32, 32);
  if (blur) g.filter = `blur(${blur}px)`;
  g.fillStyle = color.trim();
  g.beginPath();
  g.moveTo(0, 22);
  g.bezierCurveTo(-20, 8, -17, -16, -5, -21);
  g.quadraticCurveTo(0, -16, 5, -21);
  g.bezierCurveTo(17, -16, 20, 8, 0, 22);
  g.fill();
  g.strokeStyle = 'rgb(184 98 106 / .28)';
  g.beginPath();
  g.moveTo(0, 19);
  g.quadraticCurveTo(3, 2, 0, -10);
  g.stroke();
  return c;
}));
let w = 0;
let h = 0;
const edge = (x) => h - 20 - BEND + BEND * (1 - Math.sqrt(Math.max(0, 1 - ((x - w / 2) / (w / 2)) ** 2)));
const make = (y) => {
  const near = Math.random() < 0.18;
  return { x: rand(-0.1, 1) * w, y, size: near ? rand(34, 46) : rand(13, 24), speed: near ? rand(62, 84) : rand(26, 46), sway: rand(12, 34), phase: rand(0, 7), turn: rand(-1, 1), flip: rand(0.7, 1.6), near, img: sprites[Math.floor(rand(0, 4)) * 2 + (near ? 1 : 0)] };
};
const rest = (x) => ({ x, y: edge(x) + rand(-3, 5), size: rand(13, 22), angle: rand(0, 6.3), flat: rand(0.45, 0.85), img: sprites[Math.floor(rand(1, 3)) * 2] });
let falling = [];
let resting = [];
const draw = (p, x, y, angle, flat) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(1, flat);
  ctx.drawImage(p.img, -p.size / 2, -p.size / 2, p.size, p.size);
  ctx.restore();
};
const paint = (t) => {
  ctx.clearRect(0, 0, w, h);
  resting.forEach((p) => draw(p, p.x, p.y, p.angle, p.flat));
  falling.forEach((p) => draw(p, p.x + Math.sin(t * 0.9 + p.phase) * p.sway, p.y, p.phase + t * p.turn, 0.35 + 0.65 * Math.abs(Math.cos(t * p.flip + p.phase))));
};
const setup = () => {
  if (w === canvas.clientWidth) return; // 주소창이 접힐 때 꽃잎이 튀지 않게 폭이 바뀔 때만
  w = canvas.clientWidth;
  h = canvas.clientHeight;
  const dpr = Math.min(2, devicePixelRatio);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);
  falling = Array.from({ length: 24 }, () => make(rand(-0.1, 0.8) * h));
  resting = Array.from({ length: 16 }, () => rest(rand(0.04, 0.96) * w));
  paint(0);
};
setup();
addEventListener('resize', setup);

let last = 0;
let visible = true;
const frame = (now) => {
  if (!visible) return;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  falling.forEach((p, i) => {
    p.y += p.speed * dt;
    p.x += 7 * dt;
    const x = p.x + Math.sin((now / 1000) * 0.9 + p.phase) * p.sway;
    const landed = !p.near && x > 0 && x < w && p.y > edge(x);
    if (landed && resting.length < 46) resting.push({ ...rest(x), img: p.img, size: p.size });
    if (landed || p.y > h + 30) falling[i] = make(-30);
  });
  paint(now / 1000);
  requestAnimationFrame(frame);
};
if (!W.calm) {
  new IntersectionObserver(([e]) => {
    const start = e.isIntersecting && (!visible || !last);
    visible = e.isIntersecting;
    if (start) { last = performance.now(); requestAnimationFrame(frame); }
  }).observe(canvas);
}

W.$('#album')?.append(...W.images.gallery.map((_, i) => W.photo(i)));
W.reveal();
