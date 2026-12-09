// Área do membro: entrar (Google ou código), início com versículo e próximo encontro, mural, devocionais e informações da célula.
import { quandoLogar, entrarAnonimo, entrarGoogle, vincularGoogle, sair, auth, db, doc, getDoc, getDocs, setDoc, collection,
  serverTimestamp, deleteField, diaLiberado, diaDeHoje } from './fb.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const hoje = () => iso(new Date());
const fmt = s => { if (!s) return ''; const [y, m, d] = s.split('-'); return `${d}/${m}`; };
const first = n => (n || '').trim().split(/\s+/)[0];
const link = t => esc(t).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener" style="color:var(--amber);word-break:break-all">$1</a>');
const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2200); }
const view = h => { $('#view').innerHTML = h; window.scrollTo(0, 0); };
const G_ICON = `<svg viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>`;

const S = { user: null, membro: null, devs: [], prog: {}, avisos: [], info: {} };

/* ---------- login ---------- */
quandoLogar(async u => {
  S.user = u;
  if (S.entrando) return;            // o formulário de entrada já está cuidando disso
  if (!u) return telaEntrar();
  try {
    const m = await getDoc(doc(db, 'membros_app', u.uid));
    if (!m.exists()) return u.isAnonymous ? telaEntrar() : telaCompletar();
    S.membro = m.data();
    await carregar();
    rota();
  } catch (e) { console.warn(e); telaEntrar(e.code === 'permission-denied' ? '' : 'Sem conexão com a internet. Tente de novo.'); }
});

async function carregar() {
  const [ds, av, inf] = await Promise.all([getDocs(collection(db, 'devocionais')), getDocs(collection(db, 'avisos')),
    getDoc(doc(db, 'publico', 'celula'))]);
  S.devs = ds.docs.map(d => ({ id: d.id, ...d.data() })).filter(d => d.ativo !== false)
    .sort((a, b) => (b.inicio || '').localeCompare(a.inicio || ''));
  S.avisos = av.docs.map(d => ({ id: d.id, ...d.data() }));
  S.info = inf.exists() ? inf.data() : {};
  await Promise.all(S.devs.map(async d => {
    const p = await getDoc(doc(db, 'progresso', `${d.id}_${S.user.uid}`));
    S.prog[d.id] = p.exists() ? (p.data().dias || {}) : {};
  }));
}

const nav = on => { $('#tabs').classList.toggle('hidden', !on); };
const formCodigo = (nome, bt) => `
  <label class="f"><span>Código da célula</span><input name="codigo" required autocomplete="off" autocapitalize="characters" placeholder="o líder passa no grupo" style="text-transform:uppercase"></label>
  <label class="f"><span>Seu nome</span><input name="nome" required autocomplete="name" placeholder="ex.: João Silva" value="${esc(nome || '')}"></label>
  <div id="err" class="tiny" style="color:var(--bad);min-height:18px"></div>
  <button class="btn block" id="bt">${bt}</button>`;

function telaEntrar(erro) {
  nav(false);
  view(`<div class="welcome"><img src="icons/icon-256.png" alt=""><h1>BEM-VINDO, IRMÃO</h1>
    <div class="muted">Área do membro da Célula Recomeço: avisos, encontros, versículo do dia e devocionais.</div></div>
    <div class="card">
      <button class="btn block gbtn" onclick="window.M.google()">${G_ICON} Entrar com Google</button>
      <div class="tiny" style="text-align:center;margin-top:6px">Recomendado: você entra em qualquer celular sem perder seu progresso.</div>
      <div class="or">ou entre só com o código</div>
      <form id="fe" onsubmit="event.preventDefault();window.M.entrar()">${formCodigo('', 'Entrar')}</form>
      ${erro ? `<div class="tiny" style="color:var(--bad)">${esc(erro)}</div>` : ''}
    </div>`);
}
function telaCompletar() {
  nav(false);
  view(`<div class="welcome"><img src="icons/icon-256.png" alt=""><h1>QUASE LÁ!</h1>
    <div class="muted">Falta só o código da célula para liberar seu acesso. Você só faz isso uma vez.</div></div>
    <form id="fe" class="card" onsubmit="event.preventDefault();window.M.entrar()">
      <div class="tiny" style="margin-bottom:10px">Conta Google: <b>${esc(S.user.email || '')}</b></div>
      ${formCodigo(S.user.displayName, 'Liberar acesso')}
      <button type="button" class="btn ghost block" style="margin-top:8px" onclick="window.M.sairDireto()">Usar outra conta</button>
    </form>`);
}

