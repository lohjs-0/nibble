// ── helpers ────────────────────────────────────────────────────────────────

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

    const middle = Array(missing).fill('0000');
    const groups = [...left, ...middle, ...right];

    if (groups.length !== 8) throw new Error('invalid');

    return groups.map(g => {
      if (!g || g.length > 4) throw new Error('invalid');
      return g.padStart(4, '0');
    }).join(':');
  }

  const groups = addr.split(':');
  if (groups.length !== 8) throw new Error('invalid');

  return groups.map(g => {
    if (!g || g.length > 4) throw new Error('invalid');
    return g.padStart(4, '0');
  }).join(':');
}

function ip6ToBigInt(expanded) {
  return expanded
    .split(':')
    .reduce((acc, hex) => (acc << 16n) | BigInt(parseInt(hex, 16)), 0n);
}

function bigIntToIP6(n) {
  const groups = [];
  for (let i = 0; i < 8; i++) {
    groups.unshift((n & 0xffffn).toString(16).padStart(4, '0'));
    n >>= 16n;
  }
  return groups.join(':');
}

function compressIPv6(expanded) {
  const groups = expanded.split(':').map(g => parseInt(g, 16).toString(16));

  let best = { start: -1, len: 0 };
  let cur  = { start: -1, len: 0 };

  for (let i = 0; i < groups.length; i++) {
    if (groups[i] === '0') {
      if (cur.start === -1) cur = { start: i, len: 1 };
      else cur.len++;
      if (cur.len > best.len) best = { ...cur };
    } else {
      cur = { start: -1, len: 0 };
    }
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
  if (addrBig === 1n)                                    return 'loopback (::1)';
  if (addrBig === 0n)                                    return 'não especificado (::)';
  if ((addrBig >> 120n) === 0xffn)                       return 'multicast (ff00::/8)';
  if ((addrBig >> 118n) === 0b1111111010n)               return 'link-local (fe80::/10)';
  if ((addrBig >> 118n) === 0b1111111011n)               return 'site-local (fec0::/10) [depreciado]';
  if ((addrBig >> 121n) === 0b1111110n)                  return 'ULA - unique local (fc00::/7)';
  if ((addrBig >> 96n)  === 0x20010db8n)                 return 'documentação (2001:db8::/32)';
  if ((addrBig >> 112n) === 0x2002n)                     return '6to4 (2002::/16)';
  if ((addrBig >> 32n)  === 0xffffn && addrBig >> 32n === 0xffffn &&
      (addrBig >> 32n & 0xffff0000n) === 0n)             return 'IPv4-mapeado (::ffff:0:0/96)';
  return 'global unicast';
}

function row(label, value, cls = '') {
  return `<div class="out-line">
    <span class="lbl">${label}</span>
    <span class="${cls || 'ok'}">${value}</span>
  </div>`;
}

// ── exports ────────────────────────────────────────────────────────────────

export function ip6Ex(addr, cidr) {
  const slashIdx = addr.indexOf('/');
  if (slashIdx !== -1) {
    if (cidr === undefined) cidr = +addr.slice(slashIdx + 1);
    addr = addr.slice(0, slashIdx).trim();
  }
  document.getElementById('ip6-addr').value = addr;
  const sl = document.getElementById('ip6-sl');
  sl.value = cidr;
  document.getElementById('ip6-sv').textContent = '/' + cidr;
  calcIPv6();
}

export function calcIPv6() {
  // strip accidental "/prefix" that might come along in the address field
  const rawFull = document.getElementById('ip6-addr').value.trim();
  const slashIdx = rawFull.indexOf('/');
  const raw    = slashIdx !== -1 ? rawFull.slice(0, slashIdx).trim() : rawFull;
  const prefix = +document.getElementById('ip6-sl').value;
  const out    = document.getElementById('ip6-out');

  let expanded;
  try {
    expanded = expandIPv6(raw);
  } catch {
    out.innerHTML = '<p class="err">// erro: endereço IPv6 inválido</p>';
    return;
  }

  const parts = expanded.split(':');
  if (parts.length !== 8 || !/^[0-9a-f:]+$/.test(expanded)) {
    out.innerHTML = '<p class="err">// erro: endereço IPv6 inválido</p>';
    return;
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

  const hexStr = expanded.replace(/:/g, '');
  let binStr   = '';
  for (const c of hexStr) binStr += parseInt(c, 16).toString(2).padStart(4, '0');

  let bHtml = '<div class="bits-viz">';
  for (let i = 0; i < 128; i++) {
    if (i && i % 16 === 0) bHtml += '<div class="bit bit-sep"></div>';
    bHtml += `<div class="bit ${i < prefix ? 'bit-net' : 'bit-host'}"
      style="width:12px;height:12px;font-size:7px">${binStr[i]}</div>`;
  }
  bHtml += `</div>
    <p class="bits-lbl">${prefix} bits de prefixo / ${128 - prefix} bits de interface</p>`;

  const fmtBig = n => {
    const num = Number(n);
    if (num >= 1e15) return (num / 1e15).toFixed(2) + 'Q';
    if (num >= 1e12) return (num / 1e12).toFixed(2) + 'T';
    if (num >= 1e9)  return (num / 1e9).toFixed(2)  + 'B';
    return n.toLocaleString();
  };

  out.innerHTML = `<div class="out">
    ${row('endereço (comprimido)', compressed, 'hi')}
    ${row('endereço (expandido)', expanded)}
    ${row('tipo', ip6Type(addrBig))}
    ${row('comprimento do prefixo', '/' + prefix)}
    ${row('rede (network)', netCompressed, 'hi')}
    ${row('último endereço', bcCompressed)}
    ${row('primeiro host', compressIPv6(bigIntToIP6(firstHost)))}
    ${row('último host',   compressIPv6(bigIntToIP6(lastHost)))}
    ${row('total de endereços', '2^' + (128 - prefix) + ' ≈ ' + fmtBig(totalHosts), 'hi')}
    ${row('notação cidr', netCompressed + '/' + prefix)}
    <div class="out-line" style="flex-direction:column;align-items:flex-start;gap:4px">
      <span class="ok">mapa de bits (128 bits)</span>${bHtml}
    </div>
  </div>`;
}