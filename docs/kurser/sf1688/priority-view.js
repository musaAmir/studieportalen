'use strict';

const GOALS = [['E', 'E · Godkänt'], ['C', 'C · P2-poäng'], ['B', 'B · Bredd'], ['A', 'A · Fördjupning']];
const GRADE_REQUIREMENTS = {
  E: 'T minst 9/12 och P1 minst 9/12.',
  D: 'E-gränserna och minst 22/44 totalt.',
  C: 'E-gränserna och minst 7/20 på P2.',
  B: 'E-gränserna, minst 10/20 på P2 och minst 31/44 totalt.',
  A: 'E-gränserna och minst 36/44 totalt.'
};
const STAGES = {
  E: {
    title: 'Säkra 9 poäng i båda delarna',
    text: 'Börja med uppgift 5–7. Tre fulla P1-lösningar ger 9 poäng men ingen marginal. Träna därför också både koder och RSA för uppgift 8. Utan bonus kan du tappa högst tre av tolv poäng på T. Repetera definitioner och satser i alla sju ämnen.',
    routine: ['15 min · Skriv 4 T-svar ur minnet med alla villkor.', '30 min · Lös ett P1-tal från kärnan och rätta mot originalet.', '10 min · Gör om steget som kostade poäng.'],
    set: [['Graf · valenser och regioner','okt24','5'],['Grupp · vänstersidoklasser','dec24','6'],['Polynom · gcd och faktorer','dec25','7'],['Koder · syndrom','okt24','8'],['RSA · välj e och räkna d','dec24','8']]
  },
  C: {
    title: 'Gå från P1-metoden till P2',
    text: 'Behåll T- och P1-rutinen. Lägg mest ny tid på sidoklasser eller Burnside, modulära argument, kvotringar och grafbevis. Två fulla P2-lösningar ger 8 poäng. Delpoäng från flera uppgifter kan också nå gränsen 7.',
    routine: ['10 min · Repetera en P1-metod som behövs i dagens problem.', '35 min · Försök på en P2-uppgift. Skriv även delresultat.', '15 min · Rätta och skriv lösningen igen utan facit.'],
    set: [['Sidoklasser · från P1 till P2','okt24','9'],['CRT · räkna i två moduler','okt24','10'],['Kvotring · produkt och nolldelare','dec24','11'],['Fermat · dela upp i primtalsfall','dec25','10']]
  },
  B: {
    title: 'Få poäng i fler P2-familjer',
    text: 'Med 10 på T och 10 på P1 behöver du 11 på P2. Träna på tre olika P2-familjer under tid. Lägg till uppgifter där du måste kombinera två metoder, till exempel gruppverkan och grafer eller CRT och enhetsordning.',
    routine: ['10 min · Välj tre P2-tal och motivera ordningen.', '60 min · Skriv hela lösningar eller användbara delresultat.', '20 min · Rätta och ringa in det antagande du missade.'],
    set: [['Burnside och fixpunkter','okt23','11'],['Enhetsordning via CRT','dec23','13'],['Hall och grafkonstruktion','okt24','11'],['Faktorisering i utvidgningskropp','dec23','10']]
  },
  A: {
    title: 'Skriv kompletta bevis under tid',
    text: 'Vid 12 på T och 12 på P1 krävs 12 på P2 för 36 totalt. Vid 9 och 9 krävs 18 på P2. Öva över flera kursområden och på problem där kombinationen av metoder är själva utmaningen.',
    routine: ['10 min · Skriv antaganden och ett bevisupplägg.', '70 min · Lös blandade P2-uppgifter i ett sammanhängande pass.', '20 min · Granska hypoteser, existens och alla fall.'],
    set: [['Bevis från ensidiga gruppaxiom','dec25','12'],['Planär dualitet','dec24','10'],['Möbius och delarsummor','dec23','12'],['Alla lösningar till ett φ-villkor','dec25','13']]
  }
};

function priorityLevel(area, goal = data.goal) {
  return area.levels[goal === 'E' ? 0 : goal === 'C' ? 1 : 2];
}

function levelBadge(level) {
  const [label, , style] = LEVELS[level];
  return badge(label, style);
}

function examTopicCounts(id) {
  const totals = {T: 0, P1: 0, P2: 0};
  for (const paper of EXAM_EVIDENCE) {
    for (const item of paper.items) {
      if (item.topics[0] === id) totals[item.part]++;
    }
  }
  return totals;
}

function drillHref(paper, question) {
  if (paper === 'egen' || Number(question) >= 9) return '#p2/' + paper + '/' + question;
  return 'verkstad/index.html?view=exams&paper=' + paper + '#case-' + paper + '-' + question;
}

