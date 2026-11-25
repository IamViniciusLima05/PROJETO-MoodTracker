/* MoodTracker — humor diário, gráfico da semana, calendário do mês e influências */

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const escapar = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const banco = {
  ler(k, padrao) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? padrao; } catch { return padrao; } },
  salvar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem storage */ } }
};
const iso = (d) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };
const deISO = (s) => new Date(s + 'T12:00');
const somar = (s, n) => { const d = deISO(s); d.setDate(d.getDate() + n); return iso(d); };
const HOJE = iso(new Date());
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

const HUMORES = {
  5: { nome: 'Ótimo', cor: '#34c38f', boca: 'M20 38 Q32 50 44 38' },
  4: { nome: 'Bem', cor: '#8fd15a', boca: 'M21 39 Q32 46 43 39' },
  3: { nome: 'Ok', cor: '#ffc94a', boca: 'M22 41 L42 41' },
  2: { nome: 'Mal', cor: '#ff9a52', boca: 'M21 44 Q32 37 43 44' },
  1: { nome: 'Péssimo', cor: '#ef5d75', boca: 'M20 46 Q32 34 44 46' }
};
const TAGS = ['😴 Sono', '💼 Trabalho', '🏃 Exercício', '👨‍👩‍👧 Família', '🫶 Amigos', '📚 Estudos', '🍽️ Alimentação', '🌧️ Clima', '💰 Dinheiro', '🎮 Lazer', '🤒 Saúde', '❤️ Relacionamento'];

function rosto(m, tam = 64) {
  const h = HUMORES[m];
  const olhos = m === 5 ? '<path d="M20 26 Q23 22 26 26M38 26 Q41 22 44 26" stroke="#2e2440" stroke-width="3" fill="none" stroke-linecap="round"/>'
    : m === 1 ? '<path d="M19 24 L26 27M45 24 L38 27" stroke="#2e2440" stroke-width="3" stroke-linecap="round"/><circle cx="23" cy="29" r="2.6" fill="#2e2440"/><circle cx="41" cy="29" r="2.6" fill="#2e2440"/>'
    : '<circle cx="23" cy="27" r="3.2" fill="#2e2440"/><circle cx="41" cy="27" r="3.2" fill="#2e2440"/>';
  return `<svg viewBox="0 0 64 64" width="${tam}" height="${tam}" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="${h.cor}"/>${olhos}<path d="${h.boca}" stroke="#2e2440" stroke-width="3.2" fill="none" stroke-linecap="round"/></svg>`;
}

/* Primeira visita: algumas semanas de exemplo (geradas de forma determinística) */
function exemplos() {
  const r = {};
  let s = 7;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 1; i <= 45; i++) {
    if (rnd() < 0.15) continue;
    const d = somar(HOJE, -i), dia = deISO(d).getDay();
    let m = Math.round(3.4 + (dia === 0 || dia === 6 ? 0.8 : 0) + (rnd() - 0.5) * 2.6);
    m = Math.min(5, Math.max(1, m));
    const tags = TAGS.filter(() => rnd() < 0.18);
    if (m >= 4 && rnd() < 0.6) tags.push('🏃 Exercício');
    if (m <= 2 && rnd() < 0.7) tags.push('😴 Sono');
    if (dia >= 1 && dia <= 5 && rnd() < 0.6) tags.push('💼 Trabalho');
    r[d] = { m, tags: [...new Set(tags)], nota: '' };
  }
  r[somar(HOJE, -1)] = { m: 4, tags: ['🏃 Exercício', '🫶 Amigos'], nota: 'Corrida de manhã e jantar com a galera.' };
  return r;
}
let registros = banco.ler('mt_registros', null) ?? exemplos();
const salvar = () => banco.salvar('mt_registros', registros);

const estado = { dia: HOJE, semana: inicioSemana(HOJE), mes: HOJE.slice(0, 7) };
function inicioSemana(s) { const d = deISO(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); }

