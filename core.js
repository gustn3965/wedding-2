// 모든 디자인이 함께 쓰는 기능. 모양은 각 디자인의 CSS가 정한다.
const W = (() => {
  const { groom, bride, wedding, greeting, story, accounts, meta, images } = CONFIG;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** 여는 장면 없이 바로 펼쳐 둔 상태로 보여줄지 */
  const still = calm || CONFIG.useCurtain === false || /[?&]ready/.test(location.search); // ready: 편집기에서 고치는 중
  document.documentElement.classList.toggle('still', still);
  // 분위기 색과 강조색. 고른 강조색이 바탕(--on)과 비슷하면 글씨가 안 보이므로 읽힐 때까지만 조절한다
  const root = document.documentElement;
  root.dataset.theme = CONFIG.theme || 'a';
  if (CONFIG.accent) {
    const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const light = (c) => c.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    const on = light(rgb(getComputedStyle(root).getPropertyValue('--on').trim()));
    let color = rgb(CONFIG.accent);
    const contrast = () => { const l = light(color); return (Math.max(l, on) + 0.05) / (Math.min(l, on) + 0.05); };
    for (let i = 0; i < 24 && contrast() < 4.2; i += 1) color = color.map((v) => v + ((on > 0.2 ? 0 : 255) - v) * 0.07);
    root.style.setProperty('--accent', `rgb(${color.map(Math.round).join(' ')})`);
  }
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => 1 - (1 - t) ** 3;
  /** 전체 진행도 p에서 a~b 구간만 0~1로 떼어낸다 */
  const part = (p, a, b) => ease(clamp((p - a) / (b - a)));

  // 하객이 해외에 있어도 예식은 한국 시간 기준
  const at = new Date(`${wedding.date}T${wedding.time}:00+09:00`);
  const [y, m, d] = wedding.date.split('-').map(Number);
  const [h, min] = wedding.time.split(':').map(Number);
  const week = '일월화수목금토'[new Date(y, m - 1, d).getDay()];
  const today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
  const left = Math.round((Date.parse(wedding.date) - Date.parse(today)) / 864e5);
  const timeText = `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시${min ? ` ${min}분` : ''}`;

  const text = {
    groom: groom.name, bride: bride.name,
    year: y, month: m, day: d, week: `${week}요일`, time: timeText,
    date: `${y}년 ${m}월 ${d}일 ${week}요일`,
    dateDot: `${y}. ${m}. ${d}`,
    dday: left > 0 ? `D-${left}` : left === 0 ? 'D-DAY' : `D+${-left}`,
    ddayLine: left > 0 ? `${left}일 남았어요` : left === 0 ? '바로 오늘이에요' : '함께해 주셔서 고맙습니다',
    venue: wedding.venue, hall: wedding.hall, address: wedding.address, tel: wedding.tel,
    namesEn: groom.nameEn && bride.nameEn ? `${groom.nameEn} & ${bride.nameEn}` : '',
    storyTitle: story.title, story: story.content,
    greetingTitle: greeting.title, greeting: greeting.content,
  };

  let toastTimer;
  function toast(message) {
    const t = $('.toast') || document.body.appendChild(el('div', 'toast'));
    t.setAttribute('role', 'status');
    t.textContent = message;
    requestAnimationFrame(() => t.classList.add('on'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('on'), 2200);
  }
  async function copy(value, message) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const area = document.body.appendChild(el('textarea'));
      area.value = value;
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    toast(message);
  }

  function parents(box) {
    [[groom, '신랑', '아들'], [bride, '신부', '딸']].forEach(([p, title, child]) => {
      const row = el('p');
      const lead = el('span');
      const list = { host: [[p.host]], none: [] }[p.family] || [[p.father, p.fatherDeceased], [p.mother, p.motherDeceased]];
      const people = list.filter(([n]) => n);
      people.forEach(([n, gone], i) => {
        if (i) lead.append(' · ');
        if (gone) lead.append(deceased(), ' ');
        lead.append(n);
      });
      lead.append(people.length ? `의 ${p.child || child} ` : `${title} `);
      row.append(lead, el('b', '', p.name));
      box.append(row);
    });
  }
  /** 고인 표시: 故 글자나 국화 그림. 꽃 글자는 폰에 따라 네모로 깨져서 그림으로 그린다 */
  function deceased() {
    if (CONFIG.deceasedMark !== 'flower') return '故';
    const mark = el('span', 'mum');
    mark.setAttribute('role', 'img');
    mark.setAttribute('aria-label', '고인');
    const petals = (n, r, size) => Array.from({ length: n }, (_, i) => `<ellipse cy="${-r}" rx="${size}" ry="${r * 0.62}" transform="rotate(${(360 / n) * i})"/>`).join('');
    mark.innerHTML = `<svg viewBox="-12 -12 24 24" aria-hidden="true"><g fill="#fff" stroke="#7a7464" stroke-width=".9">${petals(11, 6.8, 2.2)}${petals(7, 3.4, 1.6)}</g><circle r="2.2" fill="#e3bd4e"/></svg>`;
    return mark;
  }

  function calendar(box) {
    const grid = el('div', 'cal');
    [...'일월화수목금토'].forEach((w) => grid.append(el('span', 'cal-w', w)));
    const first = new Date(y, m - 1, 1).getDay();
    const last = new Date(y, m, 0).getDate();
    for (let n = 1; n <= last; n += 1) {
      const cell = el('span', n === d ? 'cal-d is-day' : 'cal-d', n);
      if (n === 1) cell.style.gridColumnStart = first + 1;
      if (n === d) cell.setAttribute('aria-label', `${d}일 결혼식`);
      grid.append(cell);
    }
    box.append(grid);
  }

  function accountList(side) {
    const list = el('ul', 'acc');
    accounts[side].forEach((a) => {
      const li = el('li');
      const info = el('div');
      info.append(el('span', 'acc-who', `${a.role} ${a.name}`), el('span', 'acc-no', a.bank), el('span', 'acc-no num', a.number));
      const btn = el('button', 'acc-copy', '복사');
      btn.type = 'button';
      btn.setAttribute('aria-label', `${a.role} ${a.name} 계좌번호 복사`);
      btn.onclick = () => copy(`${a.bank} ${a.number} ${a.name}`, '계좌번호를 복사했어요');
      li.append(info, btn);
      list.append(li);
    });
    return list;
  }

  // 사진 크게 보기
  function openPhoto(list, start, alt = '웨딩 사진') {
    const box = el('dialog', 'viewer');
    const strip = el('div', 'viewer-strip');
    list.forEach((src, i) => {
      const img = el('img');
      img.src = src;
      img.alt = `${alt} ${i + 1}`;
      strip.append(img);
    });
    const count = el('p', 'viewer-count');
    const close = el('button', 'viewer-close', '닫기');
    close.type = 'button';
    close.onclick = () => box.close();
    const step = (n) => strip.scrollBy({ left: n * strip.clientWidth, behavior: calm ? 'auto' : 'smooth' });
    const update = () => { count.textContent = `${Math.round(strip.scrollLeft / strip.clientWidth) + 1} / ${list.length}`; };
    strip.onscroll = update;
    box.onkeydown = (e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); };
    box.onclose = () => box.remove();
    box.append(strip, count, close);
    document.body.append(box);
    box.showModal();
    strip.scrollLeft = start * strip.clientWidth;
    update();
  }
  function photo(i, cls, list = images.gallery) {
    const btn = el('button', cls);
    btn.type = 'button';
    btn.setAttribute('aria-label', `웨딩 사진 ${i + 1} 크게 보기`);
    const img = el('img');
    img.src = list[i];
    img.alt = '';
    btn.append(img);
    btn.onclick = () => openPhoto(list, i);
    return btn;
  }
  /** 약도: 글씨가 들어간 경우가 많아 자르지 않고 통째로 보여준다 */
  function placePhoto() {
    const btn = el('button', 'map-photo');
    btn.type = 'button';
    btn.setAttribute('aria-label', '약도 크게 보기');
    const img = el('img');
    img.src = images.location;
    img.alt = `${wedding.venue} 약도`;
    btn.append(img);
    btn.onclick = () => openPhoto([images.location], 0, '약도');
    return btn;
  }

  function saveCalendar() {
    const utc = (t) => t.toISOString().replace(/[-:]|\.\d+/g, '');
    const clean = (s) => s.replace(/[\;,]/g, '\\$&');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//hamangcard//KO', 'BEGIN:VEVENT', `UID:${wedding.date}@hamangcard.com`,
      `DTSTAMP:${utc(new Date())}`, `DTSTART:${utc(at)}`, `DTEND:${utc(new Date(+at + 72e5))}`, `SUMMARY:${clean(`${groom.name} ♥ ${bride.name} 결혼식`)}`,
      `LOCATION:${clean(`${wedding.venue} ${wedding.hall} ${wedding.address}`)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = el('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = 'wedding.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('캘린더 파일을 저장했어요');
  }

  /** 길게 늘인 칸을 지나가는 정도를 0~1로 알려준다 */
  function onScroll(target, draw) {
    // 폰 주소창이 접히면 innerHeight가 바뀌어 장면이 튄다. 화면에 붙어 있는 칸이 있으면 그 높이로 잰다
    const pinned = [...target.children].find((n) => getComputedStyle(n).position === 'sticky');
    let now = null;
    let last = 0;
    let running = false;
    // 빠르게 넘겨도 장면이 건너뛰지 않게 스크롤을 짧게 뒤따라간다
    const run = (time) => {
      const r = target.getBoundingClientRect();
      const to = clamp(-r.top / Math.max(1, r.height - (pinned ? pinned.offsetHeight : innerHeight)));
      const away = r.bottom < -200 || r.top > innerHeight + 200;
      if (away && now === to) { running = false; return; }
      now = now === null || away ? to : now + (to - now) * (1 - Math.exp(-clamp(time - last, 0, 50) / 70));
      if (Math.abs(to - now) < 0.0005) now = to;
      last = time;
      running = now !== to;
      draw(now, r);
      if (running) requestAnimationFrame(run);
    };
    const queue = () => { if (!running) { running = true; last = performance.now() - 16; requestAnimationFrame(run); } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    run(performance.now());
  }

  function reveal() {
    if (calm) return;
    const seen = new IntersectionObserver((list) => list.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
    }), { rootMargin: '0px 0px -12% 0px' });
    $$('[data-in]').forEach((n) => { n.classList.add('wait'); seen.observe(n); });
  }

  function fill() {
    // 이름이 길면 큰 글씨를 줄인다: 세 글자 두 명이 기준
    const [a, b] = [groom.name.length, bride.name.length];
    document.documentElement.style.setProperty('--fit', Math.min(1, 6.6 / (a + b)));
    document.documentElement.style.setProperty('--fit-one', Math.min(1, 3.6 / Math.max(a, b)));
    // 비워 둔 항목은 칸째로 없앤다
    const has = {
      greeting: greeting.content, story: story.content || images.story.length, gallery: images.gallery.length,
      place: images.location, tel: wedding.tel, accounts: accounts.groom.length || accounts.bride.length,
    };
    $$('[data-if]').forEach((n) => { if (!has[n.dataset.if]) n.remove(); });
    $$('[data-t]').forEach((n) => { if (text[n.dataset.t]) n.textContent = text[n.dataset.t]; else n.remove(); });
    $$('[data-story-photos]').forEach((n) => (images.story.length ? n.append(...images.story.map((_, i) => photo(i, '', images.story))) : n.remove()));
    $$('[data-place-photo]').forEach((n) => (images.location ? n.append(placePhoto()) : n.remove()));
    $$('[data-hero]').forEach((n) => { n.src = images.hero; });
    $$('[data-parents]').forEach(parents);
    $$('[data-calendar]').forEach(calendar);
    $$('[data-accounts]').forEach((n) => (accounts[n.dataset.accounts].length ? n.append(accountList(n.dataset.accounts)) : n.closest('details').remove()));
    $$('[data-map]').forEach((n) => { n.href = wedding.mapLinks[n.dataset.map]; n.target = '_blank'; n.rel = 'noopener'; });
    $$('[data-copy-address]').forEach((n) => { n.onclick = () => copy(wedding.address, '주소를 복사했어요'); });
    $$('[data-save]').forEach((n) => { n.onclick = saveCalendar; });
    document.title = meta.title || `${groom.name} ♥ ${bride.name} 결혼합니다`;
  }

  /** 저절로 열리는 장면: first 뒤에, 대표 사진이 준비되면(늦어도 3.5초) html에 go를 붙인다. cover를 누르면 바로 연다 */
  async function openWhen(first, cover) {
    if (still) return;
    const go = () => root.classList.add('go');
    cover.onclick = go;
    const pause = (ms) => new Promise((r) => { setTimeout(r, ms); });
    await Promise.all([first(pause), Promise.race([$('[data-hero]').decode().catch(() => {}), pause(3500)])]);
    go();
  }

  return { openWhen, $, $$, el, at, calm, still, clamp, part, text, images, photo, placePhoto, calendar, accountList, parents, saveCalendar, copy, onScroll, reveal, fill };
})();
