W.fill();
const stage = W.$('.stage');
const set = (k, v) => stage.style.setProperty(k, v);
const pops = W.$$('.pop');
const draw = (p) => {
  const open = W.part(p, 0.04, 0.6);
  set('--tilt', `${-80 + 58 * open}deg`);
  set('--top', `${19 + 53 * open}%`);
  set('--wall', `${-89 + 89 * open}deg`);
  set('--show', p > 0.05 ? 1 : 0);
  set('--sky', open > 0.53 ? 0.92 : 0); // 움직이는 구름은 아이폰 사파리에서 표지 앞으로 비쳐서, 하늘이 앞을 볼 때만 보인다
  set('--hint', 1 - W.clamp(p * 8));
  set('--title', W.part(p, 0.55, 0.8));
  pops.forEach((n, i) => n.style.setProperty('--a', `${-89 + 89 * W.part(p, 0.16 + i * 0.09, 0.58 + i * 0.1)}deg`));
};
if (W.still) draw(1); else W.onScroll(W.$('#open'), draw);

// 사진 더미: 맨 위 사진을 옆으로 밀면 맨 뒤로 간다
const pile = W.$('#pile');
if (pile) {
  const shots = W.images.gallery.map((_, i) => W.photo(i, 'shot'));
  pile.append(...shots);
  const layout = () => shots.forEach((s, i) => {
    s.style.zIndex = shots.length - i;
    s.style.transform = `translate(${i * 5}px, ${i * 7}px) rotate(${[-2, 3, -4, 5, -3, 2][i % 6] * (i ? 1 : 0.6)}deg)`;
    s.style.opacity = i < 4 ? 1 : 0;
    s.tabIndex = i ? -1 : 0;
  });
  const next = (dir) => {
    const top = shots.shift();
    top.style.transform = `translate(${dir * 130}%, 20px) rotate(${dir * 16}deg)`;
    shots.push(top);
    setTimeout(layout, 230);
  };
  layout();
  let x0 = null;
  let moved = false;
  pile.addEventListener('pointerdown', (e) => { x0 = e.clientX; moved = false; });
  pile.addEventListener('pointermove', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0;
    if (Math.abs(dx) > 6) moved = true;
    if (moved) { shots[0].style.transition = 'none'; shots[0].style.transform = `translate(${dx}px, 0) rotate(${dx / 18}deg)`; }
  });
  const drop = (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0;
    x0 = null;
    shots[0].style.transition = '';
    if (e.type === 'pointerup' && Math.abs(dx) > 50) next(Math.sign(dx)); else layout();
  };
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
  pile.addEventListener('click', (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); } }, true);
  pile.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { next(e.key === 'ArrowRight' ? 1 : -1); shots[0].focus(); } });
}
W.reveal();