/* ---------- Registro do dia ---------- */
$('#humores').innerHTML = [5, 4, 3, 2, 1].map((m) => `<button class="humor" role="radio" aria-checked="false" data-m="${m}" style="--c:${HUMORES[m].cor}">${rosto(m)}<span>${HUMORES[m].nome}</span></button>`).join('');
$('#tags').innerHTML = TAGS.map((t) => `<button class="tag" data-tag="${t}" aria-pressed="false">${t}</button>`).join('');

function desenharRegistro() {
  const r = registros[estado.dia];
  const d = deISO(estado.dia);
  const ontem = somar(HOJE, -1);
  $('#reg-data').textContent = estado.dia === HOJE ? cap(d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }))
    : estado.dia === ontem ? 'Ontem' : cap(d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }));
  $('#reg-titulo').textContent = estado.dia === HOJE ? 'Como você está hoje?' : 'Como foi esse dia?';
  $$('.humor').forEach((b) => b.setAttribute('aria-checked', String(r?.m === +b.dataset.m)));
  $$('.tag').forEach((b) => b.setAttribute('aria-pressed', String(!!r?.tags.includes(b.dataset.tag))));
  $('#nota').value = r?.nota || '';
  $('#extras').classList.toggle('inativo', !r);
  $('#apagar').hidden = !r;
  $('#dia-prox').disabled = estado.dia >= HOJE;
}
let timerSalvo;
function marcarSalvo() {
  $('#salvo').textContent = '✓ Salvo';
  clearTimeout(timerSalvo); timerSalvo = setTimeout(() => { $('#salvo').textContent = ''; }, 1500);
}
$('#humores').addEventListener('click', (e) => {
  const b = e.target.closest('[data-m]');
  if (!b) return;
  const r = registros[estado.dia] ||= { m: 3, tags: [], nota: '' };
  r.m = +b.dataset.m;
  salvar(); desenharTudo(); marcarSalvo();
});
$('#humores').addEventListener('keydown', (e) => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  const atual = registros[estado.dia]?.m || 3;
  const novo = Math.min(5, Math.max(1, atual + (e.key === 'ArrowLeft' ? 1 : -1)));
  $(`.humor[data-m="${novo}"]`).click(); $(`.humor[data-m="${novo}"]`).focus();
});
$('#tags').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tag]');
  const r = registros[estado.dia];
  if (!b || !r) return;
  r.tags = r.tags.includes(b.dataset.tag) ? r.tags.filter((t) => t !== b.dataset.tag) : [...r.tags, b.dataset.tag];
  salvar(); b.setAttribute('aria-pressed', String(r.tags.includes(b.dataset.tag))); desenharInsights(); marcarSalvo();
});
let timerNota;
$('#nota').addEventListener('input', (e) => {
  const r = registros[estado.dia];
  if (!r) return;
  r.nota = e.target.value;
  clearTimeout(timerNota); timerNota = setTimeout(() => { salvar(); desenharMes(); marcarSalvo(); }, 400);
});
let confirmaApagar = false;
$('#apagar').addEventListener('click', (e) => {
  if (!confirmaApagar) { confirmaApagar = true; e.target.textContent = 'Clique de novo para apagar'; setTimeout(() => { confirmaApagar = false; e.target.textContent = 'Apagar registro do dia'; }, 3000); return; }
  confirmaApagar = false; e.target.textContent = 'Apagar registro do dia';
  delete registros[estado.dia]; salvar(); desenharTudo();
});
function irPara(dia) {
  estado.dia = dia > HOJE ? HOJE : dia;
  estado.semana = inicioSemana(estado.dia);
  estado.mes = estado.dia.slice(0, 7);
  desenharTudo();
}
$('#dia-ant').addEventListener('click', () => irPara(somar(estado.dia, -1)));
$('#dia-prox').addEventListener('click', () => irPara(somar(estado.dia, 1)));