async function google() {
  try { await entrarGoogle(); }
  catch (e) { console.warn(e); if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') alert('Não foi possível entrar com o Google. Tente de novo.'); }
}

async function entrar() {
  const f = new FormData($('#fe'));
  const codigo = String(f.get('codigo')).trim().toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '');
  const nome = String(f.get('nome')).trim().replace(/\s+/g, ' ').slice(0, 60);
  if (nome.length < 2) return ($('#err').textContent = 'Digite seu nome.');
  const bt = $('#bt'), txt = bt.textContent;
  bt.disabled = true; bt.textContent = 'Entrando…'; $('#err').textContent = '';
  S.entrando = true;
  try {
    if (!auth.currentUser) await entrarAnonimo();
    await setDoc(doc(db, 'membros_app', auth.currentUser.uid), { nome, codigo, criadoEm: serverTimestamp() });
    S.user = auth.currentUser; S.membro = { nome };
    await carregar(); toast(`Bem-vindo, ${first(nome)}! 🙏`); location.hash = ''; rota();
  } catch (e) {
    console.warn(e);
    $('#err').textContent = e.code === 'permission-denied' ? 'Código incorreto. Confira com o líder.' : 'Não foi possível entrar. Verifique a internet.';
    bt.disabled = false; bt.textContent = txt;
  } finally { S.entrando = false; }
}

/* ---------- navegação (o botão voltar do celular funciona) ---------- */
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => { location.hash = b.dataset.t === 'inicio' ? '' : '#' + b.dataset.t; });
window.addEventListener('hashchange', () => { if (S.membro) rota(); });
function rota() {
  nav(true);
  const h = location.hash;
  const [, id, n] = (h.match(/^#dev\/([^/]+)(?:\/(\d+))?/) || []);
  const d = id && S.devs.find(x => x.id === id);
  const aba = d || h === '#dev' ? 'dev' : h === '#mural' ? 'mural' : h === '#celula' ? 'celula' : 'inicio';
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === aba));
  if (d && n) return telaDia(d, +n);
  if (d) return telaDev(d);
  if (aba === 'dev') return telaDevs();
  if (aba === 'mural') return telaMural();
  if (aba === 'celula') return telaCelula();
  telaInicio();
}

