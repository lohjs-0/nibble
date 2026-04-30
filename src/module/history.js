import { bigFmt, download } from './utils.js';

const KEYS = {
  calc:    'sn-hist-calc',
  vlsm:    'sn-hist-vlsm',
  overlap: 'sn-hist-overlap',
  ipv6:    'sn-hist-ipv6',
};
const MAX_ITEMS = 50;

// ── CRUD ──────────────────────────────────────────────────

function getByType(type) {
  return JSON.parse(localStorage.getItem(KEYS[type]) || '[]');
}

function saveByType(type, arr) {
  localStorage.setItem(KEYS[type], JSON.stringify(arr.slice(0, MAX_ITEMS)));
}

export function addHistory(ip, cidr, data) {
  const h   = getByType('calc');
  const now = Date.now();
  if (h.length) {
    const last = h[0];
    if (last.ip === ip && last.cidr === cidr && now - last.epoch < 2000) return;
  }
  h.unshift({ type: 'calc', ip, cidr, data, ts: new Date(now).toLocaleString('pt-BR'), epoch: now });
  saveByType('calc', h);
}

export function addHistoryVLSM(baseIp, baseCidr, rows) {
  const h   = getByType('vlsm');
  const now = Date.now();
  if (h.length) {
    const last = h[0];
    if (last.baseIp === baseIp && last.baseCidr === baseCidr && now - last.epoch < 2000) return;
  }
  h.unshift({ type: 'vlsm', baseIp, baseCidr, rows, ts: new Date(now).toLocaleString('pt-BR'), epoch: now });
  saveByType('vlsm', h);
}

export function addHistoryOverlap(blocks, result) {
  const h   = getByType('overlap');
  const now = Date.now();
  h.unshift({ type: 'overlap', blocks, result, ts: new Date(now).toLocaleString('pt-BR'), epoch: now });
  saveByType('overlap', h);
}

export function addHistoryIPv6(addr, cidr, data) {
  const h   = getByType('ipv6');
  const now = Date.now();
  if (h.length) {
    const last = h[0];
    if (last.addr === addr && last.cidr === cidr && now - last.epoch < 2000) return;
  }
  h.unshift({ type: 'ipv6', addr, cidr, data, ts: new Date(now).toLocaleString('pt-BR'), epoch: now });
  saveByType('ipv6', h);
}

export function getAll() {
  return getByType('calc');
}

export function clearHistory() {
  const activeType = document.querySelector('.hist-tab.active')?.dataset.type || 'calc';
  if (confirm(`Limpar histórico de ${activeType}?`)) {
    localStorage.removeItem(KEYS[activeType]);
    renderHistory();
  }
}

// ── NAVEGAÇÃO AO CLICAR ───────────────────────────────────

window._histLoadCalc = function(i) {
  const x = getByType('calc')[i];
  if (!x) return;
  document.getElementById('c-ip').value       = x.ip;
  document.getElementById('c-sl').value       = x.cidr;
  document.getElementById('c-sv').textContent = '/' + x.cidr;
  window.switchTab('calc');
  window.calculate();
};

window._histLoadVLSM = function(i) {
  const x = getByType('vlsm')[i];
  if (!x) return;
  document.getElementById('v-ip').value   = x.baseIp;
  document.getElementById('v-cidr').value = x.baseCidr;

  const container = document.getElementById('v-subnets');

  // Remove linhas extras mantendo sempre ao menos 1
  while (container.querySelectorAll('.v-row').length > 1) {
    const rows = container.querySelectorAll('.v-row');
    rows[rows.length - 1].remove();
  }

  // Preenche com os hosts salvos
  x.rows.forEach((r, idx) => {
    let row = container.querySelectorAll('.v-row')[idx];
    if (!row) { window.vAddRow(); row = container.querySelectorAll('.v-row')[idx]; }
    const input = row.querySelector('input');
    if (input) input.value = r.hosts;
  });

  window.switchTab('vlsm');
  window.calcVLSM();
};

window._histLoadOverlap = function(i) {
  const x = getByType('overlap')[i];
  if (!x) return;
  document.getElementById('ov-input').value = x.blocks.join('\n');
  window.switchTab('overlap');
  window.calcOverlap();
};

window._histLoadIPv6 = function(i) {
  const x = getByType('ipv6')[i];
  if (!x) return;
  window.ip6Ex(x.addr, x.cidr);
  window.switchTab('ipv6');
};

// ── DELETE ────────────────────────────────────────────────

window._histDeleteItem = function(type, idx, event) {
  event.stopPropagation();
  const h = getByType(type);
  h.splice(idx, 1);
  saveByType(type, h);
  renderHistory();
};

// ── HELPERS ───────────────────────────────────────────────

function deleteBtn(type, idx) {
  return `<button class="hist-delete-btn" onclick="window._histDeleteItem('${type}',${idx},event)" title="remover">✕</button>`;
}

// ── RENDER ────────────────────────────────────────────────

let activeTab = 'calc';

function renderCalc(h) {
  if (!h.length) return '<div class="hist-empty">// nenhum cálculo ainda</div>';
  return h.map((x, i) => `
    <div class="hist-item" onclick="window._histLoadCalc(${i})" title="reabrir na calculadora">
      <div class="hist-item-body">
        <div class="hist-ip">${x.ip}/${x.cidr}</div>
        <div class="hist-detail">rede: ${x.data.network} | hosts: ${bigFmt(x.data.usable)}</div>
      </div>
      <div class="hist-item-right">
        <div class="hist-time">${x.ts}</div>
        ${deleteBtn('calc', i)}
      </div>
    </div>`
  ).join('');
}

