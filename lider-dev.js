// Aba "Publicar" do app do líder: mural de avisos, informações da célula, devocionais e acesso dos irmãos.
// Usa as funções globais do app (sheet, closeSheet, toast, esc, fmt, today, render, tab).
import { quandoLogar, entrarGoogle, sair, db, doc, getDoc, getDocs, setDoc, deleteDoc, collection, query, where, serverTimestamp,
  diaLiberado, diaDeHoje } from './fb.js';

const S = { user: null, lider: null, carregando: false, erro: '', acesso: '', devs: [], membros: [], avisos: [], info: {}, edit: null };
const LINK = new URL('membros.html', location.href).href;
const CAMPOS = [['tema', 'Tema do dia'], ['versiculo', 'Versículo (texto)'], ['leitura', 'Referência bíblica'], ['reflexao', 'Reflexão'], ['oracao', 'Oração'], ['desafio', 'Desafio / prática']];
const novoDia = () => ({ tema: '', versiculo: '', leitura: '', reflexao: '', oracao: '', desafio: '' });
const repaint = () => { if (tab === 'devocionais' && document.getElementById('overlay').classList.contains('hidden')) render(); };

quandoLogar(async u => {
  S.user = u; S.lider = null; S.erro = '';
  if (u && !u.isAnonymous) await carregar();
  repaint();
});

async function carregar() {
  S.carregando = true; repaint();
  try {
    const a = await getDoc(doc(db, 'config', 'acesso'));
    S.acesso = a.exists() ? a.data().codigo : '';
    S.lider = true;
    const ds = await getDocs(collection(db, 'devocionais'));
    S.devs = ds.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.inicio || '').localeCompare(a.inicio || ''));
    const ms = await getDocs(collection(db, 'membros_app'));
    S.membros = ms.docs.map(d => ({ uid: d.id, ...d.data() })).sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR'));
    const av = await getDocs(collection(db, 'avisos'));
    S.avisos = av.docs.map(d => ({ id: d.id, ...d.data() }));
    const inf = await getDoc(doc(db, 'publico', 'celula'));
    S.info = inf.exists() ? inf.data() : {};
    S.erro = '';
    if (!inf.exists()) sincronizar();
  } catch (e) {
    if (e.code === 'permission-denied') S.lider = false;
    else S.erro = 'Não foi possível conectar. Verifique a internet e tente de novo.';
    console.warn(e);
  }
  S.carregando = false;
}

function situacao(d) {
  const h = today(), n = (d.dias || []).length, hoje = diaDeHoje(d, h);
  if (d.ativo === false) return { t: 'Arquivado', c: '' };
  if (hoje < 1) return { t: `Começa em ${fmt(d.inicio)}`, c: 'warn' };
  if (d.liberacao !== 'todos' && hoje > n) return { t: 'Concluído', c: 'ok' };
  return { t: d.liberacao === 'todos' ? 'Todos os dias liberados' : `Hoje: dia ${hoje} de ${n}`, c: 'ok' };
}

