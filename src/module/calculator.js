import {
  ip2int,
  int2ip,
  mask,
  validIP,
  toBin32,
  bigFmt,
  row,
  download,
} from "./utils.js";
import { addHistory } from "./history.js";

export let lastResult = null;

let expertMode = false;

const TIPS = {
  "máscara de sub-rede":
    "define quais bits pertencem à rede. 255 = bits fixos, 0 = bits livres para hosts",
  wildcard:
    "inverso da máscara — usado em firewalls e ACLs para indicar bits variáveis",
  "endereço de rede":
    "primeiro endereço do bloco — identifica a rede, não pode ser atribuído a hosts",
  broadcast:
    "último endereço — envia mensagens para todos os hosts da rede simultaneamente",
  "primeiro host": "primeiro IP utilizável (endereço de rede + 1)",
  "último host": "último IP utilizável (broadcast − 1)",
  "hosts utilizáveis":
    "IPs que podem ser atribuídos a dispositivos. fórmula: 2ⁿ − 2",
  "classe ip": "classificação histórica. A (1–126), B (128–191), C (192–223)",
  "notação cidr":
    "forma compacta de escrever rede + máscara. ex: /24 = 24 bits de rede",
};

function copyVal(text, btnEl) {
  const finish = () => {
    const orig = btnEl.textContent;
    btnEl.textContent = "✔";
    btnEl.classList.add("copy-btn--ok");
    setTimeout(() => {
      btnEl.textContent = "⎘";
      btnEl.classList.remove("copy-btn--ok");
    }, 1500);
  };

  if (navigator.clipboard?.writeText) {
    navigator.clipboard
      .writeText(text)
      .then(finish)
      .catch(() => fallbackCopy(text, finish));
  } else {
    fallbackCopy(text, finish);
  }
}

function fallbackCopy(text, cb) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.cssText = "position:fixed;opacity:0;pointer-events:none";
  document.body.appendChild(ta);
  ta.select();
  document.execCommand("copy");
  document.body.removeChild(ta);
  cb();
}

window._copyVal = copyVal;

function parseSmartInput() {
  const raw = document.getElementById("c-ip").value.trim();
  const match = raw.match(/^(\d{1,3}(?:\.\d{1,3}){3})\/(\d{1,2})$/);
  if (!match) return false;

  const ip = match[1];
  const cidr = Math.min(32, Math.max(1, +match[2]));

  document.getElementById("c-ip").value = ip;
  document.getElementById("c-sl").value = cidr;
  document.getElementById("c-sv").textContent = "/" + cidr;
  return true;
}

function ipTag(ipInt) {
  if (ipInt >>> 24 === 127) return ["loopback", "val-tag-loopback"];
  if (ipInt >>> 24 === 0 || ipInt === 0xffffffff)
    return ["especial", "val-tag-special"];
  if (ipInt >>> 24 === 10) return ["privado", "val-tag-private"];
  if (ipInt >>> 20 === 172 * 16 + 1) return ["privado", "val-tag-private"];
  if (ipInt >>> 16 === 192 * 256 + 168) return ["privado", "val-tag-private"];
  if (ipInt >>> 28 === 0b1110) return ["multicast", "val-tag-special"];
  return ["público", "val-tag-public"];
}

function rowEx(k, v, cls = "", copyText = "", extraTag = "") {
  const tip = TIPS[k];
  const helpBtn =
    !expertMode && tip
      ? `<span class="ok-help" tabindex="0" aria-label="${tip}">?<span class="ok-tooltip">${tip}</span></span>`
      : "";

  const textToCopy = (copyText || v).replace(/<[^>]+>/g, "").trim();
  const copyBtn = textToCopy
    ? `<button class="copy-btn" onclick="window._copyVal('${textToCopy.replace(/'/g, "\\'")}', this)" title="copiar ${textToCopy}">⎘</button>`
    : "";

  return `<div class="out-line">
    <span class="ok">${k}${helpBtn}</span>
    <span class="val ${cls}" style="display:flex;align-items:center;gap:6px">
      <span>${v}${extraTag}</span>${copyBtn}
    </span>
  </div>`;
}

