/* Bíblia: nomes dos livros, links para a NVI (YouVersion) e versículo do dia.
   O texto da NVI tem direitos autorais (Biblica), por isso o app mostra a referência
   e abre o texto oficial na NVI com um toque. */
(function(){
  // [código YouVersion, nome, apelidos...]
  const LIVROS = [
    ['GEN','Gênesis','gn','gen','genesis'],['EXO','Êxodo','ex','exo','exodo'],['LEV','Levítico','lv','lev','levitico'],
    ['NUM','Números','nm','num','numeros'],['DEU','Deuteronômio','dt','deut','deuteronomio'],['JOS','Josué','js','jos','josue'],
    ['JDG','Juízes','jz','jui','juizes'],['RUT','Rute','rt','rute'],['1SA','1 Samuel','1sm','1sam','1samuel'],['2SA','2 Samuel','2sm','2sam','2samuel'],
    ['1KI','1 Reis','1rs','1re','1reis'],['2KI','2 Reis','2rs','2re','2reis'],['1CH','1 Crônicas','1cr','1cro','1cronicas'],['2CH','2 Crônicas','2cr','2cro','2cronicas'],
    ['EZR','Esdras','ed','esd','esdras'],['NEH','Neemias','ne','nee','neemias'],['EST','Ester','et','est','ester'],['JOB','Jó','jó','job'],
    ['PSA','Salmos','sl','sal','salmo','salmos'],['PRO','Provérbios','pv','prov','proverbios'],['ECC','Eclesiastes','ec','ecl','eclesiastes'],
    ['SNG','Cânticos','ct','cant','canticos','cantares','cantico'],['ISA','Isaías','is','isa','isaias'],['JER','Jeremias','jr','jer','jeremias'],
    ['LAM','Lamentações','lm','lam','lamentacoes'],['EZK','Ezequiel','ez','eze','ezequiel'],['DAN','Daniel','dn','dan','daniel'],
    ['HOS','Oseias','os','ose','oseias'],['JOL','Joel','jl','joel'],['AMO','Amós','am','amos'],['OBA','Obadias','ob','obd','obadias'],
    ['JON','Jonas','jn','jon','jonas'],['MIC','Miqueias','mq','miq','miqueias'],['NAM','Naum','na','naum'],['HAB','Habacuque','hc','hab','habacuque'],
    ['ZEP','Sofonias','sf','sof','sofonias'],['HAG','Ageu','ag','ageu'],['ZEC','Zacarias','zc','zac','zacarias'],['MAL','Malaquias','ml','mal','malaquias'],
    ['MAT','Mateus','mt','mat','mateus'],['MRK','Marcos','mc','mar','marcos'],['LUK','Lucas','lc','luc','lucas'],['JHN','João','jo','joa','joao'],
    ['ACT','Atos','at','atos'],['ROM','Romanos','rm','rom','romanos'],['1CO','1 Coríntios','1co','1cor','1corintios'],['2CO','2 Coríntios','2co','2cor','2corintios'],
    ['GAL','Gálatas','gl','gal','galatas'],['EPH','Efésios','ef','efe','efesios'],['PHP','Filipenses','fp','fl','fil','filipenses'],
    ['COL','Colossenses','cl','col','colossenses'],['1TH','1 Tessalonicenses','1ts','1tes','1tessalonicenses'],['2TH','2 Tessalonicenses','2ts','2tes','2tessalonicenses'],
    ['1TI','1 Timóteo','1tm','1tim','1timoteo'],['2TI','2 Timóteo','2tm','2tim','2timoteo'],['TIT','Tito','tt','tit','tito'],['PHM','Filemom','fm','flm','filemom','filemon'],
    ['HEB','Hebreus','hb','heb','hebreus'],['JAS','Tiago','tg','tia','tiago'],['1PE','1 Pedro','1pe','1ped','1pedro'],['2PE','2 Pedro','2pe','2ped','2pedro'],
    ['1JN','1 João','1jo','1joa','1joao'],['2JN','2 João','2jo','2joa','2joao'],['3JN','3 João','3jo','3joa','3joao'],['JUD','Judas','jd','jud','judas'],
    ['REV','Apocalipse','ap','apo','apocalipse'],
  ];
  const semAcento = s => s.normalize('NFD').replace(/[̀-ͯ]/g,'');
  const MAPA = {};
  LIVROS.forEach(([c,n,...al]) => { [n, ...al].forEach(a => { MAPA[a.toLowerCase().replace(/\s+/g,'')] = c; MAPA[semAcento(a.toLowerCase()).replace(/\s+/g,'')] = c; }); });
  MAPA['jo'] = 'JHN'; MAPA['jó'] = 'JOB';
  const NOME = Object.fromEntries(LIVROS.map(l=>[l[0], l[1]]));

  /* "João 3:16-18", "Jo 3.16", "1 Co 13", "Salmo 23" → {code, cap, v1, v2} */
  function ler(ref){
    if(!ref) return null;
    const m = String(ref).trim().match(/^([1-3])?\s*[ºª°]?\s*([A-Za-zÀ-ÿ]+)\.?\s*(\d+)(?:\s*[:.,]\s*(\d+)(?:\s*[-–]\s*(\d+))?)?/);
    if(!m) return null;
    const raw = ((m[1]||'') + m[2]).toLowerCase();
    const code = MAPA[raw] || MAPA[semAcento(raw)];
    if(!code) return null;
    return {code, cap:+m[3], v1:m[4]?+m[4]:null, v2:m[5]?+m[5]:null};
  }
  function texto(r){ return r ? `${NOME[r.code]} ${r.cap}${r.v1?':'+r.v1:''}${r.v2?'-'+r.v2:''}` : ''; }
  function link(r){
    if(typeof r === 'string') r = ler(r);
    if(!r) return '';
    return `https://www.bible.com/pt/bible/129/${r.code}.${r.cap}${r.v1?'.'+r.v1+(r.v2?'-'+r.v2:''):''}.NVI`;
  }

  /* Versículos do dia: referência | tema curto (os temas são do app, não da NVI) */
  const DIA = `Js 1:9|Coragem: Deus está com você
Is 41:10|Não tema, Ele te sustenta
2Co 5:17|Nova criatura em Cristo
Lm 3:22-23|Misericórdias que se renovam
Fp 4:13|Força que vem de Cristo
Pv 3:5-6|Confie de todo o coração
Sl 23:1-3|O Senhor é o meu pastor
Jr 29:11|Planos de paz e de futuro
Rm 8:28|Tudo coopera para o bem
Mt 11:28-30|Descanso para o cansado
Sl 46:1|Refúgio e fortaleza
Is 40:31|Forças renovadas
1Co 16:13-14|Firmes na fé, com coragem
Ef 6:10-11|Fortaleçam-se no Senhor
Mq 6:8|O que o Senhor pede de você
Sl 51:10|Um coração puro
Pv 27:17|Ferro afia ferro
Ec 4:9-10|Melhor são dois do que um
Hb 10:24-25|Não deixemos de nos reunir
Tg 1:5|Peça sabedoria
Tg 1:19-20|Pronto para ouvir
Tg 5:16|Orem uns pelos outros
1Jo 1:9|Ele é fiel para perdoar
Rm 12:2|Uma mente renovada
Rm 5:8|A maior prova de amor
Rm 6:23|O dom gratuito de Deus
Rm 10:9|Confessar e crer
Rm 15:13|O Deus da esperança
Gl 2:20|Cristo vive em mim
Gl 6:9|Não desanime de fazer o bem
Ef 2:8-9|Salvos pela graça
Ef 4:32|Perdoem como foram perdoados
Ef 5:25|Maridos, amem suas esposas
Fp 4:6-7|A paz que excede o entendimento
Fp 1:6|Ele vai completar a obra
Fp 3:13-14|Prossiga para o alvo
Cl 3:23|Trabalhe como para o Senhor
Cl 3:13|Suportem-se e perdoem-se
1Ts 5:16-18|Alegria, oração e gratidão
2Tm 1:7|Espírito de poder, amor e equilíbrio
2Tm 3:16-17|Toda a Escritura é útil
Hb 4:12|A Palavra é viva
Hb 4:16|Aproxime-se do trono da graça
Hb 11:1|O que é a fé
Hb 12:1-2|Olhos fixos em Jesus
Hb 13:5|Nunca te deixarei
1Pe 5:7|Lance sobre Ele a ansiedade
1Pe 5:8-9|Esteja alerta e firme
2Pe 3:9|A paciência de Deus
1Jo 4:18|O amor lança fora o medo
1Jo 4:19|Ele nos amou primeiro
Ap 3:20|Jesus está à porta
Ap 21:5|Todas as coisas novas
Jo 3:16|Deus amou o mundo
Jo 8:36|Verdadeiramente livres
Jo 10:10|Vida em abundância
Jo 14:6|O caminho, a verdade e a vida
Jo 14:27|A paz que Jesus dá
Jo 15:5|Permaneça na videira
Jo 16:33|Ele venceu o mundo
Jo 13:34-35|Amem-se uns aos outros
Mt 5:14-16|Vocês são a luz do mundo
Mt 6:33|Busque primeiro o Reino
Mt 6:34|Um dia de cada vez
Mt 7:7|Peça, busque, bata
Mt 7:24-25|A casa sobre a rocha
Mt 18:20|Onde dois ou três se reúnem
Mt 28:19-20|Façam discípulos
Mt 22:37-39|O grande mandamento
Mc 10:45|Ele veio para servir
Mc 9:23|Tudo é possível ao que crê
Lc 15:20|O Pai correu ao encontro
Lc 9:23|Negue-se e siga-o
Lc 1:37|Nada é impossível para Deus
At 1:8|Poder para testemunhar
At 2:42|Perseverando juntos
At 3:19|Tempos de refrigério
Sl 1:1-3|Como árvore plantada
Sl 16:11|Alegria na presença de Deus
Sl 18:2|O Senhor é a minha rocha
Sl 19:14|Palavras e pensamentos agradáveis
Sl 27:1|O Senhor é a minha luz
Sl 30:5|A alegria vem pela manhã
Sl 32:8|Ele vai te instruir
Sl 34:18|Perto dos que têm o coração partido
Sl 37:4-5|Entregue o seu caminho
Sl 40:1-3|Um cântico novo
Sl 42:11|Espere em Deus
Sl 55:22|Ele te sustenta
Sl 62:1-2|Descanso somente em Deus
Sl 73:26|Deus é a minha porção
Sl 84:11|Sol e escudo
Sl 90:12|Aprender a contar os dias
Sl 91:1-2|Abrigo do Altíssimo
Sl 103:2-4|Não esqueça os benefícios
Sl 103:12|Pecados afastados para longe
Sl 118:24|Este é o dia que o Senhor fez
Sl 119:105|Lâmpada para os pés
Sl 121:1-2|De onde vem o meu socorro
Sl 127:1|Se o Senhor não edificar
Sl 133:1|Irmãos vivendo em união
Sl 139:23-24|Sonda o meu coração
Sl 145:18|Perto dos que clamam
Sl 147:3|Ele cura os feridos
Pv 4:23|Guarde o seu coração
Pv 16:3|Consagre os seus planos
Pv 16:9|O Senhor dirige os passos
Pv 18:10|O nome do Senhor é torre forte
Pv 22:6|Ensine a criança no caminho
Pv 24:16|O justo se levanta
Pv 28:13|Confessar e abandonar
Is 26:3|Paz para quem confia
Is 43:18-19|Deus faz algo novo
Is 53:5|Pelas suas feridas fomos curados
Is 55:8-9|Os caminhos de Deus são mais altos
Is 54:10|Um amor que não se abala
Jr 17:7-8|Quem confia floresce
Jr 33:3|Clame, e Ele responde
Ez 36:26|Um coração novo
Jl 2:25|Deus restitui os anos
Na 1:7|O Senhor é bom
Hc 3:17-18|Alegria apesar de tudo
Sf 3:17|Deus se alegra em você
Zc 4:6|Pelo Espírito de Deus
Dt 31:6|Seja forte e corajoso
Dt 31:8|Ele vai adiante de você
Js 24:15|Eu e a minha casa
1Sm 16:7|Deus vê o coração
2Cr 7:14|Se o meu povo se humilhar
Ne 8:10|A alegria do Senhor é a nossa força
Gn 50:20|Deus transforma o mal em bem
Ex 14:14|O Senhor lutará por você
Nm 6:24-26|A bênção do Senhor
Rm 8:1|Nenhuma condenação
Rm 8:31|Se Deus é por nós
Rm 8:38-39|Nada nos separa do amor de Deus
Rm 12:12|Alegres na esperança
1Co 10:13|Há saída na tentação
1Co 13:4-7|O amor é paciente
1Co 15:58|Seu trabalho não é em vão
2Co 4:16-18|Renovados dia após dia
2Co 12:9|A graça de Deus basta
Gl 5:22-23|O fruto do Espírito
Gl 6:2|Levem os fardos uns dos outros
Ef 3:20|Infinitamente mais
Ef 4:2-3|Humildade e unidade
Fp 2:3-4|Pense também nos outros
Fp 4:8|Pense no que é bom
Fp 4:19|Deus vai suprir
Cl 3:2|Pense nas coisas do alto
1Tm 4:12|Seja exemplo
2Tm 2:22|Fuja e busque a justiça
Tt 2:7-8|Exemplo em boas obras
Tg 4:7-8|Resista e aproxime-se de Deus
Tg 1:2-4|A provação gera perseverança
1Pe 2:9|Povo escolhido de Deus
1Jo 3:18|Amor em ação
1Jo 5:14|Confiança na oração
Hb 3:13|Encorajem-se todos os dias
Sl 37:23-24|Deus firma os passos
Is 30:21|Este é o caminho, ande nele`.split('\n').map(l=>{ const [r,t]=l.split('|'); return {ref:r, tema:t}; });

  function doDia(data){
    const d = data || new Date();
    const n = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026,0,1)) / 864e5);
    const v = DIA[((n % DIA.length) + DIA.length) % DIA.length];
    const r = ler(v.ref);
    return {ref:texto(r), tema:v.tema, url:link(r)};
  }

  window.BIBLIA = {ler, texto, link, doDia, total:DIA.length};
})();
