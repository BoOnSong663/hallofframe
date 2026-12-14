/* BBS888 Hall of Fame - perf.js (ฉบับรวม รอบ 1-3)
   ต้องวางหลังสคริปต์หลัก: ... init(); </script><script src="perf.js"></script></body> */
(function () {
  const H = document.documentElement, g = id => document.getElementById(id);
  const rm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const touch = matchMedia('(hover:none)').matches;
  const inGate = () => document.body.classList.contains('gate');

  // ---------- เอียงการ์ด + โฮโลแกรม + สปอตไลต์ (throttle ด้วย rAF) ----------
  const spot = document.querySelector('.spot');
  let pm = 0, ex = 0, ey = 0, et = null;
  document.addEventListener('pointermove', e => {
    ex = e.clientX; ey = e.clientY; et = e.target;
    if (pm) return;
    pm = requestAnimationFrame(() => {
      pm = 0;
      if (spot) spot.style.transform = `translate(${ex - 260}px,${ey - 260}px)`;
      const t = et && et.closest && et.closest('.tl'); if (!t) return;
      const f = t.querySelector('.fut'); if (!f) return;
      const r = t.getBoundingClientRect(), x = (ex - r.left) / r.width, y = (ey - r.top) / r.height;
      f.style.setProperty('--rx', ((.5 - y) * 18).toFixed(1) + 'deg');
      f.style.setProperty('--ry', ((x - .5) * 18).toFixed(1) + 'deg');
      f.style.setProperty('--mx', (x * 100).toFixed(0) + '%');
      f.style.setProperty('--my', (y * 100).toFixed(0) + '%');
    });
  }, { passive: true });
  document.addEventListener('pointerleave', e => {
    if (e.target.classList && e.target.classList.contains('tl')) {
      const f = e.target.querySelector('.fut');
      if (f) { f.style.setProperty('--rx', '0deg'); f.style.setProperty('--ry', '0deg'); }
    }
  }, true);

  // ---------- อนุภาคทอง/คอนเฟตติ: สไปรท์เรืองแสงแทน shadowBlur ----------
  if (!rm) {
    const SP = document.createElement('canvas'); SP.width = SP.height = 32;
    (function () {
      const x = SP.getContext('2d'), r = x.createRadialGradient(16, 16, 0, 16, 16, 16);
      r.addColorStop(0, 'rgba(255,245,180,1)'); r.addColorStop(.3, 'rgba(255,207,90,.55)'); r.addColorStop(1, 'rgba(255,207,90,0)');
      x.fillStyle = r; x.fillRect(0, 0, 32, 32);
    })();
    const dpr = Math.min(devicePixelRatio || 1, 1.5);

    function mkLoop(c, n, fall, cone) {
      const x = c.getContext('2d'); let w = 0, h = 0, P = [];
      const mk = i => {
        const cf = cone && Math.random() < .28,
          px = cf ? Math.random() * w : cone ? w * (.5 + (Math.random() - .5) * (.2 + .5 * Math.random() * (i ? 1 : .4))) : Math.random() * w;
        return { cf, x: px, y: i ? Math.random() * h : (fall ? -5 : h + 10), r: Math.random() * 1.5 + .4,
          v: (Math.random() * .5 + .2) * (fall ? 1 : -1) * (cf ? 1.8 : 1), d: Math.random() * 7, a: Math.random() * .7 + .25,
          hue: [45, 0, 200, 50, 330][Math.random() * 5 | 0] };
      };
      return function () {
        const cw = c.clientWidth, ch = c.clientHeight;
        if (cw !== w || ch !== h) {
          w = cw; h = ch; c.width = w * dpr; c.height = h * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
          P = Array.from({ length: Math.min(n, Math.round(w / (cone ? 6 : 16))) }, () => mk(1));
        }
        if (!w || !h) return;
        x.clearRect(0, 0, w, h);
        for (const p of P) {
          p.y += p.v; p.d += .04; p.x += Math.sin(p.d) * .25;
          if (p.y < -10 || p.y > h + 10) Object.assign(p, mk(0));
          if (p.cf) {
            x.save(); x.globalAlpha = 1; x.translate(p.x, p.y); x.rotate(p.d * 2); x.scale(1, Math.cos(p.d * 3));
            x.fillStyle = `hsl(${p.hue},90%,60%)`; x.fillRect(-3, -2, 6, 4); x.restore(); continue;
          }
          const tw = .5 + .5 * Math.sin(p.d * 3), s = p.r * 5 + 6;
          x.globalAlpha = Math.min(1, p.a * (cone ? tw : 1) * .9 * 1.3);
          x.drawImage(SP, p.x - s / 2, p.y - s / 2, s, s);
        }
        x.globalAlpha = 1;
      };
    }

    const k = touch ? .6 : 1;
    const a = mkLoop(g('em'), Math.round(60 * k), false, false), b = mkLoop(g('gd'), Math.round(200 * k), true, true);
    let stageVis = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => { stageVis = es[0].isIntersecting; }).observe(g('stage'));
    }
    (function loop() {
      if (!document.hidden && !inGate()) { a(); if (!g('stage').hidden && stageVis) b(); }
      requestAnimationFrame(loop);
    })();
  }

  // ---------- ที่นั่งผู้ชม: หยุด animation เมื่อมองไม่เห็น ----------
  if ('IntersectionObserver' in window) {
    const s = g('seats');
    new IntersectionObserver(es => s.classList.toggle('off', !es[0].isIntersecting)).observe(s);
  }

  // ---------- เสียงปรบมือตอนเข้าหอ: ลดจำนวน node จาก 230 เหลือ 70 (ไม่ต้องแก้ index.html) ----------
  try {
    if (typeof SFX !== 'undefined' && SFX.hall) {
      SFX.hall = function () {
        if (!AC_ || mute) return; const t = AC_.currentTime;
        [0, .25, .5].forEach(d => { nz(t + d, 'lowpass', 120, 1, .7, .01, .5); tone(t + d, 70, .25, .005, .4, 'sine', 40); });
        const b = t + 1.05; tone(b, 1318, .06, .003, 1.6); tone(b, 1976, .03, .003, 1.2); tone(b, 3520, .015, .003, .8);
        const p = t + 1.1; nz(p, 'bandpass', 2500, .4, .06, 1.2, 4.5);
        for (let i = 0; i < 70; i++) {
          const u = p + 5 * Math.pow(Math.random(), .8);
          nz(u, 'bandpass', 1200 + Math.random() * 2500, 1.2, .12 * (1 - (u - p) / 6), .001, .04 + Math.random() * .04);
        }
      };
    }
  } catch (e) {}

  // ---------- ตาข่ายนิรภัย: fps ต่ำต่อเนื่อง -> เปิดโหมดประหยัดอัตโนมัติ ----------
  setTimeout(function () {
    let n = 0, t0 = performance.now(), bad = 0;
    (function chk(t) {
      if (H.classList.contains('lite')) return;
      if (document.hidden) { n = 0; t0 = t; bad = 0; return requestAnimationFrame(chk); }
      n++;
      if (t - t0 >= 1000) {
        const fps = n * 1000 / (t - t0); n = 0; t0 = t;
        bad = fps < 35 ? bad + 1 : 0;
        if (bad >= 3) { H.classList.add('lite'); return; }
      }
      requestAnimationFrame(chk);
    })(performance.now());
  }, 6000);
})();