/* ---------- Gráfico da semana (SVG) ---------- */
function desenharSemana() {
  const dias = Array.from({ length: 7 }, (_, i) => somar(estado.semana, i));
  const fmt = (s) => deISO(s).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');
  $('#sem-txt').textContent = estado.semana === inicioSemana(HOJE) ? 'Esta semana' : `${fmt(dias[0])} – ${fmt(dias[6])}`;
  $('#sem-prox').disabled = somar(estado.semana, 7) > HOJE;

  const W = Math.max(380, Math.min(700, $('#grafico').clientWidth || 700)), H = W < 500 ? 230 : 260, esq = 56, dir = 16, topo = 20, base = 50;
  $('#grafico').setAttribute('viewBox', `0 0 ${W} ${H}`);
  const x = (i) => esq + (i * (W - esq - dir)) / 6, y = (m) => topo + ((5 - m) * (H - topo - base)) / 4;
  const NOMES = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  let svg = '';
  // faixas de fundo e rostinhos no eixo
  [5, 4, 3, 2, 1].forEach((m) => {
    svg += `<line x1="${esq}" x2="${W - dir}" y1="${y(m)}" y2="${y(m)}" stroke="#ece6f4" stroke-dasharray="4 6"/>`;
    svg += `<g transform="translate(${esq - 46} ${y(m) - 15})"><svg viewBox="0 0 64 64" width="30" height="30">${rosto(m).replace(/<svg[^>]*>|<\/svg>/g, '')}</svg></g>`;
  });
  // linha em segmentos (pula dias sem registro)
  const pts = dias.map((d, i) => (registros[d] ? { x: x(i), y: y(registros[d].m), m: registros[d].m, d } : null));
  let caminho = '';
  pts.forEach((p, i) => { if (!p) return; caminho += `${i && pts[i - 1] ? 'L' : 'M'}${p.x},${p.y} `; });
  const grad = `<defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="${y(5)}" x2="0" y2="${y(1)}"><stop offset="0" stop-color="#34c38f"/><stop offset=".5" stop-color="#ffc94a"/><stop offset="1" stop-color="#ef5d75"/></linearGradient></defs>`;
  svg = grad + svg + `<path d="${caminho}" fill="none" stroke="url(#g)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  pts.forEach((p, i) => {
    const d = dias[i], futuro = d > HOJE;
    svg += `<text x="${x(i)}" y="${H - 18}" text-anchor="middle" font-size="15" font-weight="800" fill="${d === HOJE ? '#2e2440' : '#8a809b'}">${NOMES[i]}</text>`;
    if (p) svg += `<circle cx="${p.x}" cy="${p.y}" r="11" fill="#fff" stroke="${HUMORES[p.m].cor}" stroke-width="5"><title>${NOMES[i]}: ${HUMORES[p.m].nome}</title></circle>`;
    else if (!futuro) svg += `<circle cx="${x(i)}" cy="${H - base + 8}" r="4" fill="#d9d1e6"><title>${NOMES[i]}: sem registro</title></circle>`;
  });
  $('#grafico').innerHTML = svg;

  const reg = dias.filter((d) => registros[d]);
  const media = reg.length ? reg.reduce((s, d) => s + registros[d].m, 0) / reg.length : 0;
  const melhor = reg.sort((a, b) => registros[b].m - registros[a].m)[0];
  const nomeMedia = media ? HUMORES[Math.round(media)].nome : '—';
  $('#grafico').setAttribute('aria-label', `Humor da semana. Média: ${nomeMedia}.`);
  $('#resumo-sem').innerHTML = `<div><strong>${media ? `${nomeMedia} · ${media.toFixed(1).replace('.', ',')}` : '—'}</strong><span>humor médio</span></div>
    <div><strong>${reg.length}/7</strong><span>dias registrados</span></div>
    <div><strong>${melhor ? cap(deISO(melhor).toLocaleDateString('pt-BR', { weekday: 'long' })) : '—'}</strong><span>melhor dia</span></div>`;
}
$('#sem-ant').addEventListener('click', () => { estado.semana = somar(estado.semana, -7); desenharSemana(); });
$('#sem-prox').addEventListener('click', () => { estado.semana = somar(estado.semana, 7); desenharSemana(); });

/* ---------- Calendário do mês ---------- */
function desenharMes() {
  const [a, m] = estado.mes.split('-').map(Number);
  const primeiro = new Date(a, m - 1, 1, 12), dias = new Date(a, m, 0).getDate();
  $('#mes-titulo').textContent = cap(primeiro.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }));
  $('#mes-prox').disabled = estado.mes >= HOJE.slice(0, 7);
  const vazios = (primeiro.getDay() + 6) % 7;
  let html = '<span class="dia fora"></span>'.repeat(vazios);
  for (let d = 1; d <= dias; d++) {
    const k = `${estado.mes}-${String(d).padStart(2, '0')}`, r = registros[k];
    html += `<button class="dia ${r ? 'tem' : ''} ${k === HOJE ? 'hoje' : ''} ${k === estado.dia ? 'sel' : ''} ${r?.nota ? 'nota' : ''}" data-dia="${k}" ${r ? `style="--c:${HUMORES[r.m].cor}"` : ''} ${k > HOJE ? 'disabled' : ''} aria-label="${d}${r ? `: ${HUMORES[r.m].nome}` : ''}">${d}</button>`;
  }
  $('#cal').innerHTML = html;
  const cont = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  Object.entries(registros).forEach(([k, r]) => { if (k.startsWith(estado.mes)) cont[r.m]++; });
  $('#legenda').innerHTML = [5, 4, 3, 2, 1].map((n) => `<span><i style="--c:${HUMORES[n].cor}"></i>${HUMORES[n].nome} ${cont[n]}</span>`).join('');
}
$('#cal').addEventListener('click', (e) => { const b = e.target.closest('[data-dia]'); if (b) { irPara(b.dataset.dia); scrollTo({ top: 0, behavior: 'smooth' }); } });
$('#mes-ant').addEventListener('click', () => { const [a, m] = estado.mes.split('-').map(Number); const d = new Date(a, m - 2, 1); estado.mes = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; desenharMes(); });
$('#mes-prox').addEventListener('click', () => { const [a, m] = estado.mes.split('-').map(Number); const d = new Date(a, m, 1); estado.mes = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; desenharMes(); });

/* ---------- Influências: humor médio nos dias com cada marcador ---------- */
function desenharInsights() {
  const lista = Object.values(registros);
  const dados = TAGS.map((t) => {
    const ds = lista.filter((r) => r.tags.includes(t));
    return { t, n: ds.length, media: ds.length ? ds.reduce((s, r) => s + r.m, 0) / ds.length : 0, dist: [5, 4, 3, 2, 1].map((m) => ds.filter((r) => r.m === m).length) };
  }).filter((x) => x.n >= 2).sort((a, b) => b.media - a.media);
  $('#insights').innerHTML = dados.length ? dados.map((x) => `<div class="ins"><span>${escapar(x.t)}</span>
      <span class="barra" title="Distribuição do humor">${x.dist.map((c, i) => (c ? `<i style="width:${(c / x.n) * 100}%;background:${HUMORES[5 - i].cor}"></i>` : '')).join('')}</span>
      <small>${HUMORES[Math.round(x.media)].nome} em média · ${x.n} dias</small></div>`).join('')
    : '<p class="vazio">Marque o que influenciou seus dias para ver padrões aqui.</p>';
}

function sequencia() {
  let n = 0, d = registros[HOJE] ? HOJE : somar(HOJE, -1);
  while (registros[d]) { n++; d = somar(d, -1); }
  return n;
}
function desenharTudo() {
  desenharRegistro(); desenharSemana(); desenharMes(); desenharInsights();
  const s = sequencia();
  $('#seq').textContent = s ? `🔥 ${s} ${s === 1 ? 'dia' : 'dias'} seguidos` : 'Comece hoje ✨';
}
desenharTudo();
let timerResize;
addEventListener('resize', () => { clearTimeout(timerResize); timerResize = setTimeout(desenharSemana, 150); });