function drillLinks(drills) {
  return drills.map(([name, paper, question]) => {
    const ref = paper === 'egen' ? 'Egen uppgift' : getPaper(paper)[1] + ' · uppg. ' + question;
    return `<li>${a(drillHref(paper, question), esc(name), '')}<small>${esc(ref)}</small></li>`;
  }).join('');
}

function priorityCard(area, selected) {
  const level = priorityLevel(area);
  const module = getModule(area.id);
  const counts = examTopicCounts(area.id);
  const quantitative = module && area.id !== 'sprak';
  return `<article class="card priority-card" id="priority-${area.id}">
    <div class="row"><span class="label">${LEVELS[level][1]}</span>${levelBadge(level)}</div>
    <h3>${module?.title || area.title}</h3>
    <p>${area.skill}</p>
    ${quantitative ? `<p class="priority-counts"><span>T <strong>${counts.T}</strong></span><span>P1 <strong>${counts.P1}</strong></span><span>P2 <strong>${counts.P2}</strong></span><small>Huvudämne 2023–2025</small></p>` : ''}
    ${data.goal !== 'E' ? `<p class="priority-extension"><strong>Fördjupning.</strong> ${area.p2}</p>` : ''}
    ${area.details.length ? `<details ${selected ? 'open' : ''}><summary>Metoder och prioritet för E</summary>
      <ul class="priority-methods">${area.details.map(([rank, name, description]) => `<li>${levelBadge(rank)} <strong>${name}</strong><p>${description}</p></li>`).join('')}</ul>
    </details>` : ''}
    ${area.drills.length ? `<details><summary>Utvalda uppgifter</summary><ol class="priority-drills">${drillLinks(area.drills)}</ol></details>` : ''}
    <div class="buttons priority-actions">
    ${module ? a('#kurs/' + module.id, 'Kursöversikt') : external('https://canvas.kth.se/courses/65008/pages/seminarier', 'Avgränsning i Canvas ↗', 'btn')}
    ${module && quantitative ? a('#prioritering/underlag-' + area.id, 'Se tentabelägg','btn secondary') : ''}
    </div>
  </article>`;
}

function priorities(sub) {
  const stage = STAGES[data.goal] || STAGES.C;
  const byLevel = Object.keys(LEVELS).flatMap(level => PRIORITIES.filter(area => priorityLevel(area) === level));
  return `${title('SF1688 · Tentaanalys','Tentaprioritering','Välj ditt mål och börja med de metoder som ger mest träning för det. Varje område har konkreta uppgifter och belägg från originaltentor.')}
  <div class="tabs priority-goals" aria-label="Välj betygsmål">${GOALS.map(([grade,label]) => `<button type="button" class="chip ${data.goal===grade?'active':''}" aria-pressed="${data.goal===grade}" data-priority-goal="${grade}">${label}</button>`).join('')}</div>
  <div class="two priority-feature">
    <article class="card"><span class="label">Mål ${data.goal}</span><h2>${stage.title}</h2>
      <p>${stage.text}</p><p class="priority-rule">${GRADE_REQUIREMENTS[data.goal]}</p>
      <h3>Så lägger du upp ett pass</h3><ol class="priority-routine">${stage.routine.map(item=>`<li>${item}</li>`).join('')}</ol>
    </article>
    <article class="card"><span class="label">Ditt första uppgiftsurval</span><h2>Räkna de här först</h2>
      <ol class="priority-drills featured">${drillLinks(stage.set)}</ol>
      <div class="buttons">${a('#plan','Öppna studieplanen','btn primary')}${a(workshop('cards'),'Öva T med teorikort')}</div>
    </article>
  </div>
  <section class="sect">
    <div class="sect-head"><h2>Prioritet per område</h2>${a('#prioritering/underlag','Se underlaget','btn')}</div>
    <p class="muted small">Prioriteten väger ihop återkommande frågor, delgränser och vilka metoder som bygger vidare på varandra. Även områden med lägre prioritet kan ge poäng. Börja med en kort T-runda över alla ämnen.</p>
    <div class="course-grid">${byLevel.map(area => priorityCard(area, area.id === sub)).join('')}</div>
  </section>
  ${priorityEvidence(sub)}`;
}