/* ---------- próximo encontro (dia e horário vêm do app do líder) ---------- */
function proximoRegular(aPartirDe) {
  const I = S.info, dia = Number(I.dia ?? 4); const [hh, mm] = (I.horario || '19:15').split(':').map(Number);
  const now = aPartirDe || new Date(); const d = new Date(now); d.setHours(hh, mm, 0, 0);
  let add = (dia - now.getDay() + 7) % 7; if (add === 0 && now > new Date(d.getTime() + 3 * 36e5)) add = 7;
  d.setDate(d.getDate() + add); return d;
}
function proximoEncontro() {
  const I = S.info, esp = I.especial, h = hoje();
  const base = d => ({ d, hora: I.horario || '19:15', local: I.endereco, especial: false });
  let reg = proximoRegular();
  if (esp && esp.data && esp.substitui) {
    if (iso(reg) === esp.substitui) {
      if (!esp.cancelado && esp.data >= h) return { d: parse(esp.data), hora: esp.hora || I.horario, local: esp.local || I.endereco, especial: true, obs: esp.obs };
      reg = proximoRegular(new Date(parse(esp.substitui).getTime() + 864e5));
      return { ...base(reg), semCelula: esp.cancelado ? esp.data : null, obs: esp.obs };
    }
    if (!esp.cancelado && esp.data >= h && esp.data < iso(reg))
      return { d: parse(esp.data), hora: esp.hora || I.horario, local: esp.local || I.endereco, especial: true, obs: esp.obs };
  }
  return base(reg);
}
function cardEncontro() {
  const p = proximoEncontro(), I = S.info, dIso = iso(p.d);
  const quando = dIso === hoje() ? 'Hoje' : dIso === iso(new Date(Date.now() + 864e5)) ? 'Amanhã' : DIAS[p.d.getDay()].replace('-feira', '');
  return `<div class="card" style="margin-bottom:12px">
    <div class="tiny" style="text-transform:uppercase;letter-spacing:.1em">Próximo encontro${p.especial ? ' · data especial' : ''}</div>
    <div style="font:400 28px/1.1 var(--head);margin:4px 0">${quando}, ${pad(p.d.getDate())}/${pad(p.d.getMonth() + 1)} às ${esc(p.hora)}</div>
    ${p.local ? `<div class="muted">📍 ${esc(p.local)}</div>` : ''}
    ${p.semCelula ? `<div class="badge warn" style="margin-top:6px">Sem célula em ${fmt(p.semCelula)}</div>` : ''}
    ${p.obs ? `<div class="muted" style="margin-top:4px">${esc(p.obs)}</div>` : ''}
    ${I.mapa ? `<a class="btn sm light" style="margin-top:10px" href="${esc(I.mapa)}" target="_blank" rel="noopener">Ver no mapa</a>` : ''}
  </div>`;
}

/* ---------- mural ---------- */
function ordemAvisos(a, b) {
  const h = hoje(), k = x => x.fixado ? 0 : (x.data && x.data >= h) ? 1 : (x.data ? 3 : 2);
  if (k(a) !== k(b)) return k(a) - k(b);
  if (k(a) === 1) return (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || ''));
  return (b.criado || b.data || '').localeCompare(a.criado || a.data || '');
}
function cardAviso(a) {
  const passado = a.data && a.data < hoje(), [y, m, d] = (a.data || '').split('-');
  return `<div class="card ${a.fixado ? 'pin' : ''}" style="margin-bottom:10px${passado ? ';opacity:.6' : ''}">
    <div class="row" style="align-items:flex-start;gap:12px">
      ${a.data ? `<div style="text-align:center;min-width:46px;background:var(--bg);border-radius:10px;padding:4px 0"><div style="font:400 24px/1 var(--head)">${d}</div><div class="tiny">${MESES[+m - 1]}</div></div>` : ''}
      <div class="grow"><b>${a.fixado ? '📌 ' : ''}${esc(a.titulo)}</b>
        ${a.data ? `<div class="tiny">${DIAS[parse(a.data).getDay()]}${a.hora ? ' às ' + esc(a.hora) : ''}${a.local ? ' · ' + esc(a.local) : ''}</div>` : ''}
        ${a.texto ? `<div class="aviso" style="margin-top:6px">${link(a.texto)}</div>` : ''}
        ${a.link ? `<a class="btn sm light" style="margin-top:8px" href="${esc(a.link)}" target="_blank" rel="noopener">Abrir link</a>` : ''}</div></div></div>`;
}
function telaMural() {
  const h = hoje(), avs = [...S.avisos].sort(ordemAvisos);
  const atuais = avs.filter(a => !a.data || a.data >= h), passados = avs.filter(a => a.data && a.data < h).reverse();
  view(`<h2 class="sec-title" style="margin-top:0">Mural</h2>
    ${atuais.length ? atuais.map(cardAviso).join('') : `<div class="card empty"><b>Nenhum aviso no momento</b>Quando o líder publicar algo, aparece aqui.</div>`}
    ${passados.length ? `<details style="margin-top:12px"><summary class="tiny" style="cursor:pointer">Eventos que já passaram (${passados.length})</summary><div style="margin-top:8px">${passados.slice(0, 15).map(cardAviso).join('')}</div></details>` : ''}`);
}

