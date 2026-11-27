'use strict';

const stateKey = 'is1500-study-v1';
const passes = [...document.querySelectorAll('[name="studiepass"]')];
const scores = [...document.querySelectorAll('[name="poang"]')];
const goal = document.querySelector('#course-goal');
const saveStatus = document.querySelector('#save-status');

function readState() {
  try {
    return JSON.parse(localStorage.getItem(stateKey)) ?? {};
  } catch {
    return {};
  }
}

function updateTotals() {
  const completed = passes.filter(input => input.checked).length;
  const graded = scores.filter(input => input.value !== '' && input.validity.valid);
  const points = graded.reduce((total, input) => total + input.valueAsNumber, 0);

  document.querySelector('#plan-progress').value = completed + ' av ' + passes.length + ' klara';
  document.querySelector('#exam-score').value =
    points.toLocaleString('sv-SE') + ' av ' + scores.length * 8 + ' poäng · ' +
    graded.length + ' av ' + scores.length + ' rättade';
}

function restoreState() {
  const state = readState();
  for (const input of passes) {
    input.checked = state.passes?.[input.value] === true;
  }
  for (const input of scores) {
    input.value = state.scores?.[input.dataset.module] ?? '';
  }
  goal.value = /^[A-E]$/.test(state.goal ?? '') ? state.goal : 'E';
  updateTotals();
}

function saveState(update) {
  const state = readState();
  update(state);

  try {
    localStorage.setItem(stateKey, JSON.stringify(state));
    saveStatus.textContent = 'Sparat på den här enheten.';
  } catch {
    saveStatus.textContent = 'Webbläsaren kunde inte spara dina ändringar.';
  }

  updateTotals();
}

for (const input of passes) {
  input.addEventListener('change', () => saveState(state => {
    state.passes = { ...state.passes, [input.value]: input.checked };
  }));
}

for (const input of scores) {
  input.addEventListener('input', updateTotals);
  input.addEventListener('change', () => {
    if (!input.validity.valid) {
      input.reportValidity();
      return;
    }
    saveState(state => {
      state.scores = { ...state.scores, [input.dataset.module]: input.value === '' ? null : input.valueAsNumber };
    });
  });
}

goal.addEventListener('change', () => saveState(state => { state.goal = goal.value; }));
window.addEventListener('storage', event => {
  if (event.key === stateKey || event.key === null) restoreState();
});
window.addEventListener('pageshow', event => {
  if (event.persisted) restoreState();
});
restoreState();
