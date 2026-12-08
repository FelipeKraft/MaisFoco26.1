const CHAVE_PIX = "e87306f1-8148-422b-a199-b2deb63fa194";
const LS_SALDO = 'foco_saldo', LS_REWARDS = 'foco_rewards', MAX_REWARDS = 3;

// ── BALANCE ──
function getSaldo() { return parseInt(localStorage.getItem(LS_SALDO)||'0')||0; }
function setSaldo(v) { localStorage.setItem(LS_SALDO, String(Math.max(0,v))); updateAllBalances(); }

function floatPoints(amount) {
  const floatEl = document.querySelector('.page.active .pts-float');
  if (!floatEl) return;
  floatEl.textContent = (amount > 0 ? '+' : '') + amount + ' pts';
  floatEl.classList.remove('pop'); void floatEl.offsetWidth; floatEl.classList.add('pop');
  setTimeout(() => floatEl.classList.remove('pop'), 950);
}

function updateAllBalances() {
  const s = getSaldo();
  ['home-pts','pomo-pts','timer-pts','rwd-pts'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = s; });
}


// ── CONSTELAÇÕES ATÉ LINHA 192──
const LS_STARS = 'foco_stars', MAX_STARS = 10;
const byId = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const STAR_PATH = 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z';

let _const = null, _editId = null, _formLinks = new Set(), _drag = null;

