// Página dos membros: entrar com código, ler o devocional do dia e marcar o check.
import { quandoLogar, entrarAnonimo, sair, auth, db, doc, getDoc, getDocs, setDoc, collection, serverTimestamp, deleteField,
  diaLiberado, diaDeHoje } from './fb.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const fmt = s => { if (!s) return ''; const [y, m, d] = s.split('-'); return `${d}/${m}`; };
const first = n => (n || '').trim().split(/\s+/)[0];
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.style.bottom = '24px'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2200); }
const view = h => { $('#view').innerHTML = h; window.scrollTo(0, 0); };

const S = { user: null, membro: null, devs: [], prog: {} };

quandoLogar(async u => {
  S.user = u;
  if (S.entrando) return;            // o formulário de entrada já está cuidando disso
  if (!u) return telaEntrar();
  try {
    const m = await getDoc(doc(db, 'membros_app', u.uid));
    if (!m.exists()) return telaEntrar();
    S.membro = m.data();
    await carregar();
    rota();
  } catch (e) { console.warn(e); telaEntrar(e.code === 'permission-denied' ? '' : 'Sem conexão com a internet. Tente de novo.'); }
});

async function carregar() {
  const ds = await getDocs(collection(db, 'devocionais'));
  S.devs = ds.docs.map(d => ({ id: d.id, ...d.data() })).filter(d => d.ativo !== false)
    .sort((a, b) => (b.inicio || '').localeCompare(a.inicio || ''));
  await Promise.all(S.devs.map(async d => {
    const p = await getDoc(doc(db, 'progresso', `${d.id}_${S.user.uid}`));
    S.prog[d.id] = p.exists() ? (p.data().dias || {}) : {};
  }));
}

/* ---------- entrar ---------- */
function telaEntrar(erro) {
  view(`<div class="welcome"><img src="icons/icon-256.png" alt=""><h1>BEM-VINDO, IRMÃO</h1>
    <div class="muted">Aqui você recebe os devocionais da célula e marca cada dia concluído.</div></div>
    <form id="fe" class="card" onsubmit="event.preventDefault();window.M.entrar()">
      <label class="f"><span>Código da célula</span><input name="codigo" required autocomplete="off" autocapitalize="characters" placeholder="o líder passa no grupo" style="text-transform:uppercase"></label>
      <label class="f"><span>Seu nome</span><input name="nome" required autocomplete="name" placeholder="ex.: João Silva"></label>
      <div id="err" class="tiny" style="color:var(--bad);min-height:18px">${esc(erro || '')}</div>
      <button class="btn block" id="bt">Entrar</button>
    </form>`);
}
async function entrar() {
  const f = new FormData($('#fe'));
  const codigo = String(f.get('codigo')).trim().toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '');
  const nome = String(f.get('nome')).trim().replace(/\s+/g, ' ');
  if (nome.length < 2) return ($('#err').textContent = 'Digite seu nome.');
  $('#bt').disabled = true; $('#bt').textContent = 'Entrando…'; $('#err').textContent = '';
  S.entrando = true;
  try {
    if (!auth.currentUser) await entrarAnonimo();
    await setDoc(doc(db, 'membros_app', auth.currentUser.uid), { nome, codigo, criadoEm: serverTimestamp() });
    S.user = auth.currentUser; S.membro = { nome };
    await carregar(); toast(`Bem-vindo, ${first(nome)}! 🙏`); location.hash = ''; rota();
  } catch (e) {
    console.warn(e);
    $('#err').textContent = e.code === 'permission-denied' ? 'Código incorreto. Confira com o líder.' : 'Não foi possível entrar. Verifique a internet.';
    $('#bt').disabled = false; $('#bt').textContent = 'Entrar';
  } finally { S.entrando = false; }
}

/* ---------- navegação (o botão voltar do celular funciona) ---------- */
window.addEventListener('hashchange', () => { if (S.membro) rota(); });
function rota() {
  const [, id, n] = (location.hash.match(/^#dev\/([^/]+)(?:\/(\d+))?/) || []);
  const d = id && S.devs.find(x => x.id === id);
  if (d && n) return telaDia(d, +n);
  if (d) return telaDev(d);
  telaInicio();
}

function feitos(d) { return Object.keys(S.prog[d.id] || {}).length; }
function telaInicio() {
  const v = BIBLIA.doDia(), h = hoje();
  view(`<div class="muted" style="margin-bottom:10px">Olá, <b style="color:var(--ink)">${esc(first(S.membro.nome))}</b>! Que bom ter você aqui.</div>
    <a class="card verse" href="${v.url}" target="_blank" rel="noopener"><div class="k">Versículo do dia</div><div class="ref">${v.ref}</div><div class="tema">${esc(v.tema)}</div><div class="go">Ler na NVI →</div></a>
    <h3 class="sec-title">Devocionais</h3>
    ${S.devs.length ? S.devs.map(d => {
      const n = (d.dias || []).length, f = feitos(d), dh = diaDeHoje(d, h);
      const pend = d.liberacao !== 'todos' && dh >= 1 && dh <= n && !(S.prog[d.id] || {})[dh];
      const sub = dh < 1 ? `Começa em ${fmt(d.inicio)}` : d.liberacao === 'todos' ? `${n} dias` : dh > n ? 'Período encerrado' : `Hoje é o dia ${dh} de ${n}`;
      return `<a class="item" style="display:block;text-decoration:none;color:inherit" href="#dev/${d.id}${pend ? '/' + dh : ''}">
        <div class="row"><b class="grow">${esc(d.titulo)}</b>${pend ? '<span class="badge warn">ler hoje</span>' : f === n && n ? '<span class="badge ok">concluído 🙌</span>' : ''}</div>
        <div class="muted" style="margin-top:2px">${sub} · você fez ${f}</div>
        <div class="prog"><i style="width:${n ? Math.round(100 * f / n) : 0}%"></i></div></a>`;
    }).join('') : `<div class="card empty"><b>Nenhum devocional no momento</b>Quando o líder publicar, ele aparece aqui.</div>`}
    <div class="tiny" style="text-align:center;margin-top:22px">Conectado como ${esc(S.membro.nome)} · <a href="#" onclick="event.preventDefault();window.M.sair()" style="color:inherit">sair</a></div>`);
}

function telaDev(d) {
  const h = hoje(), dh = diaDeHoje(d, h), feitosMap = S.prog[d.id] || {}, n = (d.dias || []).length;
  view(`<button class="back" onclick="location.hash=''">← Início</button>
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
function liberaEm(d, k) { const [y, m, dd] = d.inicio.split('-').map(Number); const x = new Date(y, m - 1, dd + k - 1); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; }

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

window.M = { entrar, check, async sair() { if (!confirm('Sair? Se sair, você vai precisar do código para entrar de novo e os checks já feitos não voltam.')) return; await sair(); S.membro = null; location.hash = ''; } };
