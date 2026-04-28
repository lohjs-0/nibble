import { ip2int, int2ip, mask, validIP, bigFmt } from './utils.js';

let vRows = 2;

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
  const baseIp   = document.getElementById('v-ip').value.trim();
  const baseCidr = +document.getElementById('v-cidr').value;
  const out      = document.getElementById('v-out');

  if (!validIP(baseIp) || isNaN(baseCidr) || baseCidr < 1 || baseCidr > 30) {
    out.innerHTML = '<p class="err">// erro: bloco base inválido</p>';
    return;
  }

  const inputs = [...document.querySelectorAll('.v-row input')]
    .map(x => +x.value)
    .filter(n => n > 0);

  if (!inputs.length) {
    out.innerHTML = '<p class="err">// erro: informe ao menos uma sub-rede</p>';
    return;
  }

  // Ordena do maior pro menor (best practice VLSM)
  const sorted = [...inputs].sort((a, b) => b - a);

  const totalNeeded = sorted.reduce(
    (s, h) => s + Math.pow(2, Math.ceil(Math.log2(h + 2))), 0
  );
  const avail = Math.pow(2, 32 - baseCidr);

  if (totalNeeded > avail) {
    out.innerHTML = `<p class="err">// erro: espaço insuficiente.
      Precisa de ${bigFmt(totalNeeded)} endereços, disponível: ${bigFmt(avail)}</p>`;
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
      name:   'sub-rede ' + (i + 1),
      hosts, cidr: subCidr,
      network:   int2ip(netInt),
      broadcast: int2ip(bcInt),
      first:     int2ip(netInt + 1),
      last:      int2ip(bcInt  - 1),
      usable:    Math.pow(2, bits) - 2,
    };
  });

  out.innerHTML = `<div class="out" style="margin-top:8px">
    <div class="section-title">// resultado vlsm — ${rows.length} sub-redes alocadas</div>
    <div class="vtable-wrap">
      <table class="vtable">
        <tr>
          <th>sub-rede</th><th>hosts req.</th><th>cidr</th>
          <th>rede</th><th>primeiro host</th><th>último host</th><th>utilizáveis</th>
        </tr>
        ${rows.map(r => `<tr>
          <td>
            <span class="net-chip"
              onclick="window.cEx('${r.network}', ${r.cidr}); window.switchTab('calc')"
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
        </tr>`).join('')}
      </table>
    </div>
  </div>`;
}