function getConst() {
  if (!_const) {
    try { _const = JSON.parse(localStorage.getItem(LS_STARS) || 'null'); } catch { _const = null; }
    if (!_const || !Array.isArray(_const.stars)) _const = { stars: [], links: [] };
    if (!Array.isArray(_const.links)) _const.links = [];
  }
  return _const;
}
function saveConst() { localStorage.setItem(LS_STARS, JSON.stringify(getConst())); }
function freeSpot(stars) {
  // testa 30 posições aleatórias e escolhe a mais distante das outras estrelas
  let best = { x: 50, y: 50 }, bestD = -1;
  for (let i = 0; i < 30; i++) {
    const p = { x: 12 + Math.random() * 76, y: 12 + Math.random() * 72 };
    const d = stars.length ? Math.min(...stars.map(s => Math.hypot(s.x - p.x, s.y - p.y))) : 99;
    if (d > bestD) { bestD = d; best = p; }
  }
  return best;
}
// ── render ──
function renderLines() {
  const { stars, links } = getConst();
  const pos = {};
  stars.forEach(s => pos[s.id] = s);
  byId('sky-lines').innerHTML = links
    .filter(([a, b]) => pos[a] && pos[b])
    .map(([a, b]) => `<line x1="${pos[a].x}" y1="${pos[a].y}" x2="${pos[b].x}" y2="${pos[b].y}"/>`)
    .join('');
}
function renderConstellations() {
  const { stars } = getConst(), n = stars.length;
  byId('star-count').textContent = n + ' / ' + MAX_STARS;
  byId('star-add-btn').classList.toggle('disabled', n >= MAX_STARS);
  byId('sky-empty').style.display = n ? 'none' : 'flex';

  const sky = byId('sky');
  sky.querySelectorAll('.star-node').forEach(el => el.remove());
  stars.forEach(s => {
    const el = document.createElement('div');
    el.className = 'star-node';
    el.dataset.id = s.id;
    el.style.left = s.x + '%';
    el.style.top = s.y + '%';
    el.innerHTML = `<svg viewBox="0 0 24 24"><path d="${STAR_PATH}"/></svg><span>${esc(s.title)}</span>`;
    sky.appendChild(el);
  });
  renderLines();
  byId('stars-list').innerHTML = stars.map(s => `
    <div class="reward-item" style="cursor:pointer" onclick="openStarForm(${s.id})">
      <div class="reward-icon"><svg viewBox="0 0 24 24"><path d="${STAR_PATH}"/></svg></div>
      <div class="reward-info">
        <div class="reward-name">${esc(s.title)}</div>
        <div class="star-note">${s.notes ? esc(s.notes) : 'Sem observações'}</div>
      </div>
    </div>`).join('');
}
// ── formulário ──
function renderConnChips() {
  const others = getConst().stars.filter(s => s.id !== _editId);
  byId('star-conn-wrap').style.display = others.length ? '' : 'none';
  byId('star-conn-list').innerHTML = others.map(s =>
    `<button type="button" class="conn-chip${_formLinks.has(s.id) ? ' on' : ''}" onclick="toggleConn(${s.id})">${esc(s.title)}</button>`
  ).join('');
}
function toggleConn(id) {
  _formLinks.has(id) ? _formLinks.delete(id) : _formLinks.add(id);
  renderConnChips();
}
function openStarForm(id) {
  const c = getConst();
  if (id === null && c.stars.length >= MAX_STARS) { showToast('Limite de ' + MAX_STARS + ' estrelas atingido'); return; }
  const s = id === null ? null : c.stars.find(x => x.id === id);
  _editId = s ? s.id : null;
  byId('star-form-label').textContent = s ? 'Editar Estrela' : 'Nova Estrela';
  byId('star-title').value = s ? s.title : '';
  byId('star-notes').value = s ? s.notes : '';
  byId('star-del-btn').style.display = s ? '' : 'none';
  _formLinks = new Set(s ? c.links.filter(l => l.includes(s.id)).map(l => l[0] === s.id ? l[1] : l[0]) : []);
  renderConnChips();
  const f = byId('star-form');
  f.classList.add('open');
  f.scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (!s) byId('star-title').focus();
}
function closeStarForm() { byId('star-form').classList.remove('open'); _editId = null; }
function saveStar() {
  const title = byId('star-title').value.trim();
  const notes = byId('star-notes').value.trim();
  if (!title) { showToast('Digite o título da estrela'); return; }
  const c = getConst();
  let id = _editId, isNew = id === null;
  if (isNew) {
    if (c.stars.length >= MAX_STARS) { showToast('Limite de ' + MAX_STARS + ' estrelas atingido'); return; }
    id = Date.now();
    const p = freeSpot(c.stars);
    c.stars.push({ id, title, notes, x: p.x, y: p.y });
  } else {
    const s = c.stars.find(x => x.id === id);
    if (!s) return;
    s.title = title; s.notes = notes;
  }
  c.links = c.links.filter(l => !l.includes(id));
  _formLinks.forEach(o => c.links.push([id, o]));
  saveConst();
  closeStarForm();
  renderConstellations();
  showToast(isNew ? 'Estrela criada! Arraste para posicionar' : 'Estrela atualizada', isNew ? 2800 : 2200);
}
function deleteStar() {
  const c = getConst();
  const s = c.stars.find(x => x.id === _editId);
  if (!s) return;
  openModal('Excluir', `Excluir a estrela <strong>"${esc(s.title)}"</strong>?`, () => {
    c.stars = c.stars.filter(x => x.id !== s.id);
    c.links = c.links.filter(l => !l.includes(s.id));
    saveConst();
    closeStarForm();
    renderConstellations();
    showToast('Estrela excluída');
  });
}
function openStarHelp() {
  openInfoModal('Constelações', `
    <p>Aqui você pode criar suas constelações de foco, representadas por estrelas.</p>
    <p>Essa página é recomendada para organizar seus objetivos e metas, além dos seus estudos com o Timer Pomodoro.</p><br>
    <p>1. Toque em <strong>Nova</strong> para criar uma estrela com título e suas devidas anotações.</p>
    <p>2. Segure e arraste as estrelas no céu para montar a sua constelação.</p>
    <p>3. Toque numa estrela para editar, excluir ou escolher com quais outras ela se conecta.</p>
    <br>
    <p>Você pode ter até <strong>10 estrelas</strong>.</p>
  `);
}
// ── arrastar ──
function initSky() {
  const sky = byId('sky');
  sky.addEventListener('pointerdown', e => {
    const node = e.target.closest('.star-node');
    if (!node) return;
    e.preventDefault();
    _drag = { id: Number(node.dataset.id), node, x0: e.clientX, y0: e.clientY, moved: false, pid: e.pointerId };
  });
  window.addEventListener('pointermove', e => {
    if (!_drag || e.pointerId !== _drag.pid) return;
    if (!_drag.moved && Math.hypot(e.clientX - _drag.x0, e.clientY - _drag.y0) < 6) return; // toque simples não arrasta
    _drag.moved = true;
    _drag.node.classList.add('dragging');
    const r = sky.getBoundingClientRect();
    const s = getConst().stars.find(x => x.id === _drag.id);
    if (!s) return;
    s.x = clamp((e.clientX - r.left) / r.width * 100, 12, 88);
    s.y = clamp((e.clientY - r.top) / r.height * 100, 10, 86);
    _drag.node.style.left = s.x + '%';
    _drag.node.style.top = s.y + '%';
    renderLines();
  });
  const end = e => {
    if (!_drag || e.pointerId !== _drag.pid) return;
    const d = _drag; _drag = null;
    d.node.classList.remove('dragging');
    if (d.moved) saveConst();
    else if (e.type === 'pointerup') openStarForm(d.id);
  };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
}