function bitsHTML(ipInt, cidr) {
  const bin = toBin32(ipInt);
  const hostBits = 32 - cidr;
  const netPct = ((cidr / 32) * 100).toFixed(1);

  let octets = "";
  for (let oct = 0; oct < 4; oct++) {
    let bits = "";
    for (let b = 0; b < 8; b++) {
      const idx = oct * 8 + b;
      const val = bin[idx];
      const cls =
        idx < cidr
          ? `bit bit-net${val === "1" ? " bit-1" : ""}`
          : `bit bit-host${val === "1" ? " bit-1" : ""}`;
      bits += `<div class="${cls}" title="bit ${idx + 1}">${val}</div>`;
    }
    octets += `<div class="bits-octet-row">
      <span class="bits-octet-lbl">octeto ${oct + 1}</span>
      <div class="bits-viz">${bits}</div>
    </div>`;
  }

  return `<div class="bits-container">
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

function stepsHTML(ip, cidr, ipInt, mInt, netInt) {
  const fmt = (n) =>
    [0, 8, 16, 24].map((i) => toBin32(n).slice(i, i + 8)).join(".");

  return `<div class="steps-panel">
    <div class="steps-header" onclick="this.classList.toggle('open');this.nextElementSibling.classList.toggle('open')">
      <span class="steps-header-title">como foi calculado (AND bit a bit)</span>
      <span class="steps-header-toggle">▼</span>
    </div>
    <div class="steps-body">
      <div class="step-item"><span class="step-num">1.</span>
        <span class="step-text">IP em binário: <code>${fmt(ipInt)}</code> → <em>${ip}</em></span></div>
      <div class="step-item"><span class="step-num">2.</span>
        <span class="step-text">Máscara /${cidr}: <code>${fmt(mInt)}</code> → <em>${int2ip(mInt)}</em></span></div>
      <div class="step-item"><span class="step-num">3.</span>
        <span class="step-text">AND bit a bit = rede: <code>${fmt(netInt)}</code> → <em>${int2ip(netInt)}</em></span></div>
      <div class="step-item"><span class="step-num">4.</span>
        <span class="step-text">Broadcast: OR com wildcard → <em>${int2ip((netInt | (~mInt >>> 0)) >>> 0)}</em></span></div>
      <div class="step-item"><span class="step-num">5.</span>
        <span class="step-text">Hosts: 2^${32 - cidr} − 2 = <em>${(Math.pow(2, 32 - cidr) - 2).toLocaleString("pt-BR")}</em></span></div>
    </div>
  </div>`;
}

function modeBanner() {
  return `<div class="mode-banner">
    <span class="mode-banner-icon">◈</span>
    <span class="mode-banner-text">
      <strong>modo iniciante ativo</strong> — toque no <strong>?</strong> para ver dicas de cada campo.
    </span>
  </div>`;
}

function onReady(fn) {
  if (document.readyState !== "loading") fn();
  else document.addEventListener("DOMContentLoaded", fn);
}

onReady(() => {
  const cSl = document.getElementById("c-sl");
  const cSv = document.getElementById("c-sv");
  const cIp = document.getElementById("c-ip");

  cSl.addEventListener("input", () => (cSv.textContent = "/" + cSl.value));

  cIp.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      parseSmartInput();
      calculate();
    }
  });

  cIp.addEventListener("paste", () => {
    setTimeout(() => {
      if (parseSmartInput()) calculate();
    }, 0);
  });

  cIp.addEventListener("input", () => {
    parseSmartInput();
  });
});

export function setExpertMode(val) {
  expertMode = val;
  if (lastResult) calculate();
}

export function cEx(ip, cidr) {
  document.getElementById("c-ip").value = ip;
  document.getElementById("c-sl").value = cidr;
  document.getElementById("c-sv").textContent = "/" + cidr;
  calculate();
}

export function calculate() {
  parseSmartInput();

  const ip = document.getElementById("c-ip").value.trim();
  const cidr = +document.getElementById("c-sl").value;
  const out = document.getElementById("c-out");

  if (!validIP(ip)) {
    out.innerHTML =
      '<p class="err">// erro: IP inválido. ex: 192.168.1.0 ou 192.168.1.0/24</p>';
    return;
  }

  const ipInt = ip2int(ip);
  const mInt = mask(cidr);
  const netInt = (ipInt & mInt) >>> 0;
  const bcInt = (netInt | (~mInt >>> 0)) >>> 0;
  const fh = cidr < 31 ? netInt + 1 : netInt;
  const lh = cidr < 31 ? bcInt - 1 : bcInt;
  const total = Math.pow(2, 32 - cidr);
  const usable = cidr < 31 ? total - 2 : total;
  const wc = ~mInt >>> 0;

  let cls = "";
  const f = ipInt >>> 24;
  if (f < 128) cls = "A";
  else if (f < 192) cls = "B";
  else if (f < 224) cls = "C";
  else if (f < 240) cls = "D (multicast)";
  else cls = "E (reservado)";

  let priv = "";
  if ((ipInt & ip2int("255.0.0.0")) === ip2int("10.0.0.0"))
    priv = " — privado RFC1918";
  else if ((ipInt & ip2int("255.240.0.0")) === ip2int("172.16.0.0"))
    priv = " — privado RFC1918";
  else if ((ipInt & ip2int("255.255.0.0")) === ip2int("192.168.0.0"))
    priv = " — privado RFC1918";
  else priv = " — público";

  const [tagLabel, tagCls] = ipTag(ipInt);
  const tag = `<span class="val-tag ${tagCls}">${tagLabel}</span>`;

  lastResult = {
    ip,
    cidr,
    network: int2ip(netInt),
    mask: int2ip(mInt),
    broadcast: int2ip(bcInt),
    firstHost: int2ip(fh),
    lastHost: int2ip(lh),
    wildcard: int2ip(wc),
    usable,
    class: cls + priv,
    cidrNotation: int2ip(netInt) + "/" + cidr,
    timestamp: new Date().toISOString(),
  };

  out.innerHTML = `<div class="out">
    ${!expertMode ? modeBanner() : ""}
    ${rowEx("endereço ip", ip, "hi", ip, tag)}
    ${rowEx("máscara de sub-rede", int2ip(mInt), "", int2ip(mInt))}
    ${rowEx("wildcard", int2ip(wc), "", int2ip(wc))}
    ${rowEx("endereço de rede", int2ip(netInt), "hi", int2ip(netInt))}
    ${rowEx("broadcast", int2ip(bcInt), "", int2ip(bcInt))}
    ${rowEx("primeiro host", int2ip(fh), "", int2ip(fh))}
    ${rowEx("último host", int2ip(lh), "", int2ip(lh))}
    ${rowEx("hosts utilizáveis", usable.toLocaleString("pt-BR") + " (" + bigFmt(usable) + ")", "hi", String(usable))}
    ${rowEx("classe ip", cls + priv)}
    ${rowEx("notação cidr", int2ip(netInt) + "/" + cidr, "", int2ip(netInt) + "/" + cidr)}
    <div class="section-title">mapa de bits</div>
    ${bitsHTML(ipInt, cidr)}
    ${stepsHTML(ip, cidr, ipInt, mInt, netInt)}
  </div>`;

  addHistory(ip, cidr, lastResult);
}

export function exportJSON() {
  if (!lastResult) {
    alert("Calcule primeiro!");
    return;
  }
  download(
    new Blob([JSON.stringify(lastResult, null, 2)], {
      type: "application/json",
    }),
    `subnet-${lastResult.ip.replace(/\./g, "-")}.json`,
  );
}

export function exportCSV() {
  if (!lastResult) {
    alert("Calcule primeiro!");
    return;
  }
  const r = lastResult;
  const csv = [
    "campo,valor",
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
  ].join("\n");
  download(
    new Blob([csv], { type: "text/csv" }),
    `subnet-${r.ip.replace(/\./g, "-")}.csv`,
  );
}
