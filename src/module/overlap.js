import { ip2int, int2ip, mask, validIP } from './utils.js';
import { addHistoryOverlap } from './history.js';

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

window._copyValOv = copyVal;

function copyBtn(text) {
  return `<button class="copy-btn" onclick="window._copyValOv('${text.replace(/'/g,"\\'")}',this)" title="copiar">⎘</button>`;
}

function modeBanner() {
  if (isExpert()) return '';
  return `<div class="mode-banner">
    <span class="mode-banner-icon">◈</span>
    <span class="mode-banner-text">
      <strong>Sobreposição</strong> ocorre quando dois blocos CIDR compartilham endereços.
      Isso causa conflitos em roteadores e firewalls.
    </span>
  </div>`;
}

function toBin32(n) { return (n >>> 0).toString(2).padStart(32, '0'); }

function bitsCompareHTML(a, b) {
  const cidrA = +a.cidr.split('/')[1];
  const cidrB = +b.cidr.split('/')[1];

  function renderRow(bin, cidr, label) {
    let octets = '';
    for (let oct = 0; oct < 4; oct++) {
      let bits = '';
      for (let bit = 0; bit < 8; bit++) {
        const idx = oct * 8 + bit;
        const val = bin[idx];
        const cls = idx < cidr
          ? `bit bit-net${val==='1'?' bit-1':''}`
          : `bit bit-host${val==='1'?' bit-1':''}`;
        bits += `<div class="${cls}" title="bit ${idx+1}">${val}</div>`;
      }
      octets += `<div class="bits-octet-row">
        <span class="bits-octet-lbl">oct ${oct+1}</span>
        <div class="bits-viz">${bits}</div>
      </div>`;
    }
    return `<div class="bits-container" style="margin:4px 0 8px">
      <div class="bits-sub-label">${label}</div>${octets}
    </div>`;
  }

  return `<div class="expert-bits-compare">
    ${renderRow(toBin32(a.net), cidrA, a.cidr + ' — rede: ' + int2ip(a.net))}
    ${renderRow(toBin32(b.net), cidrB, b.cidr + ' — rede: ' + int2ip(b.net))}
  </div>`;
}

function stepsHTML(a, b, overlaps) {
  const cidrA = +a.cidr.split('/')[1];
  const cidrB = +b.cidr.split('/')[1];
  return `<div class="steps-panel" style="margin-top:8px">
    <div class="steps-header" onclick="this.classList.toggle('open');this.nextElementSibling.classList.toggle('open')">
      <span class="steps-header-title">como foi verificado</span>
      <span class="steps-header-toggle">▼</span>
    </div>
    <div class="steps-body">
      <div class="step-item"><span class="step-num">1.</span>
        <span class="step-text"><strong>${a.cidr}</strong>: rede = <em>${int2ip(a.net)}</em>, broadcast = <em>${int2ip(a.bc)}</em></span></div>
      <div class="step-item"><span class="step-num">2.</span>
        <span class="step-text"><strong>${b.cidr}</strong>: rede = <em>${int2ip(b.net)}</em>, broadcast = <em>${int2ip(b.bc)}</em></span></div>
      <div class="step-item"><span class="step-num">3.</span>
        <span class="step-text">A.net ≤ B.bc <strong>E</strong> B.net ≤ A.bc → <em>${overlaps ? '✓ sobreposição' : '✗ sem sobreposição'}</em></span></div>
      ${overlaps ? `<div class="step-item"><span class="step-num">4.</span>
        <span class="step-text">Os primeiros ${Math.min(cidrA,cidrB)} bits se sobrepõem — blocos compartilham endereços.</span></div>` : ''}
    </div>
  </div>`;
}

export function calcOverlap() {
  const raw = document.getElementById('ov-input').value;
  const out = document.getElementById('ov-out');

  const lines = raw.trim().split('\n').map(s => s.trim()).filter(Boolean);

  if (lines.length < 2) {
    out.innerHTML = '<p class="err">// informe ao menos 2 blocos CIDR</p>';
    return;
  }

  const parsed = [];
  for (const l of lines) {
    const [ip, cidr] = l.split('/');
    if (!validIP(ip) || isNaN(+cidr)) {
      out.innerHTML = `<p class="err">// erro: "${l}" inválido. use formato X.X.X.X/CIDR</p>`;
      return;
    }
    const m   = mask(+cidr);
    const net = (ip2int(ip) & m) >>> 0;
    const bc  = (net | (~m >>> 0)) >>> 0;
    parsed.push({ cidr: l, net, bc });
  }

  let html       = modeBanner() + '<div style="margin-top:8px">';
  let anyOverlap = false;
  const pairs    = [];

  for (let i = 0; i < parsed.length; i++) {
    for (let j = i + 1; j < parsed.length; j++) {
      const a        = parsed[i], b = parsed[j];
      const overlaps = a.net <= b.bc && b.net <= a.bc;
      if (overlaps) anyOverlap = true;

      pairs.push({ pair: `${a.cidr} ↔ ${b.cidr}`, overlaps });

      const netA = int2ip(a.net), bcA = int2ip(a.bc);
      const netB = int2ip(b.net), bcB = int2ip(b.bc);

      const beginnerExplain = !isExpert() && overlaps
        ? `<div class="explain-block" style="margin-top:6px">
            <div class="explain-title">por que isso é um problema?</div>
            <div class="explain-text">
              Um pacote pode ser roteado para dois lugares diferentes, causando comportamento imprevisível.
            </div>
          </div>`
        : '';

      const expertSection = isExpert() ? bitsCompareHTML(a, b) + stepsHTML(a, b, overlaps) : '';

      html += `<div class="overlap-item">
        <span class="overlap-badge ${overlaps ? 'ov-bad' : 'ov-ok'}">${overlaps ? 'SOBREPOSIÇÃO' : 'OK'}</span>
        <div style="flex:1">
          <div class="ov-text" style="display:flex;align-items:center;gap:6px">
            <span>${a.cidr} ↔ ${b.cidr}</span>
            ${copyBtn(a.cidr + '\n' + b.cidr)}
          </div>
          <div class="ov-sub" style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px">
            ${overlaps
              ? `<span>⚠ sobreposição — revisar firewall</span>`
              : `<span>blocos independentes, sem conflito</span>`}
          </div>
          ${overlaps ? `
          <div class="ov-sub" style="margin-top:4px;display:flex;gap:8px;flex-wrap:wrap">
            <span>${a.cidr}: ${netA}–${bcA} ${copyBtn(netA + '–' + bcA)}</span>
            <span>${b.cidr}: ${netB}–${bcB} ${copyBtn(netB + '–' + bcB)}</span>
          </div>` : ''}
          ${beginnerExplain}
          ${expertSection}
        </div>
      </div>`;
    }
  }

  if (!anyOverlap) {
    html += `<div style="color:#28c840;font-size:12px;padding:10px 0">
      // ✓ nenhuma sobreposição detectada entre os ${parsed.length} blocos
    </div>`;
  }

  html += '</div>';
  out.innerHTML = html;

  // ── salva no histórico ──────────────────────────────────
  const resultText = anyOverlap
    ? pairs.filter(p => p.overlaps).map(p => `⚠ ${p.pair}`).join(' | ')
    : `✓ sem sobreposição (${parsed.length} blocos)`;
  addHistoryOverlap(lines, resultText);
}