// ── NAVIGATION ──
function goPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  window.scrollTo(0,0);
  if (id === 'pg-rewards') renderRewards();
  if (id === 'pg-constelacao') renderConstellations();
  updateAllBalances();
  updateMetasBadge();
}

// ── TOAST ──
let _tt;
function showToast(msg, dur=2200) {
  const t = document.getElementById('global-toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(_tt); _tt = setTimeout(() => t.classList.remove('show'), dur);
}

// ── MODAL ── (shared by confirm-style and info-only dialogs)
function _showModal(title, body, confirmLabel, onConfirm, showCancel) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = body;
  const confirmBtn = document.getElementById('modal-confirm');
  confirmBtn.textContent = confirmLabel;
  confirmBtn.onclick = onConfirm;
  document.querySelector('.modal-actions .secondary').style.display = showCancel ? '' : 'none';
  document.getElementById('modal-overlay').classList.add('open');
}
function openModal(title, body, cb) { _showModal(title, body, 'Confirmar', () => { closeModal(); cb(); }, true); }
function openInfoModal(title, body, confirmLabel='Entendi') { _showModal(title, body, confirmLabel, closeModal, false); }
function closeModal() { document.getElementById('modal-overlay').classList.remove('open'); }

// ── COMO USAR ──
// TODO: troque o texto abaixo pelo conteudo definitivo que voce quer exibir.
function openHowToModal() {
  openInfoModal('Como Usar', `
    <p>1. Toque em <strong>Pomodoro</strong> na página inicial e escolha um timer para iniciar.</p>
    <p>2. Fique focado durante o tempo de trabalho para ganhar <strong>+1 ponto por minuto</strong>.</p>
    <p>3. Use os pontos acumulados para resgatar recompensas que voce mesmo cadastrar aqui.</p>
    <br>
    <p><strong>Exemplo: 50 pontos = 50 minutos.</strong> Logo, cabe a você (usuário), definir a sua própria recompensa e o seu custo, como <strong>"Assistir um filme"</strong>, por volta de <strong>60 pontos</strong> por ser uma atividade que dura mais de 60 minutos (1 hora).</p>
  `);
}

// ── REWARDS ──
function getRewards() { try { return JSON.parse(localStorage.getItem(LS_REWARDS)||'[]'); } catch { return []; } }
function saveRewards(list) { localStorage.setItem(LS_REWARDS, JSON.stringify(list)); }

function toggleAddForm() {
  if (getRewards().length >= MAX_REWARDS) { showToast('Limite de 3 recompensas atingido'); return; }
  const f = document.getElementById('add-form');
  f.classList.toggle('open');
  if (f.classList.contains('open')) {
    document.getElementById('rwd-name').value = '';
    document.getElementById('rwd-cost').value = '';
    document.getElementById('rwd-name').focus();
  }
}

