export function ip2int(ip) {
  const p = ip.trim().split('.').map(Number);
  return ((p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]) >>> 0;
}

export function int2ip(n) {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}

export function mask(cidr) {
  return cidr === 0 ? 0 : (0xFFFFFFFF << (32 - cidr)) >>> 0;
}

export function validIP(ip) {
  const p = ip.trim().split('.');
  return p.length === 4 && p.every(x => {
    const n = +x;
    return x !== '' && !isNaN(n) && n >= 0 && n <= 255;
  });
}

export function toBin32(n) {
  return ('0'.repeat(32) + (n >>> 0).toString(2)).slice(-32);
}

// ── IPv6 ─────────────────────────────────────────────────

export function expandIPv6(addr) {
  addr = addr.toLowerCase();
  if (addr.includes('::')) {
    const [left, right] = addr.split('::');
    const l = left  ? left.split(':')  : [];
    const r = right ? right.split(':') : [];
    const missing = 8 - l.length - r.length;
    return [...l, ...Array(missing).fill('0000'), ...r]
      .map(g => g.padStart(4, '0'))
      .join(':');
  }
  return addr.split(':').map(g => g.padStart(4, '0')).join(':');
}

export function ip6ToBigInt(expanded) {
  return expanded.split(':')
    .reduce((acc, g) => acc * 65536n + BigInt(parseInt(g, 16)), 0n);
}

export function bigIntToIP6(n) {
  const groups = [];
  for (let i = 0; i < 8; i++) {
    groups.unshift((n % 65536n).toString(16).padStart(4, '0'));
    n /= 65536n;
  }
  return groups.join(':');
}

export function compressIPv6(expanded) {
  const groups = expanded.split(':');
  let bestStart = -1, bestLen = 0, curStart = -1, curLen = 0;
  for (let i = 0; i < groups.length; i++) {
    if (groups[i] === '0000') {
      curLen++;
      if (curStart === -1) curStart = i;
    } else {
      if (curLen > bestLen) { bestLen = curLen; bestStart = curStart; }
      curLen = 0; curStart = -1;
    }
  }
  if (curLen > bestLen) { bestLen = curLen; bestStart = curStart; }
  if (bestLen < 2) return groups.map(g => parseInt(g, 16).toString(16)).join(':');
  const l = groups.slice(0, bestStart).map(g => parseInt(g, 16).toString(16));
  const r = groups.slice(bestStart + bestLen).map(g => parseInt(g, 16).toString(16));
  return (l.length ? l.join(':') : '') + '::' + (r.length ? r.join(':') : '');
}

export function ip6Type(bigAddr) {
  if (bigAddr >> 120n === 0n && (bigAddr & 1n) === 1n && bigAddr >> 1n === 0n)
    return 'loopback (::1)';
  if (bigAddr >> 118n === 0xfe80n >> 6n) return 'link-local';
  if (bigAddr >> 121n === 0xfc00n >> 9n) return 'ULA (endereço local único)';
  if (bigAddr >> 120n === 0xffn)         return 'multicast';
  if (bigAddr >> 32n  === 0x20010db8n)   return 'documentação (2001:db8::/32)';
  return 'global unicast';
}

// ── FORMATAÇÃO ────────────────────────────────────────────

export function bigFmt(n) {
  if (typeof n === 'bigint') n = Number(n);
  if (n >= 1e15) return (n / 1e15).toFixed(2) + 'Q';
  if (n >= 1e12) return (n / 1e12).toFixed(2) + 'T';
  if (n >= 1e9)  return (n / 1e9).toFixed(2)  + 'B';
  if (n >= 1e6)  return (n / 1e6).toFixed(2)  + 'M';
  if (n >= 1e3)  return (n / 1e3).toFixed(2)  + 'K';
  return n.toLocaleString('pt-BR');
}

export function row(k, v, cls = '') {
  return `<div class="out-line">
    <span class="ok">${k}</span>
    <span class="val ${cls}">${v}</span>
  </div>`;
}

// ── DOWNLOAD ──────────────────────────────────────────────

export function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
}

// ── SHUFFLE ───────────────────────────────────────────────

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}