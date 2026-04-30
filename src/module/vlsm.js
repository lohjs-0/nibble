import { ip2int, int2ip, mask, validIP, bigFmt } from './utils.js';
import { addHistoryVLSM } from './history.js';

let vRows = 2;

function isExpert() { return !!window._expertMode; }

function copyVal(text, btnEl) {
  const finish = () => {
    btnEl.textContent = '✔';
    btnEl.classList.add('copy-btn--ok');
    setTimeout(() => { btnEl.textContent = '⎘'; btnEl.classList.remove('copy-btn--ok'); }, 1500);
  };
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(finish).catch(() => fallbackCopy(text, finish));
  } else { fallbackCopy(text, finish); }
}

function fallbackCopy(text, cb) {
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
  document.body.appendChild(ta); ta.select(); document.execCommand('copy');
  document.body.removeChild(ta); cb();
}

window._copyValVlsm = copyVal;

function copyBtn(text) {
  return `<button class="copy-btn" onclick="window._copyValVlsm('${text.replace(/'/g,"\\'")}',this)" title="copiar ${text}">⎘</button>`;
}

function modeBanner(text) {
  if (isExpert()) return '';
  return `<div class="mode-banner">
    <span class="mode-banner-icon">◈</span>
    <span class="mode-banner-text">${text}</span>
  </div>`;
}

function toBin32(n) { return (n >>> 0).toString(2).padStart(32, '0'); }

function bitsHTML(netInt, cidr, label = '') {
  const bin      = toBin32(netInt);
  const hostBits = 32 - cidr;
  const netPct   = (cidr / 32 * 100).toFixed(1);
  let octets = '';
  for (let oct = 0; oct < 4; oct++) {
    let bits = '';
    for (let b = 0; b < 8; b++) {
      const idx = oct * 8 + b;
      const val = bin[idx];
      const cls = idx < cidr
        ? `bit bit-net${val==='1'?' bit-1':''}`
        : `bit bit-host${val==='1'?' bit-1':''}`;
      bits += `<div class="${cls}" title="bit ${idx+1}">${val}</div>`;
    }
    octets += `<div class="bits-octet-row">
      <span class="bits-octet-lbl">octeto ${oct+1}</span>
      <div class="bits-viz">${bits}</div>
    </div>`;
  }
  return `<div class="bits-container" style="margin:6px 0 10px">
    ${label ? `<div class="bits-sub-label">${label}</div>` : ''}
    ${octets}
    <div class="bits-legend">
      <div class="bits-legend-item"><div class="bits-legend-dot bits-legend-net"></div>rede (${cidr} bits)</div>
      <div class="bits-legend-item"><div class="bits-legend-dot bits-legend-host"></div>host (${hostBits} bits)</div>
    </div>
    <div class="bits-proportion">
      <div class="bits-proportion-bar">
        <div class="bits-proportion-net" style="width:${netPct}%"></div>
        <div class="bits-proportion-host"></div>
      </div>
      <div class="bits-proportion-labels">
        <span class="bits-proportion-net-lbl">/${cidr} rede</span>
        <span class="bits-proportion-host-lbl">${hostBits} bits host</span>
      </div>
    </div>
  </div>`;
}

function stepsHTML(rows) {
  return `<div class="steps-panel" style="margin-top:12px">
    <div class="steps-header" onclick="this.classList.toggle('open');this.nextElementSibling.classList.toggle('open')">
      <span class="steps-header-title">como foi calculado (VLSM passo a passo)</span>
      <span class="steps-header-toggle">▼</span>
    </div>
    <div class="steps-body">
      <div class="step-item"><span class="step-num">0.</span>
        <span class="step-text">Sub-redes ordenadas do maior para o menor para minimizar desperdício.</span></div>
      ${rows.map((r, i) => {
        const bits = 32 - r.cidr;
        return `<div class="step-item"><span class="step-num">${i+1}.</span>
          <span class="step-text">
            <strong>${r.name}</strong>: ${r.hosts} hosts → precisa de ${r.hosts+2} endereços →
            2<sup>${bits}</sup> = ${Math.pow(2,bits)} → /${r.cidr} →
            rede <em>${r.network}</em>, broadcast <em>${r.broadcast}</em>, utilizáveis: <em>${r.usable}</em>
          </span>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}

function parseSmartBaseInput() {
  const raw = document.getElementById('v-ip').value.trim();
  const match = raw.match(/^(\d{1,3}(?:\.\d{1,3}){3})\/(\d{1,2})$/);
  if (!match) return false;
  const ip   = match[1];
  const cidr = Math.min(30, Math.max(1, +match[2]));
  document.getElementById('v-ip').value    = ip;
  document.getElementById('v-cidr').value  = cidr;
  return true;
}

function onReady(fn) {
  if (document.readyState !== 'loading') fn();
  else document.addEventListener('DOMContentLoaded', fn);
}

onReady(() => {
  const vIp = document.getElementById('v-ip');
  if (!vIp) return;
  vIp.addEventListener('paste', () => { setTimeout(parseSmartBaseInput, 0); });
  vIp.addEventListener('input', () => { parseSmartBaseInput(); });
  vIp.addEventListener('keydown', e => { if (e.key === 'Enter') { parseSmartBaseInput(); calcVLSM(); } });
});

