import { shuffle } from './utils.js';

// ── BANCO DE QUESTÕES ─────────────────────────────────────

const questions = [
  {
    q: 'Quantos hosts utilizáveis existem em uma sub-rede /24?',
    opts: ['254', '256', '255', '128'], a: 0, tag: 'IPv4 Básico',
    exp: 'Uma /24 tem 2^8 = 256 endereços. Subtrai rede e broadcast: 256 - 2 = 254 hosts.',
  },
  {
    q: 'Qual é a máscara de sub-rede de uma rede /27?',
    opts: ['255.255.255.224', '255.255.255.192', '255.255.255.240', '255.255.255.128'], a: 0, tag: 'Máscaras',
    exp: '/27 = 11111111.11111111.11111111.11100000 = 255.255.255.224',
  },
  {
    q: 'O bloco 10.0.0.0/8 pertence a qual classe e tipo?',
    opts: ['Classe A — privado', 'Classe B — privado', 'Classe A — público', 'Classe C — privado'], a: 0, tag: 'RFC 1918',
    exp: '10.0.0.0/8 é Classe A. RFC 1918 define 10.0.0.0–10.255.255.255 como privado.',
  },
  {
    q: 'Quantas sub-redes /26 cabem dentro de uma /24?',
    opts: ['4', '8', '2', '16'], a: 0, tag: 'Divisão de sub-redes',
    exp: '/26 adiciona 2 bits. 2^2 = 4 sub-redes de /26 dentro de uma /24.',
  },
  {
    q: 'Qual é o endereço de broadcast de 192.168.10.64/26?',
    opts: ['192.168.10.127', '192.168.10.255', '192.168.10.128', '192.168.10.63'], a: 0, tag: 'Broadcast',
    exp: '/26 tem 64 endereços. 64 + 64 - 1 = 127. Broadcast = 192.168.10.127',
  },
  {
    q: 'O endereço 172.16.0.1 pertence a qual bloco privado?',
    opts: ['172.16.0.0/12', '172.16.0.0/16', '172.0.0.0/8', '172.16.0.0/24'], a: 0, tag: 'RFC 1918',
    exp: 'RFC 1918 define 172.16.0.0 a 172.31.255.255, que é o bloco /12.',
  },
  {
    q: 'Qual prefixo IPv6 é reservado para link-local?',
    opts: ['fe80::/10', 'fc00::/7', 'ff00::/8', '2001::/32'], a: 0, tag: 'IPv6',
    exp: 'fe80::/10 é o espaço link-local. Usado para comunicação no segmento local.',
  },
  {
    q: 'Quantos hosts úteis tem uma /30?',
    opts: ['2', '4', '6', '0'], a: 0, tag: 'Point-to-Point',
    exp: '/30 tem 4 endereços. Remove rede e broadcast: 4 - 2 = 2. Usado em links ponto-a-ponto.',
  },
  {
    q: 'O que é VLSM?',
    opts: ['Máscara de comprimento variável', 'Protocolo de roteamento dinâmico', 'Tipo de endereço IPv6', 'Método de criptografia'], a: 0, tag: 'VLSM',
    exp: 'Variable Length Subnet Masking — permite sub-redes de tamanhos diferentes, otimizando uso de IPs.',
  },
  {
    q: 'Qual é o primeiro host utilizável em 192.168.1.0/25?',
    opts: ['192.168.1.1', '192.168.1.0', '192.168.1.126', '192.168.1.128'], a: 0, tag: 'Hosts',
    exp: 'O endereço de rede é 192.168.1.0. O primeiro host é o próximo: 192.168.1.1.',
  },
  {
    q: 'Quantos bits de host existem em um endereço /20?',
    opts: ['12', '20', '8', '4'], a: 0, tag: 'Bits',
    exp: '32 bits total - 20 bits de rede = 12 bits de host. 2^12 = 4096 endereços.',
  },
  {
    q: 'O wildcard de uma /24 é:',
    opts: ['0.0.0.255', '255.255.255.0', '0.0.255.0', '255.0.0.0'], a: 0, tag: 'Wildcard',
    exp: 'Wildcard é o inverso da máscara. /24 = 255.255.255.0 → wildcard = 0.0.0.255.',
  },
  {
    q: 'Qual endereço pertence à sub-rede 10.1.1.128/26?',
    opts: ['10.1.1.150', '10.1.1.64', '10.1.1.200', '10.1.1.127'], a: 0, tag: 'Pertencimento',
    exp: '/26 a partir de .128 vai até .191. 10.1.1.150 está nesse range.',
  },
  {
    q: 'O prefixo ULA no IPv6 começa com:',
    opts: ['fc00::/7', 'fe80::/10', 'ff00::/8', '2001:db8::/32'], a: 0, tag: 'IPv6 ULA',
    exp: 'Unique Local Address usa fc00::/7, cobrindo fc00:: a fdff::. Análogo ao privado IPv4.',
  },
  {
    q: 'Quantas sub-redes /28 existem em uma /24?',
    opts: ['16', '8', '32', '4'], a: 0, tag: 'Divisão',
    exp: '/28 adiciona 4 bits ao /24. 2^4 = 16 sub-redes.',
  },
];