function renderTab() {
  if (!S.user || S.user.isAnonymous) return `
    <div class="card stack">
      <h3 class="sec-title" style="margin:0">Área dos irmãos</h3>
      <div class="muted">Aqui você publica avisos, eventos, informações da célula e devocionais que todos os irmãos recebem no celular, e acompanha quem concluiu cada dia.</div>
      <div class="muted">Para isso, entre uma vez com a sua conta Google de líder.</div>
      <button class="btn block dark" onclick="devTab.login()">Entrar com Google</button>
    </div>`;
  if (S.carregando || (S.lider === null && !S.erro)) return `<div class="card empty">Carregando…</div>`;
  if (S.erro) return `<div class="card empty"><b>Sem conexão</b>${esc(S.erro)}<div style="margin-top:12px"><button class="btn light" onclick="devTab.recarregar()">Tentar de novo</button></div></div>`;
  if (S.lider === false) return `<div class="card empty"><b>Esta conta não é a do líder</b>${esc(S.user.email || '')}<div style="margin-top:12px"><button class="btn light" onclick="devTab.sair()">Entrar com outra conta</button></div></div>`;

  const ativos = S.devs.filter(d => d.ativo !== false), arq = S.devs.filter(d => d.ativo === false);
  const card = d => { const s = situacao(d); return `<button class="item" style="display:block" onclick="devTab.abrir('${d.id}')">
      <div class="row"><b class="grow ellipsis">${esc(d.titulo)}</b><span class="badge ${s.c}">${s.t}</span></div>
      <div class="muted" style="margin-top:4px">${(d.dias || []).length} dias · início ${fmt(d.inicio)}</div></button>`; };
  const h = today();
  const avs = [...S.avisos].sort(ordemAvisos);
  const cardAv = a => { const passado = a.data && a.data < h; return `<button class="item" style="display:block${passado ? ';opacity:.55' : ''}" onclick="devTab.aviso('${a.id}')">
      <div class="row"><b class="grow ellipsis">${a.fixado ? '📌 ' : ''}${esc(a.titulo)}</b>${a.data ? `<span class="badge ${passado ? '' : 'warn'}">${fmt(a.data).slice(0, 5)}${a.hora ? ' · ' + esc(a.hora) : ''}</span>` : ''}</div>
      ${a.texto ? `<div class="muted ellipsis" style="margin-top:2px">${esc(a.texto)}</div>` : ''}</button>`; };
  const I = S.info || {};
  return `
    <div class="card muted" style="margin-bottom:12px">Tudo que você publicar aqui aparece na <b>área dos irmãos</b>. <a href="${LINK}" target="_blank" rel="noopener" style="color:var(--amber);font-weight:700">Ver como eles veem →</a></div>
    <h3 class="sec-title" style="margin-top:0">Mural de avisos e eventos</h3>
    <button class="btn block" onclick="devTab.aviso()">+ Novo aviso ou evento</button>
    <div style="margin-top:10px">${avs.length ? avs.map(cardAv).join('') : `<div class="card empty">Nenhum aviso publicado.</div>`}</div>

    <h3 class="sec-title">Devocionais</h3>
    <button class="btn block light" onclick="devTab.novo()">+ Criar devocional</button>
    <div style="height:10px"></div>
    ${ativos.length ? ativos.map(card).join('') : `<div class="card empty"><b>Nenhum devocional ainda</b>Toque em “Criar devocional”. Você pode colar um texto pronto e o app separa os dias sozinho.</div>`}
    ${arq.length ? `<details style="margin-top:8px"><summary class="tiny" style="cursor:pointer">Arquivados (${arq.length})</summary>${arq.map(card).join('')}</details>` : ''}

    <h3 class="sec-title">Informações da célula</h3>
    <button class="item" style="display:block" onclick="devTab.info()">
      <div class="row"><b class="grow">${esc(I.nome || 'Célula Recomeço')}</b><span class="badge">Editar</span></div>
      <div class="muted" style="margin-top:4px">${I.sobre ? esc(I.sobre).slice(0, 90) + (I.sobre.length > 90 ? '…' : '') : 'Adicione uma apresentação, endereço, mapa e contato do líder.'}</div>
    </button>

    <h3 class="sec-title">Acesso dos irmãos</h3>
    <div class="card stack">
      ${S.acesso ? `<div class="muted">Os irmãos entram com este código:</div><div class="code">${esc(S.acesso)}</div>
        <div class="btns"><button class="btn wa" onclick="devTab.convite()">Enviar convite</button><button class="btn ghost" onclick="devTab.codigo()">Trocar código</button></div>`
      : `<div class="muted">Crie um código para os irmãos entrarem na área de devocionais.</div><button class="btn dark block" onclick="devTab.codigo()">Criar código de acesso</button>`}
      <button class="btn light block" onclick="devTab.membros()">Irmãos inscritos (${S.membros.length})</button>
    </div>
    <div class="tiny" style="text-align:center;margin-top:14px">Conectado como ${esc(S.user.email || '')} · <a href="#" onclick="event.preventDefault();devTab.sair()" style="color:inherit">sair</a></div>`;
}