function addReward() {
  const name = document.getElementById('rwd-name').value.trim();
  const cost = parseInt(document.getElementById('rwd-cost').value);
  const rewards = getRewards();
  if (!name) { showToast('Digite o nome da recompensa'); return; }
  if (!cost||cost<1) { showToast('Digite um custo valido'); return; }
  if (rewards.length >= MAX_REWARDS) { showToast('Limite de 3 recompensas atingido'); return; }
  rewards.push({ id: Date.now(), name, cost });
  saveRewards(rewards);
  document.getElementById('add-form').classList.remove('open');
  renderRewards();
  showToast('Recompensa salva');
}

function deleteReward(id) {
  const r = getRewards().find(x=>x.id===id);
  if (!r) return;
  openModal('Excluir', `Excluir <strong>"${r.name}"</strong>?`, () => {
    saveRewards(getRewards().filter(x=>x.id!==id));
    renderRewards();
    showToast('Recompensa excluida');
  });
}

function redeemReward(id) {
  const r = getRewards().find(x=>x.id===id);
  if (!r) return;
  const saldo = getSaldo();
  if (saldo < r.cost) { showToast('Saldo insuficiente (faltam '+(r.cost-saldo)+' pts)'); return; }
  openModal('Resgatar', `Resgatar <strong>"${esc(r.name)}"</strong> por <strong>${r.cost} pts</strong>?`, () => {
    setSaldo(saldo - r.cost);
    floatPoints(-r.cost);
    saveRewards(getRewards().filter(x=>x.id!==id));
    renderRewards();
    showToast('"'+r.name+'" resgatada!', 2800);
    metaRedeemed(r.cost);
  });
}

function renderRewards() {
  const list = document.getElementById('rewards-list');
  const rewards = getRewards();
  const count = rewards.length;
  document.getElementById('rwd-count').textContent = count + ' / ' + MAX_REWARDS;

  const addBtn = document.getElementById('add-btn');
  addBtn.classList.toggle('disabled', count >= MAX_REWARDS);
  document.getElementById('limit-note').textContent = count >= MAX_REWARDS ? 'Limite maximo atingido. Resgate ou exclua uma recompensa para adicionar outra.' : '';

  if (!count) {
    list.innerHTML = '<div class="empty-rewards"><span class="big">Nenhuma ainda.</span>Clique em <strong>+ Nova</strong> para criar sua primeira recompensa.</div>';
    return;
  }
  list.innerHTML = rewards.map(r => `
    <div class="reward-item" id="ri-${r.id}">
      <div class="reward-icon"><svg viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg></div>
      <div class="reward-info"><div class="reward-name">${esc(r.name)}</div><div class="reward-cost">${r.cost} pontos</div></div>
      <div class="reward-actions">
        <button class="r-btn del" onclick="deleteReward(${r.id})" title="Excluir"><svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
        <button class="r-btn buy" onclick="redeemReward(${r.id})" title="Resgatar"><svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg></button>
      </div>
    </div>
  `).join('');
}