// ── DICAS DE REVISÃO POR TAG ──────────────────────────────

const tagTips = {
  'Broadcast':           'Revise o cálculo de endereços de broadcast em sub-redes /26 e /27. Pratique: dado um bloco, calcule rede + primeiro host + broadcast + último host.',
  'Máscaras':            'Pratique converter prefixos CIDR para notação decimal e binária. Memorize os valores: /25=128, /26=192, /27=224, /28=240, /29=248, /30=252.',
  'Divisão de sub-redes':'Exercite a fórmula 2^(bits emprestados). Dado um /24, quantas /26, /27 ou /28 cabem? Desenhe a hierarquia.',
  'RFC 1918':            'Fixe os três blocos privados: 10/8, 172.16/12 e 192.168/16. Pratique identificar se um IP é privado ou público rapidamente.',
  'IPv4 Básico':         'Revise a fórmula 2^n − 2 para hosts utilizáveis. Teste com /28, /27, /26, /25 e /24.',
  'VLSM':                'Pratique alocar sub-redes de tamanhos diferentes num espaço de endereçamento. Ordene por tamanho decrescente e aloque sequencialmente.',
  'IPv6':                'Estude os prefixos especiais: fe80::/10 (link-local), fc00::/7 (ULA), ff00::/8 (multicast), 2001::/32 (Teredo).',
  'IPv6 ULA':            'Compare ULA (fc00::/7) com endereços privados IPv4. Lembre: fdXX::/48 é o formato típico de ULA globalmente único.',
  'Point-to-Point':      'Entenda por que /30 e /31 são usados em links ponto-a-ponto. Compare os dois e saiba quando cada um é preferível.',
  'Hosts':               'Certifique-se de saber localizar o primeiro e o último host de qualquer sub-rede a partir do endereço de rede e do prefixo.',
  'Bits':                'Consolide a relação entre prefixo, bits de host e número total de endereços: total = 2^(32 − prefixo).',
  'Wildcard':            'Lembre: wildcard = 255.255.255.255 − máscara. Pratique calcular wildcards para /24, /27 e /28 (usados em ACLs).',
  'Pertencimento':       'Dado um IP e um prefixo, saiba calcular o início e o fim do bloco para verificar se o endereço pertence à sub-rede.',
  'Divisão':             'Reforce a divisão binária de espaços de endereçamento. Visualize como um /24 se fragmenta em /25 → /26 → /27 → /28.',
};

const DEFAULT_TIP = 'Revise os conceitos das tags com erro e pratique exercícios antes da próxima rodada.';

// ── ESTADO ────────────────────────────────────────────────

