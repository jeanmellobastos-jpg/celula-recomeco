/* Relatórios mensais: usados pelo líder (uma célula) e pelo pastor (todas). Funções puras + HTML. */
(function () {
  const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const pad = n => String(n).padStart(2, '0');
  const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = s => s ? s.split('-').reverse().join('/') : '';
  const num = v => Number(String(v || '0').replace(/[^\d,.-]/g, '').replace(',', '.')) || 0;
  const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const mesAtual = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
  const nomeMes = m => { const [y, mm] = m.split('-'); return `${MES[+mm - 1]} de ${y}`; };

  // números de uma reunião: usa o check (se feito) ou conta pela chamada
  function numeros(enc, membros) {
    const pess = id => membros.find(m => m.id === id);
    const pres = (enc.presentes || []).map(pess).filter(Boolean);
    const visCh = pres.filter(p => p.tipo === 'visitante' || p.primeiraVisita === enc.data).length;
    const memCh = pres.length - visCh;
    const ok = enc.concluida;
    return { membros: ok && enc.qtdMembros !== undefined && enc.qtdMembros !== '' ? Number(enc.qtdMembros) : memCh,
      visitantes: ok && enc.qtdVisitantes !== undefined && enc.qtdVisitantes !== '' ? Number(enc.qtdVisitantes) : visCh,
      decisoes: enc.decisoes || [] };
  }
  // quantas reuniões deveriam ter acontecido no mês (dia da semana da célula, até hoje)
  function previstas(cfg, mes) {
    const [y, m] = mes.split('-').map(Number), dia = Number(cfg.dia ?? 4), hoje = new Date();
    let n = 0;
    for (let d = new Date(y, m - 1, 1); d.getMonth() === m - 1; d.setDate(d.getDate() + 1)) if (d.getDay() === dia && d <= hoje) n++;
    return n;
  }

  function resumo(cfg, membros, encontros, mes) {
    const encs = encontros.filter(x => (x.data || '').startsWith(mes)).sort((a, b) => a.data.localeCompare(b.data));
    const linhas = encs.map(x => ({ ...numeros(x, membros), data: x.data, tema: x.tema || '', concluida: !!x.concluida, oferta: num(x.oferta) }));
    const soma = k => linhas.reduce((s, l) => s + l[k], 0);
    const ativos = membros.filter(m => m.ativo !== false && m.tipo !== 'visitante');
    const decisoes = linhas.flatMap(l => l.decisoes.map(d => ({ ...d, data: l.data })));
    const n = linhas.length;
    return {
      mes, nome: cfg.nome || 'Célula', lider: cfg.lider || '', reunioes: n, previstas: Math.max(previstas(cfg, mes), n), checks: linhas.filter(l => l.concluida).length,
      membrosAtivos: ativos.length, novos: ativos.filter(m => (m.desde || '').startsWith(mes)).length,
      totalMembros: soma('membros'), totalVisitantes: soma('visitantes'),
      mediaMembros: n ? Math.round(soma('membros') / n * 10) / 10 : 0, mediaTotal: n ? Math.round((soma('membros') + soma('visitantes')) / n * 10) / 10 : 0,
      decisoes, oferta: soma('oferta'), linhas,
    };
  }

  function texto(r, igreja) {
    const L = [`*RELATÓRIO MENSAL · ${r.nome.toUpperCase()}*`, `${igreja} · ${nomeMes(r.mes)}`, ''];
    if (r.lider) L.push(`👤 Líder: ${r.lider}`);
    L.push(`📅 Reuniões: ${r.reunioes} de ${r.previstas} previstas`);
    L.push(`👥 Membros ativos: ${r.membrosAtivos}${r.novos ? ` (+${r.novos} novos)` : ''}`);
    L.push(`📊 Média por reunião: ${r.mediaMembros} membros · ${r.mediaTotal} no total`);
    L.push(`🆕 Visitantes no mês: ${r.totalVisitantes}`);
    L.push(`🙌 Decisões por Jesus: ${r.decisoes.length}`);
    if (r.oferta) L.push(`💰 Ofertas: ${brl(r.oferta)}`);
    if (r.linhas.length) { L.push('', '*Reuniões:*'); r.linhas.forEach(l => L.push(`• ${fmt(l.data).slice(0, 5)} — ${l.membros} membros, ${l.visitantes} visitantes${l.decisoes.length ? `, ${l.decisoes.length} decisão(ões)` : ''}`)); }
    if (r.decisoes.length) { L.push('', '*Aceitaram Jesus:*'); r.decisoes.forEach(d => L.push(`• ${d.nome}${d.tel ? ' · ' + d.tel : ''} (${fmt(d.data).slice(0, 5)})`)); }
    return L.join('\n');
  }

  function textoGeral(lista, igreja, mes) {
    const t = somaGeral(lista);
    const L = [`*RELATÓRIO GERAL DAS CÉLULAS*`, `${igreja} · ${nomeMes(mes)}`, '',
      `🏠 Células: ${lista.length}`, `📅 Reuniões: ${t.reunioes} de ${t.previstas} previstas`, `👥 Membros ativos: ${t.membrosAtivos}`,
      `📊 Média de presença: ${t.mediaTotal} pessoas por reunião`, `🆕 Visitantes: ${t.totalVisitantes}`, `🙌 Decisões por Jesus: ${t.decisoes}`];
    if (t.oferta) L.push(`💰 Ofertas: ${brl(t.oferta)}`);
    L.push('', '*Por célula:*');
    lista.forEach(r => L.push(`• *${r.nome}*${r.lider ? ' (' + r.lider + ')' : ''}: ${r.reunioes}/${r.previstas} reuniões, média ${r.mediaTotal}, ${r.totalVisitantes} visit., ${r.decisoes.length} decisões`));
    const decs = lista.flatMap(r => r.decisoes.map(d => ({ ...d, cel: r.nome })));
    if (decs.length) { L.push('', '*Aceitaram Jesus:*'); decs.forEach(d => L.push(`• ${d.nome}${d.tel ? ' · ' + d.tel : ''} — ${d.cel}`)); }
    return L.join('\n');
  }
  function somaGeral(lista) {
    const s = k => lista.reduce((a, r) => a + r[k], 0);
    const reun = s('reunioes');
    return { reunioes: reun, previstas: s('previstas'), membrosAtivos: s('membrosAtivos'), totalVisitantes: s('totalVisitantes'),
      decisoes: lista.reduce((a, r) => a + r.decisoes.length, 0), oferta: s('oferta'),
      mediaTotal: reun ? Math.round((s('totalMembros') + s('totalVisitantes')) / reun * 10) / 10 : 0 };
  }

  const stat = (n, l) => `<div class="card stat"><div class="n">${n}</div><div class="l">${l}</div></div>`;
  function html(r) {
    return `<div class="stats">
      ${stat(`${r.reunioes}<small>/${r.previstas}</small>`, 'reuniões realizadas / previstas')}
      ${stat(r.mediaTotal, 'média de pessoas por reunião')}
      ${stat(r.totalVisitantes, 'visitantes no mês')}
      ${stat(r.decisoes.length, 'decisões por Jesus')}
    </div>
    <div class="card stack" style="margin-top:10px">
      <div class="row"><span class="grow">Membros ativos</span><b>${r.membrosAtivos}${r.novos ? ` <span class="badge ok">+${r.novos}</span>` : ''}</b></div>
      <div class="row"><span class="grow">Média de membros por reunião</span><b>${r.mediaMembros}</b></div>
      ${r.oferta ? `<div class="row"><span class="grow">Ofertas</span><b>${brl(r.oferta)}</b></div>` : ''}
    </div>
    <h3 class="sec-title">Reuniões</h3>
    ${r.linhas.length ? `<div class="card" style="padding:4px 14px"><table class="tab"><tr><th>Data</th><th>Memb.</th><th>Visit.</th><th>Dec.</th><th></th></tr>
      ${r.linhas.map(l => `<tr><td>${fmt(l.data).slice(0, 5)}</td><td>${l.membros}</td><td>${l.visitantes}</td><td>${l.decisoes.length || ''}</td><td>${l.concluida ? '✅' : '<span class="tiny">sem check</span>'}</td></tr>`).join('')}</table></div>`
      : '<div class="card empty">Nenhuma reunião registrada neste mês.</div>'}
    ${r.decisoes.length ? `<h3 class="sec-title">Aceitaram Jesus 🙌</h3><div class="card stack">${r.decisoes.map(d => `<div class="row"><b class="grow">${e(d.nome)}</b><span class="tiny">${e(d.tel || '')} · ${fmt(d.data).slice(0, 5)}</span></div>`).join('')}</div>` : ''}`;
  }

  function htmlGeral(lista) {
    const t = somaGeral(lista);
    const decs = lista.flatMap(r => r.decisoes.map(d => ({ ...d, cel: r.nome })));
    return `<div class="stats">
      ${stat(`${t.reunioes}<small>/${t.previstas}</small>`, 'reuniões realizadas / previstas')}
      ${stat(t.mediaTotal, 'média de pessoas por reunião')}
      ${stat(t.totalVisitantes, 'visitantes no mês')}
      ${stat(t.decisoes, 'decisões por Jesus')}
    </div>
    <div class="card stack" style="margin-top:10px">
      <div class="row"><span class="grow">Células</span><b>${lista.length}</b></div>
      <div class="row"><span class="grow">Membros ativos (todas)</span><b>${t.membrosAtivos}</b></div>
      ${t.oferta ? `<div class="row"><span class="grow">Ofertas</span><b>${brl(t.oferta)}</b></div>` : ''}
    </div>
    <h3 class="sec-title">Por célula</h3>
    <div class="card" style="padding:4px 14px;overflow-x:auto"><table class="tab"><tr><th>Célula</th><th>Reun.</th><th>Média</th><th>Visit.</th><th>Dec.</th></tr>
      ${lista.map(r => `<tr><td><b>${e(r.nome)}</b><div class="tiny">${e(r.lider)}</div></td><td>${r.reunioes}/${r.previstas}</td><td>${r.mediaTotal}</td><td>${r.totalVisitantes}</td><td>${r.decisoes.length || ''}</td></tr>`).join('')}</table></div>
    ${decs.length ? `<h3 class="sec-title">Aceitaram Jesus 🙌</h3><div class="card stack">${decs.map(d => `<div><div class="row"><b class="grow">${e(d.nome)}</b><span class="tiny">${fmt(d.data).slice(0, 5)}</span></div><div class="tiny">${e(d.tel || 'sem telefone')} · ${e(d.cel)}</div></div>`).join('')}</div>` : ''}`;
  }

  // abre a janela de impressão (o celular permite "Salvar como PDF")
  function imprimir(titulo, corpo) {
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
    document.body.appendChild(f);
    const css = [...document.styleSheets].map(s => { try { return [...s.cssRules].map(r => r.cssText).join('\n'); } catch (x) { return ''; } }).join('\n');
    f.contentDocument.write(`<!doctype html><html><head><meta charset="utf-8"><title>${e(titulo)}</title><style>${css}
      body{padding:20px;background:#fff}.card{box-shadow:none}.sec-title{margin-top:18px}</style></head><body><h1 class="sec-title" style="font-size:30px">${e(titulo)}</h1>${corpo}</body></html>`);
    f.contentDocument.close();
    setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 2000); }, 300);
  }

  window.REL = { resumo, texto, textoGeral, html, htmlGeral, imprimir, mesAtual, nomeMes, numeros, somaGeral };
})();
