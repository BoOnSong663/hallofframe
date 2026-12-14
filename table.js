/* BBS888 - แท็บตารางคะแนน (เก็บใน Google Sheet เดียวกับการ์ด โดยมี kind:'tbl') */
(function () {
  const g = id => document.getElementById(id);
  const num = v => (v === '' || v == null || isNaN(+v)) ? null : +v;
  const isAdm = () => document.body.classList.contains('adm');
  let T = [], season = '', editId = null, badge = '';

  // ---------- โครง UI ----------
  const tabs = document.createElement('nav'); tabs.className = 'tabs';
  tabs.innerHTML = '<button class="on" data-t="hof">🏆 แชมป์</button><button data-t="tbl">📊 ตารางคะแนน</button>';
  document.querySelector('.hero').after(tabs);
  const sec = document.createElement('section'); sec.id = 'tbs'; sec.hidden = true;
  sec.innerHTML = '<div class="tb-bar"><select id="tbSeason" aria-label="ซีซัน"></select><button class="p tadm" id="tbAdd">+ เพิ่มทีม</button></div>' +
    '<div class="tb-wrap"><div class="tb-h"><span>#</span><span></span><span>ทีม</span><span>คะแนน</span><span class="tadm"></span></div><div id="tbBody"></div></div>';
  tabs.after(sec);
  document.body.insertAdjacentHTML('beforeend',
    '<dialog id="tbd"><h2 id="tbdt" style="margin:0">เพิ่มทีม</h2>' +
    '<div class="pv"><div class="im" id="tbIm">ไม่มีตรา</div><div><button type="button" id="tbPick">เลือกตรา</button> <button type="button" class="x" id="tbClr">ลบตรา</button><input id="tbFile" type="file" accept="image/*" hidden></div></div>' +
    '<label>ชื่อทีม</label><input id="tbName" list="tbTeams" maxlength="30"><datalist id="tbTeams"></datalist>' +
    '<div class="g2"><div><label>ซีซัน</label><input id="tbSe" maxlength="9" placeholder="เช่น 2025/26"></div><div><label>คะแนน</label><input id="tbPts" type="number" min="0" max="99999" inputmode="numeric"></div></div>' +
    '<div class="acts"><button class="x" id="tbDel">ลบ</button><button id="tbCancel">ยกเลิก</button><button class="p" id="tbSave">บันทึก</button></div></dialog>');
  const dlg = g('tbd');

  function go(t) {
    const v = t === 'tbl';
    document.body.classList.toggle('vt', v); sec.hidden = !v;
    tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
    try { history.replaceState(null, '', v ? '#table' : location.pathname + location.search); } catch (e) {}
  }
  tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.t); });

  // ---------- แสดงตาราง ----------
  const okImg = s => typeof s === 'string' && s.startsWith('data:image/');
  const seasons = () => [...new Set(T.map(r => r.season || '-'))].sort().reverse();
  function render() {
    const ss = seasons(), sel = g('tbSeason');
    if (!ss.includes(season)) season = ss[0] || '';
    sel.innerHTML = ss.length ? ss.map(s => `<option ${s === season ? 'selected' : ''}>${esc(s)}</option>`).join('') : '<option>ยังไม่มีซีซัน</option>';
    const rows = T.filter(r => (r.season || '-') === season)
      .sort((a, b) => (num(b.score) ?? -1) - (num(a.score) ?? -1) || String(a.team).localeCompare(String(b.team)));
    let rank = 0, prev = null;
    g('tbBody').innerHTML = rows.length ? rows.map((r, i) => {
      const p = num(r.score); if (p !== prev) { rank = i + 1; prev = p; }
      const bg = okImg(r.badge) ? `<img src="${esc(r.badge)}" alt="">` : esc(String(r.team || '?').trim().charAt(0));
      return `<div class="tb-r r${rank <= 3 ? rank : 0}" data-id="${esc(r.id)}"><b class="rk">${rank}</b><span class="bg">${bg}</span><span class="tn">${esc(r.team)}</span><span class="pt">${p == null ? '--' : p}</span><span class="ed tadm">✎</span></div>`;
    }).join('') : `<div class="empty">${T.length ? 'ไม่มีทีมในซีซันนี้' : 'ยังไม่มีข้อมูลตารางคะแนน'}</div>`;
    g('tbTeams').innerHTML = [...new Set(T.map(r => r.team))].map(t => `<option value="${esc(t)}">`).join('');
  }
  g('tbSeason').onchange = e => { season = e.target.value; render(); };
  g('tbBody').addEventListener('click', e => { const r = e.target.closest('.tb-r'); if (r && isAdm()) openDlg(r.dataset.id); });
  g('tbAdd').onclick = () => openDlg();

  // ---------- ฟอร์มแอดมิน ----------
  const prev_ = () => { g('tbIm').innerHTML = okImg(badge) ? `<img src="${esc(badge)}" alt="">` : 'ไม่มีตรา'; };
  function openDlg(id) {
    if (!isAdm()) return;
    editId = id || null; const r = id ? T.find(x => x.id === id) : {};
    g('tbdt').textContent = id ? 'แก้ไขทีม' : 'เพิ่มทีม';
    g('tbName').value = r.team || ''; g('tbSe').value = id ? (r.season || '') : season; g('tbPts').value = r.score ?? '';
    badge = r.badge || ''; g('tbDel').hidden = !id; prev_(); dlg.showModal();
  }
  g('tbName').addEventListener('change', () => { // ทีมเดิม: ดึงตราจากซีซันก่อนมาให้อัตโนมัติ
    if (badge) return; const n = g('tbName').value.trim().toLowerCase();
    const m = T.find(r => String(r.team).toLowerCase() === n && okImg(r.badge)); if (m) { badge = m.badge; prev_(); }
  });
  g('tbPick').onclick = () => g('tbFile').click();
  g('tbClr').onclick = () => { badge = ''; prev_(); };
  g('tbCancel').onclick = () => dlg.close();
  g('tbFile').onchange = function () {
    const f = this.files[0]; if (!f) return;
    const img = new Image(), u = URL.createObjectURL(f);
    img.onload = () => {
      const c = document.createElement('canvas'), x = c.getContext('2d'); let n = 112, q = .85, d;
      const dr = () => { c.width = c.height = n; x.clearRect(0, 0, n, n); const k = n / Math.max(img.width, img.height), w = img.width * k, h = img.height * k;
        x.drawImage(img, (n - w) / 2, (n - h) / 2, w, h); d = c.toDataURL('image/webp', q); };
      dr(); while (d.length > 12000 && n > 48) { if (q > .4) q -= .1; else n -= 16; dr(); }
      badge = d; prev_(); URL.revokeObjectURL(u);
    };
    img.onerror = () => alert('เปิดไฟล์รูปนี้ไม่ได้ ลองรูปอื่น (JPG/PNG)');
    img.src = u; this.value = '';
  };
  g('tbSave').onclick = async () => {
    const team = g('tbName').value.trim(), se = g('tbSe').value.trim();
    if (!team) return alert('กรุณากรอกชื่อทีม'); if (!se) return alert('กรุณากรอกซีซัน');
    const pv = g('tbPts').value;
    const d = { kind: 'tbl', name: team, team, season: se, score: pv === '' ? '' : Math.max(0, Math.min(99999, Math.round(+pv))), badge };
    if (editId) d.id = editId; g('tbSave').disabled = true;
    try {
      const r = await api('save', { data: d }); d.id = r.id;
      const i = T.findIndex(x => x.id === r.id); if (i >= 0) T[i] = d; else T.push(d);
      season = se; dlg.close(); render();
    } catch (e) { alert('บันทึกไม่สำเร็จ: ' + e.message); }
    g('tbSave').disabled = false;
  };
  g('tbDel').onclick = async () => {
    if (!confirm('ลบทีมนี้ออกจากตาราง?')) return;
    try { await api('delete', { id: editId }); T = T.filter(x => x.id !== editId); dlg.close(); render(); }
    catch (e) { alert('ลบไม่สำเร็จ: ' + e.message); }
  };

  // ---------- รับข้อมูลจาก init() ----------
  window.TBL = { load(rows) { T = rows.filter(c => c.kind === 'tbl'); render(); } };
  if (window.__R) window.TBL.load(window.__R); else render();
  if (location.hash === '#table') go('tbl');
})();
