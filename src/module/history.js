import { bigFmt, download } from './utils.js';   // ← imports que estavam faltando

const STORAGE_KEY = 'sn-hist';
const MAX_ITEMS   = 50;

// ── CRUD ──────────────────────────────────────────────────

export function addHistory(ip, cidr, data) {
  const h   = getAll();
  const now = Date.now();

  // Evita duplicatas: ignora se o último registro é o mesmo IP/CIDR
  // e foi gravado há menos de 2 segundos (double-call do calculate)
  if (h.length) {
    const last = h[0];
    if (last.ip === ip && last.cidr === cidr && now - last.epoch < 2000) return;
  }

  h.unshift({
    ip, cidr, data,
    ts:    new Date(now).toLocaleString('pt-BR'),
    epoch: now,   // usado só para o guard de dedup
  });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(h.slice(0, MAX_ITEMS)));
}

export function getAll() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
}

export function clearHistory() {
  if (confirm('Limpar todo o histórico?')) {
    localStorage.removeItem(STORAGE_KEY);
    renderHistory();
  }
}

// ── RENDER ────────────────────────────────────────────────

export function renderHistory() {
  const h  = getAll();
  const el = document.getElementById('hist-list');

  if (!h.length) {
    el.innerHTML = '<div class="hist-empty">// nenhum cálculo ainda</div>';
    return;
  }

  // onclick chama window.loadFromHistory exposto pelo main.js
  el.innerHTML = h.map((x, i) => `
    <div class="hist-item" onclick="loadFromHistory(${i})">
      <div>
        <div class="hist-ip">${x.ip}/${x.cidr}</div>
        <div style="color:#3a7a3a;font-size:10px">
          rede: ${x.data.network} | hosts: ${bigFmt(x.data.usable)}
        </div>
      </div>
      <div class="hist-time">${x.ts}</div>
    </div>`
  ).join('');
}

// ── EXPORT ────────────────────────────────────────────────

export function exportHistoryCSV() {
  const h = getAll();
  if (!h.length) { alert('Histórico vazio!'); return; }

  const header = 'IP,CIDR,Rede,Máscara,Broadcast,Hosts,Timestamp';
  const rows   = h.map(x =>
    `${x.ip},${x.cidr},${x.data.network},${x.data.mask},${x.data.broadcast},${x.data.usable},${x.ts}`
  );

  download(
    new Blob([[header, ...rows].join('\n')], { type: 'text/csv' }),
    'subnet-history.csv'
  );
}