const ROUND_SIZE = 10;

let shuffled   = [];
let qIdx       = 0;
let qCorrect   = 0;
let qTotal     = 0;
let qAnswered  = false;
let qStreak    = 0;
let qMaxStreak = 0;
let qHistory   = [];
let qStarted   = false;

// ── TELA FINAL ────────────────────────────────────────────

function showResult() {
  const pct = Math.round((qCorrect / qTotal) * 100);

  const headline =
    pct === 100 ? 'Perfeito! 🏆 Domínio total.' :
    pct >= 80   ? 'Muito bem!' :
    pct >= 60   ? 'Bom esforço, continue praticando.' :
                  'Revise os conceitos e tente novamente.';

  const subline =
    pct === 100 ? `Você acertou todas as ${qTotal} questões. Incrível!` :
    pct >= 80   ? `Você acertou ${qCorrect} de ${qTotal} questões. ${
                    (() => {
                      // identifica a tag com mais erros para mencionar nominalmente
                      const tagMap2 = {};
                      qHistory.forEach(({ tag, correct }) => {
                        if (!tagMap2[tag]) tagMap2[tag] = { ok: 0, fail: 0 };
                        correct ? tagMap2[tag].ok++ : tagMap2[tag].fail++;
                      });
                      const worst = Object.entries(tagMap2)
                        .filter(([, v]) => v.fail > 0)
                        .sort((a, b) => b[1].fail - a[1].fail)[0];
                      return worst
                        ? `Deu uma escorregada em <strong style="color:#28c840">${worst[0]}</strong>, mas no geral está ótimo.`
                        : 'Excelente desempenho!';
                    })()
                  }` :
                  `Você acertou ${qCorrect} de ${qTotal} questões. Há espaço para melhorar!`;

  // monta mapa de acertos/erros por tag
  const tagMap = {};
  qHistory.forEach(({ tag, correct }) => {
    if (!tagMap[tag]) tagMap[tag] = { ok: 0, fail: 0 };
    correct ? tagMap[tag].ok++ : tagMap[tag].fail++;
  });

  const weakTags   = Object.entries(tagMap)
    .filter(([, v]) => v.fail > 0)
    .sort((a, b) => b[1].fail - a[1].fail);
  const strongTags = Object.entries(tagMap)
    .filter(([, v]) => v.fail === 0 && v.ok > 0);

  // monta dica de revisão baseada na tag com mais erros
  const learnTip = weakTags.length
    ? (() => {
        const [topTag] = weakTags[0];
        const tip = tagTips[topTag] || DEFAULT_TIP;
        const extraTags = weakTags.slice(1).map(([t]) => t);
        const extra = extraTags.length
          ? ` Também revise: <strong style="color:#28c840">${extraTags.join(', ')}</strong>.`
          : '';
        return tip + extra;
      })()
    : 'Excelente! Todos os tópicos dominados. Tente aumentar a dificuldade ou explore sub-tópicos avançados.';

  // circunferência do anel: r=32 → 2π×32 ≈ 201
  const CIRC   = 201;
  const offset = CIRC - (pct / 100) * CIRC;

  // esconde opções, feedback e botão próxima
  document.getElementById('q-opts').innerHTML     = '';
  document.getElementById('q-fb').className       = 'quiz-feedback';
  document.getElementById('q-fb').textContent     = '';
  document.getElementById('q-next').style.display = 'none';
  document.getElementById('q-tag').textContent    = 'resultado final';

  // injeta tela de resultado no lugar da pergunta
  document.getElementById('q-question').innerHTML = `
    <div style="font-family:inherit;text-align:left">

      <!-- cabeçalho: anel + headline -->
      <div style="display:flex;align-items:center;gap:16px;border:1px solid #1a3a1a;border-radius:8px;padding:16px;margin-bottom:14px">
        <div style="flex-shrink:0;position:relative;width:72px;height:72px">
          <svg width="72" height="72" viewBox="0 0 72 72" style="transform:rotate(-90deg)">
            <circle cx="36" cy="36" r="32" fill="none" stroke="#1a3a1a" stroke-width="6"/>
            <circle id="q-result-ring"
              cx="36" cy="36" r="32" fill="none"
              stroke="#28c840" stroke-width="6"
              stroke-linecap="round"
              stroke-dasharray="${CIRC}"
              stroke-dashoffset="${CIRC}"/>
          </svg>
          <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none">
            <span style="font-size:15px;color:#28c840;font-weight:600">${pct}%</span>
            <span style="font-size:9px;color:#3a7a3a">acertos</span>
          </div>
        </div>
        <div>
          <div style="font-size:15px;color:#28c840;font-weight:600;margin-bottom:4px">${headline}</div>
          <div style="font-size:12px;color:#3a7a3a;line-height:1.5">${subline}</div>
        </div>
      </div>

      <!-- stats -->
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:14px">
        ${[
          [`${qCorrect}/${qTotal}`, 'acertos'],
          [`${qMaxStreak} 🔥`,      'maior sequência'],
          [`${pct}%`,               'aproveitamento'],
        ].map(([val, lbl]) => `
          <div style="border:1px solid #1a3a1a;border-radius:6px;padding:10px;text-align:center">
            <div style="color:#28c840;font-size:17px;font-weight:600">${val}</div>
            <div style="color:#3a7a3a;font-size:10px;margin-top:2px">${lbl}</div>
          </div>`).join('')}
      </div>

      <!-- forças / fraquezas -->
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px">
        <div style="border:1px solid #1a3a1a;border-radius:6px;padding:12px">
          <div style="color:#3a7a3a;font-size:10px;text-transform:uppercase;letter-spacing:.05em;margin-bottom:8px">Forças</div>
          ${strongTags.length
            ? strongTags.map(([tag]) =>
                `<div style="display:inline-block;font-size:11px;color:#28c840;background:#0d2b0d;border:1px solid #1a4a1a;border-radius:20px;padding:3px 9px;margin:2px 2px 2px 0">✓ ${tag}</div>`
              ).join('')
            : `<div style="font-size:11px;color:#3a7a3a">—</div>`}
        </div>
        <div style="border:1px solid #1a3a1a;border-radius:6px;padding:12px">
          <div style="color:#3a7a3a;font-size:10px;text-transform:uppercase;letter-spacing:.05em;margin-bottom:8px">Fraquezas</div>
          ${weakTags.length
            ? weakTags.map(([tag, v]) =>
                `<div style="display:inline-block;font-size:11px;color:#ff6b6b;background:#2b0d0d;border:1px solid #4a1a1a;border-radius:20px;padding:3px 9px;margin:2px 2px 2px 0">✗ ${tag} (${v.fail} erro${v.fail > 1 ? 's' : ''})</div>`
              ).join('')
            : `<div style="font-size:11px;color:#28c840">nenhum erro! 🎉</div>`}
        </div>
      </div>

      <!-- direção de aprendizado -->
      <div style="border:1px solid #1a3a1a;border-radius:6px;padding:12px;margin-bottom:16px">
        <div style="color:#3a7a3a;font-size:10px;text-transform:uppercase;letter-spacing:.05em;margin-bottom:6px">Direção de aprendizado recomendada</div>
        <div style="font-size:12px;color:#b0c8b0;line-height:1.7">${learnTip}</div>
      </div>

      <!-- botão nova rodada -->
      <button class="btn btn-sm" onclick="startNewRound()" style="width:100%">Nova rodada</button>

    </div>
  `;

  // duplo rAF garante que o elemento já está no DOM antes de animar
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const ring = document.getElementById('q-result-ring');
      if (ring) {
        ring.style.transition       = 'stroke-dashoffset 1s ease';
        ring.style.strokeDashoffset = offset;
      }
    });
  });
}