/* ---------- início ---------- */
function feitos(d) { return Object.keys(S.prog[d.id] || {}).length; }
function cardDev(d) {
  const h = hoje(), n = (d.dias || []).length, f = feitos(d), dh = diaDeHoje(d, h);
  const pend = d.liberacao !== 'todos' && dh >= 1 && dh <= n && !(S.prog[d.id] || {})[dh];
  const sub = dh < 1 ? `Começa em ${fmt(d.inicio)}` : d.liberacao === 'todos' ? `${n} dias` : dh > n ? 'Período encerrado' : `Hoje é o dia ${dh} de ${n}`;
  return `<a class="item" style="display:block;text-decoration:none;color:inherit" href="#dev/${d.id}${pend ? '/' + dh : ''}">
    <div class="row"><b class="grow">${esc(d.titulo)}</b>${pend ? '<span class="badge warn">ler hoje</span>' : f === n && n ? '<span class="badge ok">concluído 🙌</span>' : ''}</div>
    <div class="muted" style="margin-top:2px">${sub} · você fez ${f}</div>
    <div class="prog"><i style="width:${n ? Math.round(100 * f / n) : 0}%"></i></div></a>`;
}
function telaInicio() {
  const v = BIBLIA.doDia(), h = hoje();
  const destaque = [...S.avisos].filter(a => a.fixado || (a.data && a.data >= h)).sort(ordemAvisos).slice(0, 3);
  const devs = S.devs.filter(d => { const n = (d.dias || []).length, dh = diaDeHoje(d, h); return d.liberacao === 'todos' || dh <= n; });
  view(`<div class="muted" style="margin-bottom:10px">Olá, <b style="color:var(--ink)">${esc(first(S.membro.nome))}</b>! Que bom ter você aqui.</div>
    <a class="card verse" href="${v.url}" target="_blank" rel="noopener"><div class="k">Versículo do dia</div><div class="ref">${v.ref}</div><div class="tema">${esc(v.tema)}</div><div class="go">Ler na NVI →</div></a>
    ${cardEncontro()}
    ${devs.length ? `<h3 class="sec-title">Devocional</h3>${devs.map(cardDev).join('')}` : ''}
    ${destaque.length ? `<h3 class="sec-title">Avisos</h3>${destaque.map(cardAviso).join('')}
      <a class="btn ghost block" href="#mural">Ver o mural completo</a>` : ''}`);
}

