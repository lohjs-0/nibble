import { addHistoryIPv6 } from './history.js';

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

window._copyVal6 = copyVal;

function parseSmartInput6() {
  const raw = document.getElementById('ip6-addr').value.trim();
  const idx = raw.indexOf('/');
  if (idx === -1) return false;
  const addr = raw.slice(0, idx).trim();
  const cidr = Math.min(128, Math.max(1, +raw.slice(idx + 1)));
  if (isNaN(cidr)) return false;
  document.getElementById('ip6-addr').value     = addr;
  document.getElementById('ip6-sl').value       = cidr;
  document.getElementById('ip6-sv').textContent = '/' + cidr;
  return true;
}

function modeBanner() {
  if (isExpert()) return '';
  return `<div class="mode-banner">
    <span class="mode-banner-icon">◈</span>
    <span class="mode-banner-text">
      <strong>IPv6</strong> usa endereços de 128 bits em hexadecimal.
      O <em>::</em> substitui grupos de zeros consecutivos.
    </span>
  </div>`;
}

function rowEx(label, value, cls = '', tip = '', copyText = '') {
  const help = (!isExpert() && tip)
    ? `<span class="ok-help" tabindex="0" aria-label="${tip}">?<span class="ok-tooltip">${tip}</span></span>`
    : '';
  const textToCopy = (copyText || value).replace(/<[^>]+>/g, '').trim();
  const copyBtn = textToCopy
    ? `<button class="copy-btn" onclick="window._copyVal6('${textToCopy.replace(/'/g, "\\'")}',this)" title="copiar">⎘</button>`
    : '';
  return `<div class="out-line">
    <span class="ok">${label}${help}</span>
    <span class="val ${cls}" style="display:flex;align-items:center;gap:6px">
      <span>${value}</span>${copyBtn}
    </span>
  </div>`;
}

const TIPS = {
  comprimido: 'forma curta — zeros à esquerda omitidos, grupos de zeros viram ::',
  expandido:  'forma completa com todos os 8 grupos de 4 dígitos hexadecimais',
  tipo:       'categoria: global (roteável), link-local (só rede local), ULA (privado), multicast',
  prefixo:    'equivalente ao CIDR do IPv4 — quantos bits identificam a rede',
  rede:       'endereço da rede — bits de interface zerados',
  ultimo:     'último endereço do bloco — bits de interface em 1',
  primeiro:   'primeiro endereço utilizável após o endereço de rede',
  ultimoHost: 'último endereço utilizável antes do fim do bloco',
  total:      'quantidade de endereços — em IPv6 os números são astronomicamente grandes',
  cidr:       'notação compacta unindo endereço de rede e comprimento do prefixo',
};

function expandIPv6(addr) {
  addr = addr.trim().toLowerCase();
  if (!/^[0-9a-f:]+$/.test(addr)) throw new Error('invalid');
  if (addr.includes('::')) {
    const sides = addr.split('::');
    if (sides.length > 2) throw new Error('invalid');
    const left  = sides[0] ? sides[0].split(':') : [];
    const right = sides[1] ? sides[1].split(':') : [];
    const missing = 8 - left.length - right.length;
    if (missing < 0) throw new Error('invalid');
    const groups = [...left, ...Array(missing).fill('0000'), ...right];
    if (groups.length !== 8) throw new Error('invalid');
    return groups.map(g => { if (!g || g.length > 4) throw new Error('invalid'); return g.padStart(4, '0'); }).join(':');
  }
  const groups = addr.split(':');
  if (groups.length !== 8) throw new Error('invalid');
  return groups.map(g => { if (!g || g.length > 4) throw new Error('invalid'); return g.padStart(4, '0'); }).join(':');
}

function ip6ToBigInt(expanded) {
  return expanded.split(':').reduce((acc, hex) => (acc << 16n) | BigInt(parseInt(hex, 16)), 0n);
}

function bigIntToIP6(n) {
  const groups = [];
  for (let i = 0; i < 8; i++) { groups.unshift((n & 0xffffn).toString(16).padStart(4, '0')); n >>= 16n; }
  return groups.join(':');
}

function compressIPv6(expanded) {
  const groups = expanded.split(':').map(g => parseInt(g, 16).toString(16));
  let best = { start: -1, len: 0 }, cur = { start: -1, len: 0 };
  for (let i = 0; i < groups.length; i++) {
    if (groups[i] === '0') {
      if (cur.start === -1) cur = { start: i, len: 1 }; else cur.len++;
      if (cur.len > best.len) best = { ...cur };
    } else { cur = { start: -1, len: 0 }; }
  }
  if (best.len > 1) {
    const before = groups.slice(0, best.start).join(':');
    const after  = groups.slice(best.start + best.len).join(':');
    if (!before && !after) return '::';
    if (!before) return '::' + after;
    if (!after)  return before + '::';
    return before + '::' + after;
  }
  return groups.join(':');
}