function priorityEvidence(sub) {
  const topic = sub.startsWith('underlag-') ? sub.slice('underlag-'.length) : 'all';
  return `<section id="priority-evidence" class="card sect priority-evidence">
    <span class="label">Källor · fråga för fråga</span><h2>Underlaget bakom prioriteringen</h2>
    <p>Sex prov med dagens delindelning, oktober och december 2023–2025. Varje av de 72 T-delfrågorna, 24 P1-uppgifterna och 30 P2-uppgifterna har ett huvudämne. Övriga ämneskopplingar visas i frågekartan. Frekvenserna gäller det här urvalet.</p>
    <div class="table-wrap"><table class="table priority-slot"><thead><tr><th>P1-plats</th><th>Huvudämnen i sex prov</th></tr></thead><tbody>
      <tr><td>5</td><td>Grafer 6/6. Valenser i 5/6, Eulers formel i 3/6.</td></tr>
      <tr><td>6</td><td>Grupper 3/6 och permutationer 3/6.</td></tr>
      <tr><td>7</td><td>Polynom och kroppar 5/6, CRT 1/6.</td></tr>
      <tr><td>8</td><td>Binära koder 4/6, RSA 2/6.</td></tr>
    </tbody></table></div>
    <p class="notice info"><strong>Äldre prov 2020–2022.</strong> Samma grundmönster i uppgift 5–7 på sex prov. Uppgift 8 var RSA eller modulär exponenträkning på fyra och koder på två. De äldre proven har P3 och andra gränser. Använd dem som ämnesträning. <a href="aldre-tentor.md" download>Ladda ner den äldre frågekartan</a></p>
    <details ${sub.startsWith('underlag')?'open':''}><summary>Filtrera alla uppgifter i frågekartan</summary>
      <div class="filters priority-filters">
        <label class="field">Del<select id="evidence-part">${opts([['all','Alla delar'],['T','T'],['P1','P1'],['P2','P2']], 'all')}</select></label>
        <label class="field">Huvudämne<select id="evidence-topic">${opts([['all','Alla ämnen'],...MODULES.slice(1).map(m=>[m.id,m.title])], topic)}</select></label>
        <label class="field">Tenta<select id="evidence-paper">${opts([['all','Alla sex prov'],...PAPERS.slice(0,6).map(p=>[p[0],p[1]])], 'all')}</select></label>
        <label class="check"><input id="evidence-reveal" type="checkbox"> Visa uppgifterna från oktober 2025</label>
      </div>
      <p id="evidence-count" class="small muted" aria-live="polite"></p><div id="evidence-rows"></div>
    </details>
    <p class="small priority-sources">${external(SRC.criteria, 'KTH:s betygskriterier ↗')} · ${external(SRC.old, 'KTH:s tentamensarkiv ↗')}</p>
  </section>`;
}

function renderEvidence() {
  const target = document.getElementById('evidence-rows');
  if (!target) return;
  const part = document.getElementById('evidence-part').value;
  const topic = document.getElementById('evidence-topic').value;
  const paperId = document.getElementById('evidence-paper').value;
  const reveal = document.getElementById('evidence-reveal').checked;
  const rows = [];
  for (const paper of EXAM_EVIDENCE) {
    if (paperId !== 'all' && paper.id !== paperId) continue;
    if (!reveal && paper.id === 'okt25') continue;
    for (const item of paper.items) {
      if (part !== 'all' && item.part !== part) continue;
      if (topic !== 'all' && item.topics[0] !== topic) continue;
      const reference = item.part === 'T' ? paperLink(getPaper(paper.id)) : drillHref(paper.id, item.q);
      const link = item.part === 'T' ? external(reference, 'Original ↗') : a(reference, 'Öva →', '');
      const linked = item.topics.slice(1).map(id => getModule(id)?.title).filter(Boolean);
      rows.push(`<tr><td>${esc(getPaper(paper.id)[1])}</td><td>${esc(item.part)} · ${esc(item.q)}</td><td><strong>${esc(getModule(item.topics[0])?.title)}</strong>${linked.length ? `<br><small>Även ${esc(linked.join(', '))}</small>` : ''}</td><td>${esc(item.summary)}</td><td>${link}</td></tr>`);
    }
  }
  const count = rows.length === 1 ? '1 uppgift' : rows.length + ' uppgifter';
  document.getElementById('evidence-count').textContent = count + (reveal ? '' : ' · oktober 2025 är dolt för genrep');
  target.innerHTML = rows.length
    ? `<div class="table-wrap"><table class="table"><thead><tr><th>Tenta</th><th>Del</th><th>Huvudämne</th><th>Metod eller begrepp</th><th>Uppgift</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`
    : '<p class="empty">Inga uppgifter matchar filtret. Byt urval eller visa oktober 2025.</p>';
}
