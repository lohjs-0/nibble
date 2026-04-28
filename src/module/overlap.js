import { ip2int, mask, validIP } from './utils.js';   // ← imports que estavam faltando

export function calcOverlap() {
  const lines = document.getElementById('ov-input').value
    .trim().split('\n').map(s => s.trim()).filter(Boolean);
  const out = document.getElementById('ov-out');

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

  let html       = '<div style="margin-top:8px">';
  let anyOverlap = false;

  for (let i = 0; i < parsed.length; i++) {
    for (let j = i + 1; j < parsed.length; j++) {
      const a        = parsed[i], b = parsed[j];
      const overlaps = a.net <= b.bc && b.net <= a.bc;
      if (overlaps) anyOverlap = true;

      html += `<div class="overlap-item">
        <span class="overlap-badge ${overlaps ? 'ov-bad' : 'ov-ok'}">
          ${overlaps ? 'SOBREPOSIÇÃO' : 'OK'}
        </span>
        <div>
          <div class="ov-text">${a.cidr} ↔ ${b.cidr}</div>
          <div class="ov-sub">${overlaps
            ? '⚠ esses blocos se sobrepõem — revisar regras de firewall'
            : 'blocos independentes, sem conflito'
          }</div>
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
}