function renderVLSM(h) {
  if (!h.length) return '<div class="hist-empty">// nenhum cálculo VLSM ainda</div>';
  return h.map((x, i) => `
    <div class="hist-item" onclick="window._histLoadVLSM(${i})" title="reabrir no VLSM">
      <div class="hist-item-body">
        <div class="hist-ip">${x.baseIp}/${x.baseCidr}</div>
        <div class="hist-detail">
          ${x.rows.length} sub-rede${x.rows.length > 1 ? 's' : ''}: ${x.rows.map(r => r.network + '/' + r.cidr).join(', ')}
        </div>
      </div>
      <div class="hist-item-right">
        <div class="hist-time">${x.ts}</div>
        ${deleteBtn('vlsm', i)}
      </div>
    </div>`
  ).join('');
}

function renderOverlap(h) {
  if (!h.length) return '<div class="hist-empty">// nenhuma verificação ainda</div>';
  return h.map((x, i) => `
    <div class="hist-item" onclick="window._histLoadOverlap(${i})" title="reabrir no overlap">
      <div class="hist-item-body">
        <div class="hist-ip">${x.blocks.join(', ')}</div>
        <div class="hist-detail">${x.result}</div>
      </div>
      <div class="hist-item-right">
        <div class="hist-time">${x.ts}</div>
        ${deleteBtn('overlap', i)}
      </div>
    </div>`
  ).join('');
}

function renderIPv6(h) {
  if (!h.length) return '<div class="hist-empty">// nenhum cálculo IPv6 ainda</div>';
  return h.map((x, i) => `
    <div class="hist-item" onclick="window._histLoadIPv6(${i})" title="reabrir no IPv6">
      <div class="hist-item-body">
        <div class="hist-ip">${x.addr}/${x.cidr}</div>
        <div class="hist-detail">
          ${x.data?.type ? x.data.type + ' | ' : ''}rede: ${x.data?.network || '—'}
        </div>
      </div>
      <div class="hist-item-right">
        <div class="hist-time">${x.ts}</div>
        ${deleteBtn('ipv6', i)}
      </div>
    </div>`
  ).join('');
}

export function renderHistory() {
  const el = document.getElementById('hist-list');
  if (!el) return;

  const tabs   = ['calc', 'vlsm', 'overlap', 'ipv6'];
  const labels = { calc: 'calc', vlsm: 'vlsm', overlap: 'overlap', ipv6: 'ipv6' };

  const tabBar = `<div class="hist-tabs">
    ${tabs.map(t => `
      <button class="hist-tab${t === activeTab ? ' active' : ''}" data-type="${t}"
        onclick="window._histSwitchTab('${t}')">
        ${labels[t]}
      </button>`).join('')}
  </div>`;

  const h = getByType(activeTab);
  let content = '';
  if (activeTab === 'calc')    content = renderCalc(h);
  if (activeTab === 'vlsm')    content = renderVLSM(h);
  if (activeTab === 'overlap') content = renderOverlap(h);
  if (activeTab === 'ipv6')    content = renderIPv6(h);

  el.innerHTML = tabBar + `<div class="hist-content">${content}</div>`;
}

window._histSwitchTab = function(type) {
  activeTab = type;
  renderHistory();
};

// ── EXPORT ────────────────────────────────────────────────

export function exportHistoryCSV() {
  const h = getByType(activeTab);
  if (!h.length) { alert('Histórico vazio!'); return; }

  let header, rows;

  if (activeTab === 'calc') {
    header = 'IP,CIDR,Rede,Máscara,Broadcast,Hosts,Timestamp';
    rows   = h.map(x =>
      `${x.ip},${x.cidr},${x.data.network},${x.data.mask},${x.data.broadcast},${x.data.usable},${x.ts}`
    );
  } else if (activeTab === 'vlsm') {
    header = 'Base,CIDR Base,Sub-rede,CIDR,Rede,Primeiro Host,Último Host,Utilizáveis,Timestamp';
    rows   = h.flatMap(x =>
      x.rows.map(r =>
        `${x.baseIp},${x.baseCidr},${r.name},${r.cidr},${r.network},${r.first},${r.last},${r.usable},${x.ts}`
      )
    );
  } else if (activeTab === 'overlap') {
    header = 'Blocos,Resultado,Timestamp';
    rows   = h.map(x => `"${x.blocks.join(' | ')}","${x.result}",${x.ts}`);
  } else if (activeTab === 'ipv6') {
    header = 'Endereço,CIDR,Expandido,Rede,Tipo,Timestamp';
    rows   = h.map(x =>
      `${x.addr},${x.cidr},${x.data?.expanded || ''},${x.data?.network || ''},${x.data?.type || ''},${x.ts}`
    );
  }

  download(
    new Blob([[header, ...rows].join('\n')], { type: 'text/csv' }),
    `nibble-hist-${activeTab}.csv`
  );
}

export function exportHistoryJSON() {
  const h = getByType(activeTab);
  if (!h.length) { alert('Histórico vazio!'); return; }
  download(
    new Blob([JSON.stringify(h, null, 2)], { type: 'application/json' }),
    `nibble-hist-${activeTab}.json`
  );
}