// ── FUNÇÕES PÚBLICAS ──────────────────────────────────────

export function startNewRound() {
  qStarted = false;
  nextQuestion();
}

export function nextQuestion() {
  // fim da rodada → mostra resultado (antes de qualquer reset)
  if (qStarted && qIdx >= ROUND_SIZE) {
    showResult();
    return;
  }

  // inicia primeira rodada ou reinicia após ver resultado (qStarted=false)
  if (!qStarted) {
    shuffled = shuffle(questions).slice(0, ROUND_SIZE);
    qIdx     = 0;
    qStarted = true;

    // reseta contadores ao iniciar nova rodada
    if (qTotal > 0) {
      qCorrect   = 0;
      qTotal     = 0;
      qStreak    = 0;
      qMaxStreak = 0;
      qHistory   = [];
      document.getElementById('q-correct').textContent = '0';
      document.getElementById('q-total').textContent   = '0';
      document.getElementById('q-pct').textContent     = '—';
      document.getElementById('q-prog').style.width    = '0%';
    }
  }

  const q   = shuffled[qIdx++];
  qAnswered = false;

  document.getElementById('q-question').textContent = q.q;
  document.getElementById('q-tag').textContent      = q.tag + ` · ${qIdx}/${ROUND_SIZE}`;
  document.getElementById('q-fb').textContent       = '';
  document.getElementById('q-fb').className         = 'quiz-feedback';
  document.getElementById('q-next').style.display   = 'none'; // esconde até responder
  document.getElementById('q-prog').style.width     = ((qIdx / ROUND_SIZE) * 100) + '%';

  const streakEl = document.getElementById('q-streak');
  if (streakEl) streakEl.textContent = qStreak >= 3 ? `🔥 ${qStreak}` : '';

  const opts = shuffle(q.opts.map((o, i) => ({ text: o, correct: i === q.a })));

  document.getElementById('q-opts').innerHTML = opts.map(o =>
    `<button class="quiz-opt"
      onclick="answerQuiz(this, ${o.correct}, '${q.exp.replace(/'/g, "\\'")}')"
    >${o.text}</button>`
  ).join('');
}