/* ---------- mural de avisos ---------- */
function ordemAvisos(a, b) {
  const h = today();
  const k = x => x.fixado ? 0 : (x.data && x.data >= h) ? 1 : (x.data ? 3 : 2);
  if (k(a) !== k(b)) return k(a) - k(b);
  if (k(a) === 1) return (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || ''));
  return (b.criado || b.data || '').localeCompare(a.criado || a.data || '');
}
function aviso(id) {
  const a = id ? S.avisos.find(x => x.id === id) : { evento: false, fixado: false };
  const ev = !!a.data;
  sheet(id ? 'Editar aviso' : 'Novo aviso ou evento', `
  <form id="fa" onsubmit="event.preventDefault();devTab.salvarAviso(${id ? `'${id}'` : 'null'})">
    <label class="f"><span>Título *</span><input name="titulo" required value="${esc(a.titulo)}" placeholder="ex.: Culto de Santa Ceia"></label>
    <label class="f"><span>Mensagem</span><textarea name="texto" placeholder="Escreva o aviso para os irmãos…">${esc(a.texto)}</textarea></label>
    <label class="check"><input type="checkbox" id="aEv" ${ev ? 'checked' : ''} onchange="document.getElementById('aEvBox').classList.toggle('hidden',!this.checked)"> É um evento (tem data)</label>
    <div id="aEvBox" class="${ev ? '' : 'hidden'}">
      <div class="f2"><label class="f"><span>Data</span><input type="date" name="data" value="${esc(a.data)}"></label>
      <label class="f"><span>Horário</span><input type="time" name="hora" value="${esc(a.hora)}"></label></div>
      <label class="f"><span>Local</span><input name="local" value="${esc(a.local)}" placeholder="ex.: Igreja sede"></label>
    </div>
    <label class="f"><span>Link (opcional)</span><input name="link" type="url" value="${esc(a.link)}" placeholder="https://…"></label>
    <label class="check"><input type="checkbox" name="fixado" ${a.fixado ? 'checked' : ''}> 📌 Fixar no topo</label>
    <button class="btn block">${id ? 'Salvar' : 'Publicar'}</button>
  </form>
  ${id ? `<div class="btns" style="margin-top:10px"><button class="btn light" onclick="devTab.avisarAviso('${id}')">Avisar no WhatsApp</button><button class="btn danger" onclick="devTab.excluirAviso('${id}')">Excluir</button></div>` : ''}`);
}
async function salvarAviso(id) {
  const f = new FormData(document.getElementById('fa')); const o = {};
  f.forEach((v, k) => o[k] = String(v).trim());
  const ev = document.getElementById('aEv').checked;
  const dados = { titulo: o.titulo, texto: o.texto || '', link: o.link || '', fixado: !!document.querySelector('#fa [name=fixado]').checked,
    data: ev ? (o.data || '') : '', hora: ev ? (o.hora || '') : '', local: ev ? (o.local || '') : '' };
  if (!dados.titulo) return;
  if (ev && !dados.data) return alert('Escolha a data do evento.');
  const novoId = id || 'av-' + Date.now().toString(36);
  if (!id) dados.criado = new Date().toISOString();
  try {
    await setDoc(doc(db, 'avisos', novoId), { ...dados, atualizado: serverTimestamp() }, { merge: true });
    const i = S.avisos.findIndex(x => x.id === novoId);
    if (i >= 0) S.avisos[i] = { ...S.avisos[i], ...dados }; else S.avisos.push({ id: novoId, ...dados });
    toast(id ? 'Aviso atualizado ✓' : 'Aviso publicado 🙌');
    if (!id && confirm('Aviso publicado! Quer avisar os irmãos no WhatsApp também?')) avisarAviso(novoId);
    closeSheet();
  } catch (e) { alert('Não foi possível salvar: ' + e.message); }
}
function avisarAviso(id) {
  const a = S.avisos.find(x => x.id === id);
  const [y, m, d] = (a.data || '').split('-');
  const txt = `📢 *${a.titulo}*${a.data ? `\n📅 ${d}/${m}${a.hora ? ' às ' + a.hora : ''}${a.local ? ' · ' + a.local : ''}` : ''}${a.texto ? '\n\n' + a.texto : ''}${a.link ? '\n' + a.link : ''}\n\nVeja na área dos irmãos: ${LINK}`;
  if (navigator.share) navigator.share({ text: txt }).catch(() => {}); else window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank');
}
async function excluirAviso(id) {
  if (!confirm('Excluir este aviso?')) return;
  await deleteDoc(doc(db, 'avisos', id)); S.avisos = S.avisos.filter(x => x.id !== id); closeSheet(); toast('Aviso excluído');
}