/* ---------- célula ---------- */
function telaCelula() {
  const I = S.info, whats = (I.liderWhats || '').replace(/\D/g, '');
  const google = S.user && !S.user.isAnonymous;
  view(`<div class="welcome" style="padding-top:4px"><img src="icons/icon-256.png" alt="" style="width:96px;height:96px"><h1>${esc((I.nome || 'Célula Recomeço').toUpperCase())}</h1>
    <div class="muted">Igreja do Evangelho Pleno · Paragominas-PA</div></div>
    ${I.versiculo ? `<a class="card verse" href="${BIBLIA.link(I.versiculo) || '#'}" target="_blank" rel="noopener"><div class="k">Versículo da célula</div><div class="ref">${esc(I.versiculo)}</div><div class="go">Ler na NVI →</div></a>` : ''}
    ${I.sobre ? `<div class="card aviso" style="margin-bottom:12px">${link(I.sobre)}</div>` : ''}
    <h3 class="sec-title">Encontros</h3>
    <div class="card" style="margin-bottom:12px"><b>Toda ${DIAS[Number(I.dia ?? 4)]} às ${esc(I.horario || '19:15')}</b>
      ${I.endereco ? `<div class="muted" style="margin-top:4px">📍 ${esc(I.endereco)}</div>` : ''}
      ${I.mapa ? `<a class="btn sm light" style="margin-top:10px" href="${esc(I.mapa)}" target="_blank" rel="noopener">Ver no mapa</a>` : ''}</div>
    ${cardEncontro()}
    ${I.lider ? `<h3 class="sec-title">Líder</h3><div class="card row" style="margin-bottom:12px"><b class="grow">${esc(I.lider)}</b>
      ${whats ? `<a class="btn sm wa" href="https://wa.me/${whats.length <= 11 ? '55' + whats : whats}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</div>` : ''}
    <h3 class="sec-title">Minha conta</h3>
    <div class="card stack">
      <div><b>${esc(S.membro.nome)}</b><div class="tiny">${google ? 'Conta Google · ' + esc(S.user.email || '') : 'Entrou com o código da célula'}</div></div>
      ${google ? '' : `<div class="muted">Proteja seu acesso: ligue sua conta Google para entrar em outro celular sem perder seu progresso.</div>
        <button class="btn block gbtn" onclick="window.M.vincular()">${G_ICON} Ligar minha conta Google</button>`}
      <button class="btn ghost block" onclick="window.M.sair()">Sair</button>
    </div>`);
}
async function vincular() {
  try { await vincularGoogle(); S.user = auth.currentUser; toast('Conta Google ligada ✓'); rota(); }
  catch (e) {
    console.warn(e);
    if (e.code === 'auth/credential-already-in-use' || e.code === 'auth/email-already-in-use')
      alert('Esta conta Google já está cadastrada na célula. Toque em "Sair" e depois em "Entrar com Google".');
    else if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') alert('Não foi possível ligar a conta Google. Tente de novo.');
  }
}

/* ---------- devocionais ---------- */
function telaDevs() {
  const h = hoje();
  const atuais = S.devs.filter(d => d.liberacao === 'todos' || diaDeHoje(d, h) <= (d.dias || []).length);
  const antigos = S.devs.filter(d => !atuais.includes(d));
  view(`<h2 class="sec-title" style="margin-top:0">Devocionais</h2>
    ${atuais.length ? atuais.map(cardDev).join('') : `<div class="card empty"><b>Nenhum devocional no momento</b>Quando o líder publicar, ele aparece aqui.</div>`}
    ${antigos.length ? `<h3 class="sec-title">Já encerrados</h3><div class="tiny" style="margin-bottom:8px">Você ainda pode ler e marcar os dias.</div>${antigos.map(cardDev).join('')}` : ''}`);
}

function telaDev(d) {
  const h = hoje(), dh = diaDeHoje(d, h), feitosMap = S.prog[d.id] || {}, n = (d.dias || []).length;
  view(`<button class="back" onclick="location.hash='#dev'">← Devocionais</button>
    <h2 class="sec-title" style="margin-top:0;font-size:30px">${esc(d.titulo)}</h2>
    ${d.descricao ? `<div class="muted" style="margin-bottom:12px">${esc(d.descricao)}</div>` : ''}
    <div class="card" style="margin-bottom:14px"><div class="row"><b class="grow">Seu progresso</b><span class="tiny">${feitos(d)} de ${n}</span></div>
      <div class="prog"><i style="width:${n ? Math.round(100 * feitos(d) / n) : 0}%"></i></div></div>
    <div class="days">${(d.dias || []).map((x, i) => {
      const k = i + 1, lib = diaLiberado(d, k, h);
      const cls = feitosMap[k] ? 'feito' : !lib ? 'bloq' : '';
      return lib ? `<a class="day ${cls} ${k === dh ? 'hoje' : ''}" href="#dev/${d.id}/${k}" style="text-decoration:none;color:inherit">${feitosMap[k] ? '✓' : k}<small>${feitosMap[k] ? 'dia ' + k : k === dh ? 'hoje' : ''}</small></a>`
        : `<div class="day bloq" title="libera em ${fmt(liberaEm(d, k))}">🔒<small>${fmt(liberaEm(d, k))}</small></div>`;
    }).join('')}</div>`);
}
function liberaEm(d, k) { const [y, m, dd] = d.inicio.split('-').map(Number); return iso(new Date(y, m - 1, dd + k - 1)); }

function telaDia(d, k) {
  const x = (d.dias || [])[k - 1];
  if (!x || !diaLiberado(d, k, hoje())) { location.hash = `#dev/${d.id}`; return; }
  const feito = (S.prog[d.id] || {})[k], url = BIBLIA.link(x.leitura), n = d.dias.length;
  const bloco = (rot, txt) => txt ? `<div class="card" style="margin-bottom:10px"><div class="dlabel">${rot}</div><div class="dtext">${esc(txt)}</div></div>` : '';
  view(`<button class="back" onclick="location.hash='#dev/${d.id}'">← ${esc(d.titulo)}</button>
    <div class="tiny" style="text-transform:uppercase;letter-spacing:.1em">Dia ${k} de ${n}</div>
    <h2 class="sec-title" style="margin:4px 0 14px;font-size:30px">${esc(x.tema || 'Dia ' + k)}</h2>
    ${x.leitura || x.versiculo ? `<div class="card" style="margin-bottom:10px"><div class="dlabel">Versículo do dia</div>${x.versiculo ? `<div style="font-style:italic;font-size:17px;line-height:1.5;margin-bottom:6px">“${esc(x.versiculo.replace(/^[“"]|[”"]$/g, ''))}”</div>` : ''}<div style="font-weight:700">${esc(x.leitura)}</div>
      ${url ? `<a class="btn sm light" style="margin-top:10px" href="${url}" target="_blank" rel="noopener">📖 Ler na Bíblia NVI</a>` : ''}</div>` : ''}
    ${bloco('Reflexão', x.reflexao)}${bloco('Oração', x.oracao)}${bloco('Desafio de hoje', x.desafio)}
    <div style="height:8px"></div>
    ${feito ? `<div class="card" style="text-align:center;background:#eef6ec;border-color:#bcd8bf"><b style="color:var(--ok)">✓ Você concluiu este dia</b><div class="tiny">em ${fmt(feito)}</div>
        <button class="btn sm ghost" style="margin-top:8px" onclick="window.M.check('${d.id}',${k},false)">Desmarcar</button></div>`
      : `<button class="btn big-check" style="background:var(--ok)" onclick="window.M.check('${d.id}',${k},true)">✓ Concluí o dia ${k}</button>`}
    <div class="btns" style="margin-top:12px">
      ${k > 1 ? `<a class="btn ghost" href="#dev/${d.id}/${k - 1}">← Dia ${k - 1}</a>` : ''}
      ${k < n && diaLiberado(d, k + 1, hoje()) ? `<a class="btn ghost" href="#dev/${d.id}/${k + 1}">Dia ${k + 1} →</a>` : ''}
    </div>`);
}

async function check(id, k, marcar) {
  const ref = doc(db, 'progresso', `${id}_${S.user.uid}`);
  try {
    await setDoc(ref, { devId: id, uid: S.user.uid, nome: S.membro.nome, atualizado: serverTimestamp(),
      dias: { [k]: marcar ? hoje() : deleteField() } }, { merge: true });
    S.prog[id] = S.prog[id] || {};
    if (marcar) { S.prog[id][k] = hoje(); toast('Glória a Deus! Dia concluído 🙌'); } else delete S.prog[id][k];
    rota();
  } catch (e) { console.warn(e); alert('Não foi possível salvar. Verifique a internet e tente de novo.'); }
}

async function sairConta() {
  const anon = S.user && S.user.isAnonymous;
  if (!confirm(anon ? 'Sair? Como você entrou só com o código, ao sair os dias que você marcou não voltam. Dica: antes, ligue sua conta Google.' : 'Sair da sua conta?')) return;
  await sair(); S.membro = null; location.hash = '';
}
window.M = { entrar, google, vincular, check, sair: sairConta, async sairDireto() { await sair(); } };