function esc(s) { return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

// ── POMODORO ──
const pomo = { work:25, rest:5, remaining:0, total:0, isWork:true, running:false, interval:null };

function startPomodoro(w, r) {
  Object.assign(pomo, { work:w, rest:r, remaining:w*60, total:w*60, isWork:true, running:false });
  clearInterval(pomo.interval); pomo.interval = null;
  goPage('pg-timer');
  updateTimerUI();
  resumeTimer();
}

function toggleTimer() { pomo.running ? pauseTimer() : resumeTimer(); }

function resumeTimer() {
  if (pomo.running) return;
  pomo.running = true;
  document.getElementById('pause-icon').innerHTML = '<rect x="6" y="4" width="4" height="16" fill="rgba(255,255,255,0.85)" stroke="none"/><rect x="14" y="4" width="4" height="16" fill="rgba(255,255,255,0.85)" stroke="none"/>';
  pomo.interval = setInterval(tick, 1000);
}

function pauseTimer() {
  pomo.running = false;
  clearInterval(pomo.interval); pomo.interval = null;
  document.getElementById('pause-icon').innerHTML = '<polygon points="5 3 19 12 5 21 5 3" fill="rgba(255,255,255,0.85)" stroke="none"/>';
}

function tick() {
  if (pomo.remaining <= 0) { cycleDone(); return; }
  pomo.remaining--;
  if (pomo.isWork) addFocusSec();
  if (pomo.isWork && pomo.remaining > 0 && pomo.remaining % 60 === 0) { setSaldo(getSaldo()+1); floatPoints(1); }
  updateTimerUI();
}

function cycleDone() {
  clearInterval(pomo.interval); pomo.interval = null; pomo.running = false;
  if (pomo.isWork) { setSaldo(getSaldo()+1); floatPoints(1); metaWorkCycle(pomo.work); }
  pomo.isWork = !pomo.isWork;
  pomo.remaining = pomo.total = (pomo.isWork ? pomo.work : pomo.rest) * 60;
  updateTimerUI();
  resumeTimer();
}

function updateTimerUI() {
  const m = Math.floor(pomo.remaining/60), s = pomo.remaining%60;
  document.getElementById('timer-clock').textContent = m+':'+(s<10?'0':'')+s;
  document.getElementById('timer-phase').textContent = pomo.isWork ? 'TEMPO DE TRABALHO' : 'TEMPO DE DESCANSO';
  document.getElementById('timer-sub').textContent = pomo.isWork ? pomo.work+' min de foco' : pomo.rest+' min de descanso';
  document.getElementById('timer-clock').className = 'timer-clock'+(pomo.isWork?'':' rest');
  const circum = 2*Math.PI*46, pct = 1-(pomo.remaining/pomo.total), ring = document.getElementById('ring-progress');
  ring.style.strokeDashoffset = circum-(pct*circum);
  ring.style.stroke = pomo.isWork ? 'rgba(34,192,100,0.9)' : 'rgba(255,255,255,0.25)';
}

function confirmLeaveTimer() {
  openModal('Sair do Timer', 'O progresso da sessao atual sera perdido. Seus pontos ja ganhos foram salvos.', () => {
    clearInterval(pomo.interval); pomo.interval = null; pomo.running = false;
    goPage('pg-pomodoro');
  });
}


// ── METAS DIÁRIAS ──
const LS_METAS = 'foco_metas';
const RESET_HOUR = 12; // hora local do reinício (12 = meio-dia, 0 = meia-noite)
const METAS_POR_DIA = 3;

// Lista de metas possíveis. Para criar outra, basta adicionar um item aqui.
// val(m) = progresso atual | target = valor para concluir | bar = mostra barra | unit = 's' (tempo) ou texto
const POOL = [
  { id: 'rwd20',   pts: 10, title: 'Resgatar uma recompensa', desc: 'Resgate uma recompensa de pelo menos 20 pontos.',
    val: m => m.maxRedeem >= 20 ? 1 : 0, target: 1,
    icon: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>' },
  { id: 'pomo10',  pts: 5,  title: 'Focar por 10 minutos', desc: 'Fique 10 minutos em tempo de trabalho no Pomodoro.',
    val: m => m.sec, target: 600, bar: true, unit: 's',
    icon: '<circle cx="12" cy="13" r="9"/><path d="M12 7v6l4 2"/><path d="M8 2h8"/>' },
  { id: 'full',    pts: 10, title: 'Concluir um Pomodoro', desc: 'Complete um ciclo de trabalho inteiro.',
    val: m => m.cycles, target: 1,
    icon: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>' },
  { id: 'long',    pts: 15, title: 'Timer longo', desc: 'Complete o tempo de trabalho do timer longo (50/10).',
    val: m => Object.keys(m.kinds).some(k => Number(k) >= 50) ? 1 : 0, target: 1,
    icon: '<circle cx="12" cy="13" r="9"/><path d="M12 7v6l4 2"/><path d="M8 2h8"/>' },
  { id: 'spend30', pts: 15, title: 'Gastar pontos', desc: 'Gaste 30 pontos em recompensas.',
    val: m => m.spent, target: 30, bar: true, unit: 'pts',
    icon: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>' },
  { id: 'cycles3', pts: 30, title: 'Maratona de foco', desc: 'Conclua 3 Pomodoros no mesmo dia.',
    val: m => m.cycles, target: 3, bar: true, unit: 'ciclos',
    icon: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>' },
  // novas
  { id: 'redeem2', pts: 10, title: 'Recompensas em dobro', desc: 'Gaste 20 pontos em recompensas no mesmo dia.',
    val: m => m.spent, target: 20, bar: true, unit: 'pts',
    icon: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>' },
  { id: 'pomo30',  pts: 10, title: 'Focar por 30 minutos', desc: 'Some 30 minutos de tempo de trabalho no dia.',
    val: m => m.sec, target: 1800, bar: true, unit: 's',
    icon: '<circle cx="12" cy="13" r="9"/><path d="M12 7v6l4 2"/><path d="M8 2h8"/>' },
  { id: 'both',    pts: 20, title: 'Os dois timers', desc: 'Conclua o timer rápido (25/5) e o longo (50/10) no mesmo dia.',
    val: m => Object.keys(m.kinds).length, target: 2, bar: true, unit: 'timers',
    icon: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>' }
];
const poolGet = id => POOL.find(g => g.id === id);
let _metasKeySeen = null;

// chave do "dia" de metas: muda sempre que o relógio do aparelho passa de RESET_HOUR
function metasKey() {
  const d = new Date();
  if (d.getHours() < RESET_HOUR) d.setDate(d.getDate() - 1);
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}

// sorteia METAS_POR_DIA metas diferentes (Fisher-Yates)
function sortearMetas() {
  const ids = POOL.map(g => g.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids.slice(0, METAS_POR_DIA);
}
function novoDia(k) {
  return { key: k, picked: sortearMetas(), sec: 0, cycles: 0, spent: 0, redeems: 0, maxRedeem: 0, kinds: {}, done: {}, claimed: {} };
}

function saveMetas(m) { localStorage.setItem(LS_METAS, JSON.stringify(m)); }
function getMetas() {
  let m = null;
  try { m = JSON.parse(localStorage.getItem(LS_METAS) || 'null'); } catch { m = null; }
  const k = metasKey();
  const ok = m && m.key === k && Array.isArray(m.picked) && m.picked.length === METAS_POR_DIA && m.picked.every(poolGet);
  if (!ok) { m = novoDia(k); saveMetas(m); } // novo dia (ou formato antigo): sorteia de novo
  return m;
}

// verifica se alguma meta sorteada foi cumprida e avisa (a bolinha "!" aparece)
function checkMetas(m, delay = 1200) {
  let novo = false;
  m.picked.forEach(id => {
    const g = poolGet(id);
    if (g && !m.done[id] && g.val(m) >= g.target) { m.done[id] = true; novo = true; }
  });
  if (!novo) return;
  saveMetas(m);
  updateMetasBadge();
  renderMetas();
  setTimeout(() => showToast('Meta diária concluída! Resgate em Metas', 3000), delay);
}

// ── gatilhos chamados pelo resto do app ──
// a cada segundo de foco no Pomodoro
function addFocusSec() {
  const m = getMetas();
  m.sec++; saveMetas(m);
  checkMetas(m);
  updateMetasLive(m);
}
// ao concluir um ciclo de trabalho (work = minutos do timer: 25 ou 50)
function metaWorkCycle(work) {
  const m = getMetas();
  m.cycles++; m.kinds[work] = true; saveMetas(m);
  checkMetas(m);
  updateMetasLive(m);
}
// ao resgatar uma recompensa (cost = pontos gastos)
function metaRedeemed(cost) {
  const m = getMetas();
  m.redeems++; m.spent += cost; m.maxRedeem = Math.max(m.maxRedeem, cost); saveMetas(m);
  checkMetas(m, 2900);
  updateMetasLive(m);
}

function fmtSec(s) { return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function metaTxt(g, v) {
  v = Math.min(v, g.target);
  if (g.unit === 's') return fmtSec(v) + ' / ' + fmtSec(g.target);
  return v + ' / ' + g.target + (g.unit ? ' ' + g.unit : '');
}

// atualiza as barras ao vivo se a janela estiver aberta (sem recriar os botões)
function updateMetasLive(m) {
  m.picked.forEach(id => {
    const g = poolGet(id);
    if (!g || !g.bar) return;
    const bar = document.getElementById('gbar-' + id), txt = document.getElementById('gtxt-' + id);
    const v = Math.min(g.val(m), g.target);
    if (bar) bar.style.width = (v / g.target * 100) + '%';
    if (txt) txt.textContent = metaTxt(g, v);
  });
}

function claimMeta(id) {
  const m = getMetas(), g = poolGet(id);
  if (!g || !m.picked.includes(id) || !m.done[id] || m.claimed[id]) return;
  m.claimed[id] = true; saveMetas(m);
  setSaldo(getSaldo() + g.pts);
  floatPoints(g.pts);
  renderMetas(); updateMetasBadge();
  showToast('+' + g.pts + ' pontos resgatados!');
}

function updateMetasBadge() {
  const m = getMetas();
  const has = m.picked.some(id => m.done[id] && !m.claimed[id]);
  document.querySelectorAll('.goal-badge').forEach(b => b.classList.toggle('show', has));
}

function updateResetText() {
  const el = document.getElementById('metas-reset');
  if (!el) return;
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), RESET_HOUR, 0, 0);
  if (next <= now) next.setDate(next.getDate() + 1);
  const min = Math.ceil((next - now) / 60000);
  el.textContent = 'Novas metas todo dia às ' + String(RESET_HOUR).padStart(2, '0') + ':00 · faltam ' + Math.floor(min / 60) + 'h ' + (min % 60) + 'min';
}

function renderMetas() {
  const list = document.getElementById('metas-list');
  if (!list) return;
  const m = getMetas();
  list.innerHTML = m.picked.map(id => {
    const g = poolGet(id);
    const done = !!m.done[id], claimed = !!m.claimed[id];
    let prog = '';
    if (g.bar) {
      const v = Math.min(g.val(m), g.target);
      prog = `<div class="goal-bar"><i id="gbar-${id}" style="width:${v / g.target * 100}%"></i></div><div class="goal-sub" id="gtxt-${id}">${metaTxt(g, v)}</div>`;
    }
    const btn = claimed ? '<button class="goal-btn" disabled>Resgatado</button>'
      : done ? `<button class="goal-btn ready" onclick="claimMeta('${id}')">Resgatar +${g.pts}</button>`
      : `<button class="goal-btn" disabled>+${g.pts} pts</button>`;
    return `
      <div class="reward-item goal-item${claimed ? ' claimed' : done ? ' ready' : ''}">
        <div class="reward-icon"><svg viewBox="0 0 24 24">${g.icon}</svg></div>
        <div class="reward-info">
          <div class="reward-name">${g.title}</div>
          <div class="goal-sub">${g.desc}</div>
          ${prog}
        </div>
        ${btn}
      </div>`;
  }).join('');
  updateResetText();
}

// abre a janela de metas (igual à de "Como usar?")
function openMetas() {
  openInfoModal('Metas Diárias',
    '<div class="rewards-list" id="metas-list"></div><div class="info-strip" id="metas-reset"></div>',
    'Fechar');
  renderMetas();
}

// detecta virada de "dia" de metas (app aberto passando do horário, ou voltando do segundo plano)
function refreshMetas() {
  const k = metasKey();
  if (k !== _metasKeySeen) {
    _metasKeySeen = k;
    getMetas(); updateMetasBadge();
    renderMetas();
  }
  updateResetText();
}

// insere a caixinha de metas ao lado esquerdo do saldo em todas as telas (menos Constelações)
function injectMetasPills() {
  document.querySelectorAll('.page').forEach(p => {
    if (p.id === 'pg-constelacao') return;
    const head = p.querySelector('.topbar, .section-head');
    if (!head || head.querySelector('.goals-wrap')) return;
    const w = document.createElement('div');
    w.className = 'balance-wrap goals-wrap';
    w.setAttribute('role', 'button'); w.setAttribute('aria-label', 'Metas diárias'); w.title = 'Metas diárias';
    w.onclick = openMetas;
    w.innerHTML = '<div class="balance-pill goals-pill"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg><span class="label">metas</span></div><div class="goal-badge">!</div>';
    const bal = head.querySelector('.balance-wrap');
    if (bal) head.insertBefore(w, bal);
    else { const ph = head.lastElementChild; if (ph && ph.matches('div:not([class])')) ph.remove(); head.appendChild(w); }
  });
}
setInterval(refreshMetas, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshMetas(); });

// ── SOBRE ──
let sobrePg = 0, sobreTotal = 4;
function changeSobrePg(dir) {
  document.getElementById('sobre-'+sobrePg).classList.remove('active');
  document.getElementById('dot-'+sobrePg).classList.remove('active');
  sobrePg = Math.max(0, Math.min(sobreTotal-1, sobrePg+dir));
  document.getElementById('sobre-'+sobrePg).classList.add('active');
  document.getElementById('dot-'+sobrePg).classList.add('active');
  document.getElementById('prev-pg').disabled = sobrePg===0;
  document.getElementById('next-pg').disabled = sobrePg===sobreTotal-1;
}

// ── PIX ──
function copiarPix() {
  navigator.clipboard.writeText(CHAVE_PIX).then(()=>showToast('Chave PIX copiada')).catch(()=>{
    const ta = document.createElement('textarea');
    ta.value = CHAVE_PIX; ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta); ta.select(); document.execCommand('copy');
    document.body.removeChild(ta); showToast('Chave PIX copiada');
  });
}
function assistirAD() {
  const sorteio = Math.floor(Math.random() * 1000) + 1; // 1 a 100
  if (sorteio === 67) {
    window.open('https://www.youtube.com/watch?v=xvFZjo5PgG0', '_blank');
  } else {
    showToast('Não temos anúncios disponíveis no momento');
  }
}

// ── STARS BACKGROUND ──
function initStars() {
  const overlay = document.getElementById('stars-overlay');
  if (!overlay || overlay.dataset.ready) return;
  overlay.dataset.ready = '1';
  const spawn = (count, cls, sizeMin, sizeRange, opacMin, opacRange, durMin, durRange, delayMax, posMax) => {
    for (let i = 0; i < count; i++) {
      const s = document.createElement('div');
      s.className = cls;
      const size = (Math.random()*sizeRange + sizeMin);
      const opac = (Math.random()*opacRange + opacMin).toFixed(2);
      const dur = (Math.random()*durRange + durMin).toFixed(1);
      const delay = (Math.random()*delayMax).toFixed(1);
      s.style.cssText = `width:${size}px;height:${size}px;top:${(Math.random()*posMax).toFixed(2)}%;left:${(Math.random()*posMax).toFixed(2)}%;--so:${opac};--sd:${dur}s;--sl:${delay}s`;
      overlay.appendChild(s);
    }
  };
  spawn(90, 'star-dot', 0.6, 2.2, 0.3, 0.5, 1.5, 2.5, 4, 100);   // small dot stars
  spawn(10, 'star-dot sparkle', 2, 2, 0.5, 0.3, 2, 3, 5, 90);    // sparkle stars (cross shape)
}

// ── THEME TOGGLE ──
function toggleTheme() {
  initStars();
  const isDark = document.body.classList.toggle('dark');
  localStorage.setItem('foco_theme', isDark ? 'dark' : 'light');
}

// Restore saved theme on load
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('pix-key-display').textContent = CHAVE_PIX;
  injectMetasPills();
  refreshMetas();
  updateAllBalances();
  renderRewards();
  initSky();
  renderConstellations();
  if (localStorage.getItem('foco_theme') === 'dark') { initStars(); document.body.classList.add('dark'); }
});