/* ---------- informações da célula ---------- */
const cfgLocal = () => (window.getCfg ? window.getCfg() : {});
function info() {
  const I = S.info || {}, c = cfgLocal();
  sheet('Informações da célula', `
  <form id="fi" onsubmit="event.preventDefault();devTab.salvarInfo()">
    <label class="f"><span>Apresentação da célula</span><textarea name="sobre" style="min-height:110px" placeholder="Quem somos, nossa visão, o que fazemos nos encontros…">${esc(I.sobre)}</textarea></label>
    <label class="f"><span>Versículo da célula</span><input name="versiculo" value="${esc(I.versiculo ?? '2 Coríntios 5:17')}"></label>
    <div class="f2"><label class="f"><span>Líder</span><input name="lider" value="${esc(I.lider || c.lider || '')}"></label>
    <label class="f"><span>WhatsApp do líder</span><input name="liderWhats" type="tel" inputmode="tel" value="${esc(I.liderWhats || '')}"></label></div>
    <label class="f"><span>Endereço do encontro</span><input name="endereco" value="${esc(I.endereco || c.endereco || '')}"></label>
    <label class="f"><span>Link do mapa (Google Maps, opcional)</span><input name="mapa" type="url" value="${esc(I.mapa || '')}" placeholder="https://maps.app.goo.gl/…"></label>
    <div class="card tiny" style="margin-bottom:12px">O dia e o horário do encontro (${c.dia !== undefined ? DIAS[Number(c.dia)] : ''} às ${esc(c.horario || '')}) e as mudanças de data vêm das ⚙️ Configurações e são enviados aos irmãos automaticamente.</div>
    <button class="btn block">Salvar e publicar</button>
  </form>`);
}
async function salvarInfo() {
  const f = new FormData(document.getElementById('fi')); const o = {};
  f.forEach((v, k) => o[k] = String(v).trim());
  try { await setDoc(doc(db, 'publico', 'celula'), { ...o, atualizado: serverTimestamp() }, { merge: true }); S.info = { ...S.info, ...o };
    await sincronizar(); toast('Informações publicadas ✓'); closeSheet(); }
  catch (e) { alert('Não foi possível salvar: ' + e.message); }
}
// envia dia, horário e mudança de data das Configurações para a área dos irmãos
async function sincronizar() {
  if (S.lider !== true) return;
  const c = cfgLocal();
  const dados = { nome: c.nome || 'Célula Recomeço', dia: String(c.dia ?? '4'), horario: c.horario || '19:15', especial: c.especial || null };
  if (!S.info.endereco && c.endereco) dados.endereco = c.endereco;
  try { await setDoc(doc(db, 'publico', 'celula'), { ...dados, atualizado: serverTimestamp() }, { merge: true }); S.info = { ...S.info, ...dados }; }
  catch (e) { console.warn('sincronizar', e); }
}

