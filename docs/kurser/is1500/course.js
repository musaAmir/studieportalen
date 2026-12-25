'use strict';

const stateKey = 'is1500-study-v1';
const passes = [...document.querySelectorAll('[name="studiepass"]')];
const scores = [...document.querySelectorAll('[name="poang"]')];
const goal = document.querySelector('#course-goal');
const saveStatus = document.querySelector('#save-status');

function readState() {
  try {
    const state = JSON.parse(localStorage.getItem(stateKey));
    return state !== null && typeof state === 'object' ? state : {};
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
  if (event.key === stateKey || event.key === null) {
    restoreState();
    showDrillStats();
  }
});
window.addEventListener('pageshow', event => {
  if (event.persisted) restoreState();
});
restoreState();

/* ---------- Övningsgeneratorn: logiken finns i drills.js ---------- */
const drills = window.IS1500Drills;
const drillForm = document.querySelector('#drill');
const drillType = document.querySelector('#drill-type');
const drillResult = document.querySelector('#drill-result');
const drillSolution = document.querySelector('#drill-solution');
const moduleNames = {
  'c-asm': 'C och assembler', io: 'I/O', logik: 'Digital design',
  processor: 'Processorn', minne: 'Minne', parallell: 'Parallellism',
};
let exercise;
let counted = false;

function drillStats() {
  return drills.results(readState().drills);
}

function showDrillStats() {
  const stats = drillStats();
  const total = Object.values(stats).reduce((sum, item) => sum + item.forsok, 0);
  const right = Object.values(stats).reduce((sum, item) => sum + item.ratt, 0);
  document.querySelector('#drill-total').textContent = `Mina resultat: ${right} av ${total} rätt på första försöket`;
  document.querySelector('#drill-list').replaceChildren(...drills.types.map(({ id, title }) => {
    const item = document.createElement('li');
    item.textContent = `${title}: ${stats[id].ratt} av ${stats[id].forsok}`;
    return item;
  }));
}

/* Räkna bara första försöket på varje uppgift. */
function countAttempt(right) {
  if (counted) return;
  counted = true;
  const { forsok, ratt } = drillStats()[exercise.type];
  saveState(state => {
    const saved = state.drills !== null && typeof state.drills === 'object' ? state.drills : {};
    state.drills = { ...saved, [exercise.type]: { forsok: forsok + 1, ratt: ratt + (right ? 1 : 0) } };
  });
  showDrillStats();
}

function fieldMarkup(field) {
  const id = 'drill-' + field.id;
  const control = field.kind === 'choice'
    ? `<select id="${id}" name="${field.id}"><option value="">Välj</option>${field.options.map(option => `<option value="${option.value}">${option.label}</option>`).join('')}</select>`
    : `<input id="${id}" name="${field.id}" autocomplete="off" autocapitalize="off" spellcheck="false"${field.kind === 'dec' ? ' inputmode="decimal"' : field.kind === 'bin' ? ' inputmode="numeric"' : ''}>`;
  return `<div class="drill-field"><label for="${id}">${field.label}</label>${control}<span class="drill-mark" id="${id}-mark"></span><p class="drill-why" id="${id}-why" hidden></p></div>`;
}

function newExercise(focus = true) {
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  const type = drillType.value === 'blandat' ? drills.pickMixed(drillStats(), seed, exercise?.type) : drillType.value;
  exercise = drills.create(type, seed);
  counted = false;
  drillForm.dataset.type = type;
  drillForm.dataset.seed = seed;
  document.querySelector('#drill-title').textContent = exercise.title;
  document.querySelector('#drill-idea').textContent = exercise.idea;
  document.querySelector('#drill-trap').textContent = exercise.trap;
  document.querySelector('#drill-prompt').innerHTML = exercise.prompt;
  document.querySelector('#drill-fields').innerHTML = exercise.fields.map(fieldMarkup).join('');
  document.querySelector('#drill-steps').innerHTML = exercise.steps.map(step => `<li>${step}</li>`).join('');
  drillResult.textContent = '';
  drillSolution.open = false;
  if (focus) document.querySelector('#drill-title').focus();
}

function gradeExercise() {
  const inputs = exercise.fields.map(field => drillForm.elements[field.id]);
  const empty = inputs.find(input => input.value.trim() === '');
  if (empty) {
    drillResult.textContent = 'Fyll i alla rutor först. Kör du fast finns lösningen här nedanför.';
    empty.focus();
    return;
  }
  const marks = exercise.fields.map((field, i) => drills.check(field, inputs[i].value));
  marks.forEach((right, i) => {
    inputs[i].setAttribute('aria-invalid', String(!right));
    const mark = document.querySelector(`#${inputs[i].id}-mark`);
    mark.textContent = right ? 'Rätt' : 'Inte rätt än';
    mark.classList.toggle('right', right);
    const why = document.querySelector(`#${inputs[i].id}-why`);
    const reason = drills.diagnose(exercise.fields[i], inputs[i].value);
    why.innerHTML = reason ?? '';
    why.hidden = !reason;
    inputs[i].setAttribute('aria-describedby', reason ? `${mark.id} ${why.id}` : mark.id);
  });
  const right = marks.filter(Boolean).length;
  const all = right === marks.length;
  drillResult.textContent = all
    ? 'Allt rätt. Ta en ny uppgift medan metoden sitter.'
    : `${right} av ${marks.length} rätt. Ändra de markerade svaren och rätta igen, eller öppna lösningen.`;
  countAttempt(all);
}

for (const [module, name] of Object.entries(moduleNames)) {
  const group = document.createElement('optgroup');
  group.label = name;
  for (const type of drills.types.filter(item => item.module === module)) group.append(new Option(type.title, type.id));
  drillType.append(group);
}
/* Fällorna står en gång i drills.js och visas både i uppgiften och i listan. */
document.querySelector('#trap-list').replaceChildren(...Object.entries(moduleNames).map(([module, name]) => {
  const group = document.createElement('details');
  group.className = 'trap-group';
  group.innerHTML = `<summary>${name}</summary><ul>${drills.types.filter(type => type.module === module).map(type =>
    `<li><strong>${type.title}</strong><p>${type.trap}</p><a href="#ova" data-drill-type="${type.id}">Öva på det här</a></li>`).join('')}</ul>`;
  return group;
}));
for (const link of document.querySelectorAll('[data-drill-type]')) {
  link.addEventListener('click', () => {
    drillType.value = link.dataset.drillType;
    newExercise(false);
  });
}
drillForm.addEventListener('submit', event => {
  event.preventDefault();
  gradeExercise();
});
drillSolution.addEventListener('toggle', () => {
  if (drillSolution.open) countAttempt(false);
});
document.querySelector('#drill-new').addEventListener('click', () => newExercise());
drillType.addEventListener('change', () => newExercise(false));
for (const link of document.querySelectorAll('[data-drill-module]')) {
  link.addEventListener('click', () => {
    const choices = drills.types.filter(type => type.module === link.dataset.drillModule);
    drillType.value = choices[Math.floor(Math.random() * choices.length)].id;
    newExercise(false);
  });
}
showDrillStats();
newExercise(false);
