import { calculate, cEx, exportJSON, exportCSV,
         setExpertMode }                           from './module/calculator.js';
import { calcVLSM, vAddRow, vRemoveRow }          from './module/vlsm.js';
import { calcOverlap }                             from './module/overlap.js';
import { calcIPv6, ip6Ex }                         from './module/ipv6.js';
import { renderHistory, clearHistory,
         exportHistoryCSV, getAll }                from './module/history.js';
import { nextQuestion, answerQuiz,
         startNewRound }                           from './module/quiz.js';

export let expertMode = false;

const TAB_IDS = ['calc', 'vlsm', 'overlap', 'ipv6', 'history', 'quiz'];

function switchTab(id) {
  document.querySelectorAll('.tab').forEach((t, i) => {
    t.classList.toggle('active', TAB_IDS[i] === id);
  });
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.getElementById('tab-' + id).classList.add('active');
  if (id === 'history') renderHistory();
}

function loadFromHistory(i) {
  const h = getAll();
  const x = h[i];
  document.getElementById('c-ip').value = x.ip;
  const sl = document.getElementById('c-sl');
  sl.value = x.cidr;
  document.getElementById('c-sv').textContent = '/' + x.cidr;
  switchTab('calc');
  calculate();
}

function exportHistoryJSON() {
  const data = getAll();
  if (!data.length) { alert('Histórico vazio.'); return; }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a    = document.createElement('a');
  a.href     = URL.createObjectURL(blob);
  a.download = 'nibble-historico.json';
  a.click();
  URL.revokeObjectURL(a.href);
}

document.getElementById('c-sl').addEventListener('input', function () {
  document.getElementById('c-sv').textContent = '/' + this.value;
});

document.getElementById('ip6-sl').addEventListener('input', function () {
  document.getElementById('ip6-sv').textContent = '/' + this.value;
});

document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('c-mode-toggle');
  if (!toggle) return;

  toggle.classList.add('mode-active');

  toggle.addEventListener('click', () => {
    expertMode = !expertMode;
    toggle.textContent = expertMode ? '[ expert ]' : '[ inic ]';
    toggle.classList.toggle('mode-active', !expertMode);
    window._expertMode = expertMode;
    setExpertMode(expertMode);
  });
});

Object.assign(window, {
  switchTab,
  loadFromHistory,
  calculate,
  cEx,
  exportJSON,
  exportCSV,
  calcVLSM,
  vAddRow,
  vRemoveRow,
  calcOverlap,
  calcIPv6,
  ip6Ex,
  clearHistory,
  exportHistoryCSV,
  exportHistoryJSON,
  nextQuestion,
  answerQuiz,
  startNewRound,
});