/* ---------- código e convite ---------- */
async function definirCodigo() {
  let c = prompt('Escolha um código de acesso (só letras e números, de 4 a 20):', S.acesso || 'RECOMECO');
  if (c === null) return;
  c = c.trim().toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '');
  if (!/^[A-Z0-9]{4,20}$/.test(c)) return alert('Use de 4 a 20 letras ou números, sem espaços.');
  if (S.acesso && !confirm(`Trocar o código para ${c}? Quem já entrou continua com acesso; novos irmãos usam o código novo.`)) return;
  try { await setDoc(doc(db, 'config', 'acesso'), { codigo: c, atualizado: serverTimestamp() }); S.acesso = c; toast('Código salvo ✓'); render(); }
  catch (e) { alert('Não foi possível salvar: ' + e.message); }
}
function convite() {
  const txt = `🙏 *Área do Membro · Célula Recomeço*\n\nAvisos, próximos encontros, versículo do dia e devocionais, tudo no celular.\n\n1️⃣ Abra: ${LINK}\n2️⃣ Toque em *Entrar com Google* (ou use só o código)\n3️⃣ Código da célula: *${S.acesso}*\n\nDepois toque nos ⋮ do navegador e em “Adicionar à tela inicial” para ter o app sempre à mão.`;
  if (navigator.share) navigator.share({ text: txt }).catch(() => {});
  else window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank');
}
function verMembros() {
  sheet('Irmãos inscritos', S.membros.length ? S.membros.map(m => `<div class="item"><div class="av">${esc(initials(m.nome))}</div>
      <div class="grow"><b>${esc(m.nome)}</b><div class="muted">${m.criadoEm?.toDate ? 'desde ' + m.criadoEm.toDate().toLocaleDateString('pt-BR') : ''}</div></div>
      <button class="btn sm danger" onclick="devTab.removerMembro('${m.uid}')">Remover</button></div>`).join('')
    + `<div class="tiny" style="margin-top:10px">Remover tira o acesso daquele celular aos devocionais.</div>`
    : `<div class="card empty"><b>Ninguém entrou ainda</b>Envie o convite com o link e o código no grupo da célula.</div>`);
}
async function removerMembro(uid) {
  const m = S.membros.find(x => x.uid === uid); if (!confirm(`Remover o acesso de ${m.nome}?`)) return;
  await deleteDoc(doc(db, 'membros_app', uid)); S.membros = S.membros.filter(x => x.uid !== uid); toast('Acesso removido'); verMembros();
}

/* ---------- criar / editar ---------- */
function novo() {
  S.edit = { id: null, titulo: '', descricao: '', inicio: today(), liberacao: 'diaria', ativo: true, dias: [novoDia()] };
  editor();
}
function editar(id) { const d = S.devs.find(x => x.id === id); S.edit = JSON.parse(JSON.stringify({ ...d, dias: d.dias || [] })); editor(); }

function editor(abrirDia) {
  const e = S.edit;
  sheet(e.id ? 'Editar devocional' : 'Novo devocional', `
    <label class="f"><span>Título *</span><input value="${esc(e.titulo)}" oninput="devTab.set('titulo',this.value)" placeholder="ex.: 21 Dias – Identidade e Propósito"></label>
    <label class="f"><span>Descrição (aparece para os irmãos)</span><textarea oninput="devTab.set('descricao',this.value)" style="min-height:60px">${esc(e.descricao)}</textarea></label>
    <div class="f2">
      <label class="f"><span>Começa em</span><input type="date" value="${esc(e.inicio)}" onchange="devTab.set('inicio',this.value)"></label>
      <label class="f"><span>Liberação dos dias</span><select onchange="devTab.set('liberacao',this.value)">
        <option value="diaria" ${e.liberacao !== 'todos' ? 'selected' : ''}>Um por dia</option>
        <option value="todos" ${e.liberacao === 'todos' ? 'selected' : ''}>Todos de uma vez</option></select></label>
    </div>

    <h3 class="sec-title">Dias (${e.dias.length})</h3>
    <details class="card" style="margin-bottom:12px"><summary style="cursor:pointer;font-weight:700">📋 Colar texto pronto (mais rápido)</summary>
      <div class="muted" style="margin:10px 0 6px">Cole o devocional inteiro. Cada dia começa com “Dia 1”, “Dia 2”… e as partes podem ter estes nomes:</div>
      <div class="help">Dia 1: Tema do dia
Versículo: texto do versículo
Leitura: João 3:16-18
Reflexão: texto da reflexão…
(pode ter vários parágrafos)
Oração: Senhor, …
Desafio: o que praticar hoje</div>
      <textarea id="colar" class="f" style="width:100%;min-height:160px;margin-top:10px;padding:12px;border:1px solid var(--line);border-radius:12px" placeholder="Cole aqui…"></textarea>
      <button class="btn block light" onclick="devTab.colar()">Separar os dias</button>
    </details>

    <div id="dias">${e.dias.map((d, i) => diaEditor(d, i, abrirDia === i)).join('')}</div>
    <div class="btns" style="margin:8px 0 16px"><button class="btn ghost" onclick="devTab.addDia()">+ Adicionar dia</button></div>
    <button class="btn block" onclick="devTab.salvar()">Salvar e publicar</button>
    <button class="btn ghost block" style="margin-top:8px" onclick="${e.id ? `devTab.abrir('${e.id}')` : 'closeSheet()'}">Cancelar</button>`);
}
function diaEditor(d, i, aberto) {
  return `<details class="dia" ${aberto ? 'open' : ''}><summary><span class="badge">${i + 1}</span><span class="grow ellipsis">${esc(d.tema) || '<span class="muted">Sem tema</span>'}</span></summary>
    ${CAMPOS.map(([k, l]) => `<label class="f"><span>${l}</span>${k === 'tema' || k === 'leitura'
      ? `<input value="${esc(d[k])}" oninput="devTab.setDia(${i},'${k}',this.value)" ${k === 'leitura' ? 'placeholder="ex.: Salmos 23:1-6"' : ''}>`
      : `<textarea oninput="devTab.setDia(${i},'${k}',this.value)">${esc(d[k])}</textarea>`}</label>`).join('')}
    <div class="btns" style="margin-bottom:12px"><button class="btn sm danger" onclick="devTab.delDia(${i})">Remover este dia</button></div></details>`;
}

