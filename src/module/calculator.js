import { ip2int, int2ip, mask, validIP, toBin32, bigFmt, row, download } from './utils.js';
import { addHistory } from './history.js';

export let lastResult = null;

// Em módulos ES o DOM já está pronto — DOMContentLoaded pode nunca disparar.
// Usamos o padrão seguro: checa readyState e cai no listener só se necessário.
function onReady(fn) {
  if (document.readyState !== 'loading') fn();
  else document.addEventListener('DOMContentLoaded', fn);
}

onReady(() => {
  const cSl = document.getElementById('c-sl');
  const cSv = document.getElementById('c-sv');

  cSl.addEventListener('input', () => (cSv.textContent = '/' + cSl.value));
  document.getElementById('c-ip').addEventListener('keydown', e => {
    if (e.key === 'Enter') calculate();
  });
});

export function cEx(ip, cidr) {
  const cSl = document.getElementById('c-sl');
  const cSv = document.getElementById('c-sv');
  document.getElementById('c-ip').value = ip;
  cSl.value       = cidr;
  cSv.textContent = '/' + cidr;
  calculate();
}

export function calculate() {
  const cSl  = document.getElementById('c-sl');
  const ip   = document.getElementById('c-ip').value.trim();
  const cidr = +cSl.value;
  const out  = document.getElementById('c-out');

  if (!validIP(ip)) {
    out.innerHTML = '<p class="err">// erro: IP inválido. formato: X.X.X.X</p>';
    return;
  }

  const ipInt  = ip2int(ip);
  const mInt   = mask(cidr);
  const netInt = (ipInt & mInt) >>> 0;
  const bcInt  = (netInt | (~mInt >>> 0)) >>> 0;
  const fh     = cidr < 31 ? netInt + 1 : netInt;
  const lh     = cidr < 31 ? bcInt  - 1 : bcInt;
  const total  = Math.pow(2, 32 - cidr);
  const usable = cidr < 31 ? total - 2 : total;
  const wc     = (~mInt) >>> 0;

  let cls = '';
  const f = ipInt >>> 24;
  if      (f < 128) cls = 'A';
  else if (f < 192) cls = 'B';
  else if (f < 224) cls = 'C';
  else if (f < 240) cls = 'D (multicast)';
  else              cls = 'E (reservado)';

  let priv = '';
  if      ((ipInt & ip2int('255.0.0.0'))   === ip2int('10.0.0.0'))    priv = ' — privado RFC1918';
  else if ((ipInt & ip2int('255.240.0.0')) === ip2int('172.16.0.0'))  priv = ' — privado RFC1918';
  else if ((ipInt & ip2int('255.255.0.0')) === ip2int('192.168.0.0')) priv = ' — privado RFC1918';
  else                                                                  priv = ' — público';

  const binIp = toBin32(ipInt);
  let bitsHtml = '<div class="bits-viz">';
  for (let i = 0; i < 32; i++) {
    if (i && i % 8 === 0) bitsHtml += '<div class="bit bit-sep"></div>';
    bitsHtml += `<div class="bit ${i < cidr ? 'bit-net' : 'bit-host'}">${binIp[i]}</div>`;
  }
  bitsHtml += `</div>
    <p class="bits-lbl">rede (verde) / host (azul) — ${cidr} bits rede, ${32 - cidr} bits host</p>`;

  lastResult = {
    ip, cidr,
    network:      int2ip(netInt),
    mask:         int2ip(mInt),
    broadcast:    int2ip(bcInt),
    firstHost:    int2ip(fh),
    lastHost:     int2ip(lh),
    wildcard:     int2ip(wc),
    usable,
    class:        cls + priv,
    cidrNotation: int2ip(netInt) + '/' + cidr,
    timestamp:    new Date().toISOString(),
  };

  out.innerHTML = `<div class="out">
    ${row('endereço ip', ip, 'hi')}
    ${row('máscara de sub-rede', int2ip(mInt))}
    ${row('wildcard', int2ip(wc))}
    ${row('endereço de rede', int2ip(netInt), 'hi')}
    ${row('broadcast', int2ip(bcInt))}
    ${row('primeiro host', int2ip(fh))}
    ${row('último host', int2ip(lh))}
    ${row('hosts utilizáveis', usable.toLocaleString('pt-BR') + ' (' + bigFmt(usable) + ')', 'hi')}
    ${row('classe ip', cls + priv)}
    ${row('notação cidr', int2ip(netInt) + '/' + cidr)}
    <div class="out-line" style="flex-direction:column;align-items:flex-start;gap:4px">
      <span class="ok">mapa de bits</span>${bitsHtml}
    </div>
  </div>`;

  addHistory(ip, cidr, lastResult);
}

export function exportJSON() {
  if (!lastResult) { alert('Calcule primeiro!'); return; }
  const blob = new Blob([JSON.stringify(lastResult, null, 2)], { type: 'application/json' });
  download(blob, `subnet-${lastResult.ip.replace(/\./g, '-')}.json`);
}

export function exportCSV() {
  if (!lastResult) { alert('Calcule primeiro!'); return; }
  const r   = lastResult;
  const csv = [
    'campo,valor',
    `IP,${r.ip}`,
    `CIDR,/${r.cidr}`,
    `Máscara,${r.mask}`,
    `Wildcard,${r.wildcard}`,
    `Rede,${r.network}`,
    `Broadcast,${r.broadcast}`,
    `Primeiro Host,${r.firstHost}`,
    `Último Host,${r.lastHost}`,
    `Hosts Utilizáveis,${r.usable}`,
    `Classe,${r.class}`,
    `Timestamp,${r.timestamp}`,
  ].join('\n');
  download(new Blob([csv], { type: 'text/csv' }), `subnet-${r.ip.replace(/\./g, '-')}.csv`);
}