export function answerQuiz(btn, correct, exp) {
  if (qAnswered) return;
  qAnswered = true;
  qTotal++;

  const currentTag = document.getElementById('q-tag').textContent.split(' · ')[0];
  qHistory.push({ tag: currentTag, correct });

  if (correct) {
    qCorrect++;
    qStreak++;
    qMaxStreak = Math.max(qMaxStreak, qStreak);
    btn.classList.add('correct');
  } else {
    qStreak = 0;
    btn.classList.add('wrong');
    document.querySelectorAll('.quiz-opt').forEach(b => {
      const fn = b.getAttribute('onclick') || '';
      if (b !== btn && fn.includes('true')) b.classList.add('correct');
    });
  }

  document.querySelectorAll('.quiz-opt').forEach(b => (b.disabled = true));

  const streakEl = document.getElementById('q-streak');
  if (streakEl) streakEl.textContent = qStreak >= 3 ? `🔥 ${qStreak}` : '';

  const fb       = document.getElementById('q-fb');
  fb.textContent = (correct ? '✓ correto! ' : '✗ errado. ') + exp;
  fb.className   = 'quiz-feedback ' + (correct ? 'fb-ok' : 'fb-err');

  document.getElementById('q-correct').textContent = qCorrect;
  document.getElementById('q-total').textContent   = qTotal;
  document.getElementById('q-pct').textContent     = Math.round((qCorrect / qTotal) * 100) + '%';

  const nextBtn         = document.getElementById('q-next');
  nextBtn.style.display = 'inline-block';

  if (qIdx >= ROUND_SIZE) {
    nextBtn.textContent = 'ver resultado →';
  } else {
    nextBtn.textContent = 'próxima →';
  }
}