const LAB = { tema: 'tema', titulo: 'tema', 'título': 'tema', leitura: 'leitura', texto: 'leitura', 'texto bíblico': 'leitura', 'referência': 'leitura', referencia: 'leitura', 'versículo': 'versiculo', versiculo: 'versiculo',
  'base bíblica': 'leitura', 'reflexão': 'reflexao', reflexao: 'reflexao', mensagem: 'reflexao', 'meditação': 'reflexao', meditacao: 'reflexao', palavra: 'reflexao',
  'oração': 'oracao', oracao: 'oracao', desafio: 'desafio', 'prática': 'desafio', pratica: 'desafio', 'aplicação': 'desafio', aplicacao: 'desafio', 'ação': 'desafio' };
function separar(txt) {
  const dias = []; let cur = null, campo = 'tema';
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.trim();
    const md = line.match(/^[^\wÀ-ÿ]*dia\s*(\d+)\s*[:\-–—.)|]*\s*(.*)$/i);
    if (md) { cur = novoDia(); cur.tema = md[2].replace(/^[*_]+|[*_]+$/g, ''); dias.push(cur); campo = cur.tema ? 'reflexao' : 'tema'; continue; }
    if (!cur) continue;
    const ml = line.match(/^[^\wÀ-ÿ]*([A-Za-zÀ-ÿ ]{3,16}?)\s*[*_]*\s*:\s*(.*)$/);
    const k = ml && LAB[ml[1].toLowerCase().trim()];
    if (k) { campo = k; cur[k] = (cur[k] ? cur[k] + '\n' : '') + ml[2].replace(/^[*_]+/, ''); continue; }
    if (campo === 'tema') { if (!line) continue; if (cur.tema) campo = 'reflexao'; else { cur.tema = line; continue; } }
    cur[campo] = cur[campo] ? cur[campo] + '\n' + line : line;
  }
  dias.forEach(d => Object.keys(d).forEach(k => d[k] = d[k].replace(/\n{3,}/g, '\n\n').trim()));
  return dias;
}
function colar() {
  const t = document.getElementById('colar').value;
  const dias = separar(t);
  if (!dias.length) return alert('Não encontrei nenhum “Dia 1”, “Dia 2”… no texto. Cada dia precisa começar assim.');
  const vazio = S.edit.dias.every(d => !d.tema && !d.reflexao);
  if (!vazio && !confirm(`Encontrei ${dias.length} dias. Substituir os dias que já estão aqui?`)) return;
  S.edit.dias = dias; toast(`${dias.length} dias separados ✓`); editor(0);
}
async function salvar() {
  const e = S.edit;
  if (!e.titulo.trim()) return alert('Dê um título ao devocional.');
  e.dias = e.dias.filter(d => Object.values(d).some(v => v.trim()));
  if (!e.dias.length) return alert('Adicione pelo menos um dia.');
  const id = e.id || (e.titulo.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').slice(0, 40) + '-' + Date.now().toString(36));
  const dados = { titulo: e.titulo.trim(), descricao: (e.descricao || '').trim(), inicio: e.inicio || today(), liberacao: e.liberacao || 'diaria',
    ativo: e.ativo !== false, dias: e.dias, atualizado: serverTimestamp() };
  try {
    await setDoc(doc(db, 'devocionais', id), dados);
    const i = S.devs.findIndex(x => x.id === id); const v = { id, ...dados };
    if (i >= 0) S.devs[i] = v; else S.devs.unshift(v);
    toast(e.id ? 'Devocional atualizado ✓' : 'Devocional publicado 🙌'); S.edit = null; abrir(id);
  } catch (err) { alert('Não foi possível salvar: ' + err.message); }
}

/* ---------- ver um devocional e o progresso ---------- */
async function abrir(id) {
  const d = S.devs.find(x => x.id === id); if (!d) return;
  const s = situacao(d), n = (d.dias || []).length;
  sheet(esc(d.titulo), `<div class="row" style="margin-bottom:10px"><span class="badge ${s.c}">${s.t}</span><span class="badge">${n} dias</span></div>
    ${d.descricao ? `<div class="muted" style="margin-bottom:12px">${esc(d.descricao)}</div>` : ''}
    <div class="card" id="progbox" style="margin-bottom:12px"><b>Quem está fazendo</b><div class="muted" style="margin-top:6px">Carregando…</div></div>
    <div class="btns" style="margin-bottom:12px"><button class="btn dark" onclick="devTab.editar('${id}')">Editar</button>
      <button class="btn light" onclick="devTab.avisar('${id}')">Avisar no grupo</button></div>
    <h3 class="sec-title">Dias</h3>
    ${(d.dias || []).map((x, i) => `<button class="item" onclick="devTab.verDia('${id}',${i})"><span class="badge">${i + 1}</span><span class="grow ellipsis">${esc(x.tema || 'Dia ' + (i + 1))}</span>${!diaLiberado(d, i + 1, today()) ? '<span class="tiny">🔒</span>' : ''}</button>`).join('')}
    <div class="btns" style="margin-top:14px"><button class="btn ghost" onclick="devTab.arquivar('${id}')">${d.ativo === false ? 'Reativar' : 'Arquivar'}</button>
      <button class="btn danger" onclick="devTab.excluir('${id}')">Excluir</button></div>`);
  try {
    const ps = await getDocs(query(collection(db, 'progresso'), where('devId', '==', id)));
    const prog = ps.docs.map(p => p.data());
    const box = document.getElementById('progbox'); if (!box) return;
    const porDia = Array.from({ length: n }, (_, i) => prog.filter(p => p.dias && p.dias[i + 1]).length);
    const max = Math.max(1, ...porDia, S.membros.length);
    const pessoas = S.membros.map(m => { const p = prog.find(x => x.uid === m.uid); return { nome: m.nome, feitos: p ? Object.keys(p.dias || {}).length : 0 }; })
      .concat(prog.filter(p => !S.membros.some(m => m.uid === p.uid)).map(p => ({ nome: p.nome, feitos: Object.keys(p.dias || {}).length })))
      .sort((a, b) => b.feitos - a.feitos || a.nome.localeCompare(b.nome, 'pt-BR'));
    const hoje = Math.min(Math.max(diaDeHoje(d, today()), 1), n);
    box.innerHTML = `<div class="row"><b class="grow">Quem está fazendo</b>${d.liberacao !== 'todos' ? `<span class="tiny">dia ${hoje}: ${porDia[hoje - 1] || 0} concluíram</span>` : ''}</div>
      ${n ? `<div class="bars" title="concluídos por dia">${porDia.map((c, i) => `<i style="height:${Math.round(100 * c / max)}%" title="Dia ${i + 1}: ${c}"></i>`).join('')}</div><div class="tiny" style="margin:4px 0 10px">conclusões por dia</div>` : ''}
      ${pessoas.length ? pessoas.map(p => `<div style="margin-top:8px"><div class="row"><span class="grow">${esc(p.nome)}</span><span class="tiny">${p.feitos}/${n}</span></div><div class="prog"><i style="width:${Math.round(100 * p.feitos / Math.max(n, 1))}%"></i></div></div>`).join('')
        : '<div class="muted">Nenhum irmão entrou ainda. Envie o convite com o código.</div>'}`;
  } catch (e) { const box = document.getElementById('progbox'); if (box) box.innerHTML = '<b>Quem está fazendo</b><div class="muted">Sem conexão para carregar o progresso.</div>'; }
}
function verDia(id, i) {
  const d = S.devs.find(x => x.id === id), x = d.dias[i];
  const url = BIBLIA.link(x.leitura);
  sheet(`Dia ${i + 1}`, `${x.tema ? `<h3 class="sec-title" style="margin-top:0">${esc(x.tema)}</h3>` : ''}
    ${x.leitura || x.versiculo ? `<div class="card" style="margin-bottom:10px"><div class="dlabel">Versículo</div>${x.versiculo ? `<div style="font-style:italic">“${esc(x.versiculo)}”</div>` : ''}<b>${esc(x.leitura)}</b>${url ? `<div style="margin-top:8px"><a class="btn sm light" href="${url}" target="_blank" rel="noopener">Ler na NVI →</a></div>` : ''}</div>` : ''}
    ${['reflexao', 'oracao', 'desafio'].filter(k => x[k]).map(k => `<div class="card" style="margin-bottom:10px"><div class="dlabel">${{ reflexao: 'Reflexão', oracao: 'Oração', desafio: 'Desafio' }[k]}</div><div class="dtext">${esc(x[k])}</div></div>`).join('')}
    <div class="btns"><button class="btn ghost" onclick="devTab.abrir('${id}')">← Voltar</button><button class="btn light" onclick="devTab.editar('${id}');setTimeout(()=>document.querySelectorAll('details.dia')[${i}]?.setAttribute('open',''),50)">Editar</button></div>`);
}
function avisar(id) {
  const d = S.devs.find(x => x.id === id);
  const txt = `📖 *${d.titulo}*\n${d.descricao ? d.descricao + '\n' : ''}\nComeça ${d.inicio === today() ? 'hoje' : 'em ' + fmt(d.inicio)}! São ${(d.dias || []).length} dias. Faça o seu e marque o check ✅\n\n${LINK}${S.acesso ? `\nCódigo: *${S.acesso}*` : ''}`;
  if (navigator.share) navigator.share({ text: txt }).catch(() => {}); else window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank');
}
async function arquivar(id) {
  const d = S.devs.find(x => x.id === id); d.ativo = d.ativo === false;
  await setDoc(doc(db, 'devocionais', id), { ativo: d.ativo }, { merge: true }); toast(d.ativo ? 'Reativado' : 'Arquivado'); abrir(id);
}
async function excluir(id) {
  const d = S.devs.find(x => x.id === id);
  if (!confirm(`Excluir “${d.titulo}”? Os irmãos deixam de ver este devocional.`)) return;
  await deleteDoc(doc(db, 'devocionais', id)); S.devs = S.devs.filter(x => x.id !== id); closeSheet(); toast('Devocional excluído');
}

window.devTab = {
  render: renderTab,
  async login() { try { await entrarGoogle(); } catch (e) { if (e.code !== 'auth/popup-closed-by-user') alert('Não foi possível entrar: ' + e.message); } },
  async sair() { await sair(); render(); },
  async recarregar() { S.erro = ''; await carregar(); render(); },
  codigo: definirCodigo, convite, membros: verMembros, removerMembro,
  novo, editar, abrir, verDia, avisar, arquivar, excluir, salvar, colar,
  set(k, v) { S.edit[k] = v; },
  setDia(i, k, v) { S.edit.dias[i][k] = v; if (k === 'tema') { const s = document.querySelectorAll('details.dia summary .grow')[i]; if (s) s.textContent = v || 'Sem tema'; } },
  addDia() { S.edit.dias.push(novoDia()); editor(S.edit.dias.length - 1); setTimeout(() => { const s = document.getElementById('sheet'); s.scrollTop = s.scrollHeight; }, 60); },
  delDia(i) { if (!confirm(`Remover o dia ${i + 1}?`)) return; S.edit.dias.splice(i, 1); if (!S.edit.dias.length) S.edit.dias.push(novoDia()); editor(); },
  _separar: separar,
  codigoAtual: () => S.acesso,
  noApp(nome) { if (S.lider !== true) return null; const n = x => (x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim().split(/\s+/).slice(0, 2).join(' ');
    return S.membros.some(m => n(m.nome) === n(nome)); },
  aviso, salvarAviso, avisarAviso, excluirAviso, info, salvarInfo, sincronizar,
};
repaint();