function ip6Type(addrBig) {
  if (addrBig === 1n)                      return 'loopback (::1)';
  if (addrBig === 0n)                      return 'não especificado (::)';
  if ((addrBig >> 120n) === 0xffn)         return 'multicast (ff00::/8)';
  if ((addrBig >> 118n) === 0b1111111010n) return 'link-local (fe80::/10)';
  if ((addrBig >> 118n) === 0b1111111011n) return 'site-local (fec0::/10) [depreciado]';
  if ((addrBig >> 121n) === 0b1111110n)    return 'ULA — unique local (fc00::/7)';
  if ((addrBig >> 96n)  === 0x20010db8n)   return 'documentação (2001:db8::/32)';
  if ((addrBig >> 112n) === 0x2002n)       return '6to4 (2002::/16)';
  return 'global unicast';
}

function expertBitsHTML(binStr, prefix) {
  let html = '<div class="bits-viz-wrap" style="display:flex;flex-wrap:wrap;gap:4px 0">';
  for (let group = 0; group < 8; group++) {
    html += `<div class="bits-octet-row"><span class="bits-octet-lbl">grupo ${group + 1}</span><div class="bits-viz">`;
    for (let b = 0; b < 16; b++) {
      const idx = group * 16 + b;
      const val = binStr[idx];
      const cls = idx < prefix ? `bit bit-net${val==='1'?' bit-1':''}` : `bit bit-host${val==='1'?' bit-1':''}`;
      html += `<div class="${cls}" style="width:10px;height:10px;font-size:6px" title="bit ${idx+1}">${val}</div>`;
    }
    html += `</div></div>`;
  }
  html += `</div>
    <div class="bits-legend" style="margin-top:6px">
      <div class="bits-legend-item"><div class="bits-legend-dot bits-legend-net"></div>prefixo (${prefix} bits)</div>
      <div class="bits-legend-item"><div class="bits-legend-dot bits-legend-host"></div>interface (${128-prefix} bits)</div>
    </div>
    <div class="bits-proportion">
      <div class="bits-proportion-bar">
        <div class="bits-proportion-net" style="width:${(prefix/128*100).toFixed(1)}%"></div>
        <div class="bits-proportion-host"></div>
      </div>
      <div class="bits-proportion-labels">
        <span class="bits-proportion-net-lbl">/${prefix} prefixo</span>
        <span class="bits-proportion-host-lbl">${128-prefix} bits interface</span>
      </div>
    </div>`;
  return html;
}

function stepsHTML(expanded, prefix, netCompressed, bcCompressed, totalHosts) {
  const hostBits = 128 - prefix;
  return `<div class="steps-panel" style="margin-top:12px">
    <div class="steps-header" onclick="this.classList.toggle('open');this.nextElementSibling.classList.toggle('open')">
      <span class="steps-header-title">como foi calculado (IPv6 passo a passo)</span>
      <span class="steps-header-toggle">▼</span>
    </div>
    <div class="steps-body">
      <div class="step-item"><span class="step-num">1.</span>
        <span class="step-text">Endereço expandido: <code>${expanded}</code></span></div>
      <div class="step-item"><span class="step-num">2.</span>
        <span class="step-text">Prefixo /${prefix} → ${prefix} bits em 1, ${hostBits} em 0</span></div>
      <div class="step-item"><span class="step-num">3.</span>
        <span class="step-text">Rede (AND com máscara): <em>${netCompressed}</em></span></div>
      <div class="step-item"><span class="step-num">4.</span>
        <span class="step-text">Último endereço (OR com wildcard): <em>${bcCompressed}</em></span></div>
      <div class="step-item"><span class="step-num">5.</span>
        <span class="step-text">Total: 2<sup>${hostBits}</sup> = <em>${totalHosts.toLocaleString()}</em></span></div>
    </div>
  </div>`;
}

function onReady(fn) {
  if (document.readyState !== 'loading') fn();
  else document.addEventListener('DOMContentLoaded', fn);
}

onReady(() => {
  const sl   = document.getElementById('ip6-sl');
  const sv   = document.getElementById('ip6-sv');
  const addr = document.getElementById('ip6-addr');

  sl.addEventListener('input', () => (sv.textContent = '/' + sl.value));
  addr.addEventListener('keydown', e => { if (e.key === 'Enter') { parseSmartInput6(); calcIPv6(); } });
  addr.addEventListener('paste', () => { setTimeout(() => { if (parseSmartInput6()) calcIPv6(); }, 0); });
  addr.addEventListener('input', () => { parseSmartInput6(); });
});

export function ip6Ex(addr, cidr) {
  const slashIdx = addr.indexOf('/');
  if (slashIdx !== -1) {
    if (cidr === undefined) cidr = +addr.slice(slashIdx + 1);
    addr = addr.slice(0, slashIdx).trim();
  }
  document.getElementById('ip6-addr').value     = addr;
  document.getElementById('ip6-sl').value       = cidr;
  document.getElementById('ip6-sv').textContent = '/' + cidr;
  calcIPv6();
}