export function vAddRow() {
  vRows++;
  const d = document.createElement('div');
  d.className = 'row v-row';
  d.innerHTML = `<span class="lbl">sub-rede ${vRows}</span>
    <input class="ti" placeholder="nº de hosts" inputmode="numeric"/>`;
  document.getElementById('v-subnets').appendChild(d);
}

export function vRemoveRow() {
  const rows = document.querySelectorAll('.v-row');
  if (rows.length > 1) { rows[rows.length - 1].remove(); vRows--; }
}

export function calcVLSM() {
  parseSmartBaseInput();

  const baseIp   = document.getElementById('v-ip').value.trim();
  const baseCidr = +document.getElementById('v-cidr').value;
  const out      = document.getElementById('v-out');

  if (!validIP(baseIp) || isNaN(baseCidr) || baseCidr < 1 || baseCidr > 30) {
    out.innerHTML = '<p class="err">// erro: bloco base inválido. ex: 192.168.1.0/24 ou cole no campo base</p>';
    return;
  }

  const inputs = [...document.querySelectorAll('.v-row input')]
    .map(x => +x.value).filter(n => n > 0);

  if (!inputs.length) {
    out.innerHTML = '<p class="err">// erro: informe ao menos uma sub-rede</p>';
    return;
  }

  const sorted      = [...inputs].sort((a, b) => b - a);
  const totalNeeded = sorted.reduce((s, h) => s + Math.pow(2, Math.ceil(Math.log2(h + 2))), 0);
  const avail       = Math.pow(2, 32 - baseCidr);

  if (totalNeeded >= avail) {
    out.innerHTML = `<p class="err">// erro: espaço insuficiente. Precisa de ${bigFmt(totalNeeded)} endereços, disponível: ${bigFmt(avail - 2)} (${bigFmt(avail)} menos rede e broadcast do bloco base)</p>`;
    return;
  }

  let cursor = ip2int(baseIp) & mask(baseCidr);

  const rows = sorted.map((hosts, i) => {
    const bits    = Math.ceil(Math.log2(hosts + 2));
    const subCidr = 32 - bits;
    const netInt  = cursor;
    const bcInt   = (netInt | (~mask(subCidr) >>> 0)) >>> 0;
    cursor        = bcInt + 1;
    return {
      name:      'sub-rede ' + (i + 1),
      hosts,
      cidr:      subCidr,
      netInt,
      network:   int2ip(netInt),
      broadcast: int2ip(bcInt),
      first:     int2ip(netInt + 1),
      last:      int2ip(bcInt - 1),
      usable:    Math.pow(2, bits) - 2,
    };
  });

  // ── salva no histórico ──────────────────────────────────
  addHistoryVLSM(baseIp, baseCidr, rows);

  const TIPS = {
    cidr:        'prefixo da sub-rede — quanto maior o número, menor o bloco',
    rede:        'endereço que identifica a sub-rede, não atribuível a hosts',
    primeiro:    'primeiro IP que pode ser atribuído a um dispositivo',
    utilizaveis: 'quantidade de IPs que podem ser atribuídos a dispositivos',
  };

  const tip = k => !isExpert()
    ? `<span class="ok-help" tabindex="0">?<span class="ok-tooltip">${TIPS[k]}</span></span>`
    : '';

  const banner = modeBanner(
    '<strong>VLSM</strong> aloca sub-redes de tamanhos diferentes dentro de um bloco, do maior pro menor, sem desperdiçar endereços.'
  );

  const expertSection = isExpert() ? `
    <div class="section-title" style="margin-top:16px">mapa de bits por sub-rede</div>
    ${rows.map(r => bitsHTML(r.netInt, r.cidr, r.name + ' — ' + r.network + '/' + r.cidr)).join('')}
    ${stepsHTML(rows)}
  ` : '';

  out.innerHTML = `
    ${banner}
    <div class="out" style="margin-top:8px">
      <div class="section-title">resultado vlsm — ${rows.length} sub-redes alocadas</div>
      <div class="vtable-wrap">
        <table class="vtable">
          <tr>
            <th>sub-rede</th>
            <th>hosts req.</th>
            <th>cidr ${tip('cidr')}</th>
            <th>rede ${tip('rede')}</th>
            <th>primeiro host ${tip('primeiro')}</th>
            <th>último host</th>
            <th>utilizáveis ${tip('utilizaveis')}</th>
            <th>copiar</th>
          </tr>
          ${rows.map(r => `<tr>
            <td>
              <span class="net-chip"
                onclick="window.cEx('${r.network}',${r.cidr});window.switchTab('calc')"
                title="abrir ${r.network}/${r.cidr} na calculadora">
                ${r.name}
              </span>
            </td>
            <td>${r.hosts}</td>
            <td>/${r.cidr}</td>
            <td>${r.network}</td>
            <td>${r.first}</td>
            <td>${r.last}</td>
            <td>${r.usable}</td>
            <td style="white-space:nowrap">
              ${copyBtn(r.network + '/' + r.cidr)}
              ${copyBtn(r.first + '–' + r.last)}
            </td>
          </tr>`).join('')}
        </table>
      </div>
      ${expertSection}
    </div>`;
}