export function calcIPv6() {
  parseSmartInput6();

  const rawFull  = document.getElementById('ip6-addr').value.trim();
  const slashIdx = rawFull.indexOf('/');
  const raw      = slashIdx !== -1 ? rawFull.slice(0, slashIdx).trim() : rawFull;
  const prefix   = +document.getElementById('ip6-sl').value;
  const out      = document.getElementById('ip6-out');

  let expanded;
  try { expanded = expandIPv6(raw); }
  catch { out.innerHTML = '<p class="err">// erro: endereço IPv6 inválido</p>'; return; }

  if (expanded.split(':').length !== 8 || !/^[0-9a-f:]+$/.test(expanded)) {
    out.innerHTML = '<p class="err">// erro: endereço IPv6 inválido</p>'; return;
  }

  const addrBig    = ip6ToBigInt(expanded);
  const hostBits   = BigInt(128 - prefix);
  const prefBits   = BigInt(prefix);
  const netMask    = ((1n << prefBits) - 1n) << hostBits;
  const netAddr    = addrBig & netMask;
  const bcAddr     = netAddr | ((1n << hostBits) - 1n);
  const firstHost  = netAddr + 1n;
  const lastHost   = bcAddr  - 1n;
  const totalHosts = 1n << hostBits;

  const compressed    = compressIPv6(expanded);
  const netCompressed = compressIPv6(bigIntToIP6(netAddr));
  const bcCompressed  = compressIPv6(bigIntToIP6(bcAddr));
  const firstC        = compressIPv6(bigIntToIP6(firstHost));
  const lastC         = compressIPv6(bigIntToIP6(lastHost));

  const hexStr = expanded.replace(/:/g, '');
  let binStr   = '';
  for (const c of hexStr) binStr += parseInt(c, 16).toString(2).padStart(4, '0');

  const fmtBig = n => {
    const num = Number(n);
    if (num >= 1e15) return (num / 1e15).toFixed(2) + 'Q';
    if (num >= 1e12) return (num / 1e12).toFixed(2) + 'T';
    if (num >= 1e9)  return (num / 1e9).toFixed(2)  + 'B';
    return n.toLocaleString();
  };

  const beginnerBits = !isExpert() ? (() => {
    let bHtml = '<div class="bits-viz-wrap">';
    for (let i = 0; i < 128; i++) {
      if (i && i % 16 === 0) bHtml += '<div class="bit bit-sep"></div>';
      const val = binStr[i];
      const cls = i < prefix ? `bit bit-net${val==='1'?' bit-1':''}` : `bit bit-host${val==='1'?' bit-1':''}`;
      bHtml += `<div class="${cls}" style="width:12px;height:12px;font-size:7px">${val}</div>`;
    }
    return bHtml + `</div>
      <div class="bits-legend" style="margin-top:6px">
        <div class="bits-legend-item"><div class="bits-legend-dot bits-legend-net"></div>prefixo (${prefix} bits)</div>
        <div class="bits-legend-item"><div class="bits-legend-dot bits-legend-host"></div>interface (${128-prefix} bits)</div>
      </div>
      <p class="bits-lbl">${prefix} bits de prefixo / ${128-prefix} bits de interface</p>`;
  })() : '';

  const expertSection = isExpert() ? `
    ${expertBitsHTML(binStr, prefix)}
    ${stepsHTML(expanded, prefix, netCompressed, bcCompressed, totalHosts)}
  ` : '';

  out.innerHTML = `
    ${modeBanner()}
    <div class="out">
      ${rowEx('endereço (comprimido)', compressed,       'hi', TIPS.comprimido, compressed)}
      ${rowEx('endereço (expandido)',  expanded,          '',  TIPS.expandido,  expanded)}
      ${rowEx('tipo',                  ip6Type(addrBig),  '',  TIPS.tipo)}
      ${rowEx('comprimento do prefixo','/' + prefix,     '',  TIPS.prefixo)}
      ${rowEx('rede (network)',         netCompressed,    'hi', TIPS.rede,      netCompressed)}
      ${rowEx('último endereço',        bcCompressed,     '',  TIPS.ultimo,     bcCompressed)}
      ${rowEx('primeiro host',          firstC,           '',  TIPS.primeiro,   firstC)}
      ${rowEx('último host',            lastC,            '',  TIPS.ultimoHost, lastC)}
      ${rowEx('total de endereços', '2^'+(128-prefix)+' ≈ '+fmtBig(totalHosts), 'hi', TIPS.total)}
      ${rowEx('notação cidr', netCompressed+'/'+prefix,  '',  TIPS.cidr, netCompressed+'/'+prefix)}
      <div class="section-title">mapa de bits (128 bits)</div>
      ${beginnerBits}
      ${expertSection}
    </div>`;

  // ── salva no histórico ──────────────────────────────────
  addHistoryIPv6(compressed, prefix, {
    expanded,
    compressed,
    network:    netCompressed,
    last:       bcCompressed,
    firstHost:  firstC,
    lastHost:   lastC,
    type:       ip6Type(addrBig),
  });
}