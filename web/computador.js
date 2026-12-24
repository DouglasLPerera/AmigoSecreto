const $ = id => document.getElementById(id);
let E = null;              // último estado vindo do servidor
let iconeEscolhido = 0;
let selecionada = null;    // { lado: 1|2, id }
let animandoDado = false;
const pessoa = id => E.pessoas.find(p => p.id === id);
const espera = ms => new Promise(r => setTimeout(r, ms));

let ocupado = false;
async function agir(acao, corpo = {}) {
  if (ocupado) return false;
  ocupado = true;
  try {
    mostrar(await pedir(`/api/computador/${acao}`, corpo));
    return true;
  } catch (e) {
    avisar(e.message);
    return false;
  } finally { ocupado = false; }
}

function mostrar(novo) {
  const antes = E;
  if (JSON.stringify(antes) === JSON.stringify(novo)) return;
  E = novo;
  const mudou = antes?.fase !== E.fase;
  if (mudou) {
    document.querySelectorAll('[data-fase]').forEach(s => { s.hidden = s.dataset.fase !== E.fase; });
    $('recomecar').hidden = !['dado', 'mesa'].includes(E.fase);
    selecionada = null;
  }
  ({ cadastro, coleta, dado, mesa, fim })[E.fase](antes, mudou);
}

/* ---------- etapa 1 ---------- */
$('icones').innerHTML = ICONES.map((ic, i) =>
  `<label title="${ic.nome}"><input type="radio" name="icone" value="${i}" aria-label="${ic.nome}">${icone(i)}</label>`).join('');
$('icones').addEventListener('change', e => { iconeEscolhido = +e.target.value; previa(); });

function previa() {
  $('previa').style.setProperty('--cor', CORES[(E?.pessoas.length || 0) % CORES.length]);
  $('previa').innerHTML = icone(iconeEscolhido);
  $('icones').querySelectorAll('input')[iconeEscolhido].checked = true;
}

$('formNome').addEventListener('submit', async e => {
  e.preventDefault();
  if (await agir('adicionar', { nome: $('nome').value, icone: iconeEscolhido })) $('nome').value = '';
  $('nome').focus();
});

function cadastro(antes, mudou) {
  const conhecidos = new Set(mudou ? E.pessoas.map(p => p.id) : antes.pessoas.map(p => p.id));
  $('lista').innerHTML = E.pessoas.map(p => `
    <li class="${conhecidos.has(p.id) ? '' : 'chega'}">${disco(p)}<b>${esc(p.nome)}</b>
      <button class="tirar" data-id="${p.id}" aria-label="Remover ${esc(p.nome)}">&times;</button></li>`).join('');
  const n = E.pessoas.length, faltam = E.minimo - n;
  $('contagem').textContent = n === 0 ? 'A lista está vazia' : n === 1 ? '1 participante' : `${n} participantes`;
  $('irColeta').disabled = faltam > 0;
  $('irColeta').textContent = faltam > 0 ? `Adicione mais ${faltam}` : 'Abrir para os celulares';
  // Sugere um ícone que ainda não foi usado.
  const usados = new Set(E.pessoas.map(p => p.icone));
  const livre = ICONES.findIndex((_, i) => !usados.has(i));
  if (usados.has(iconeEscolhido) && livre >= 0) iconeEscolhido = livre;
  previa();
}
$('lista').addEventListener('click', e => {
  const b = e.target.closest('.tirar');
  if (b) agir('remover', { id: b.dataset.id });
});
$('irColeta').onclick = () => agir('coleta');

/* ---------- etapa 2 ---------- */
function coleta() {
  const redes = $('rede'), lista = E.enderecos;
  if (redes.dataset.lista !== lista.join()) {
    redes.dataset.lista = lista.join();
    redes.innerHTML = lista.map(u => `<option>${esc(u)}</option>`).join('');
    $('caixaRede').hidden = lista.length < 2;
    trocarRede();
  }
  const n = E.pessoas.length, ok = E.pessoas.filter(p => p.respondeu).length;
  const revisar = E.pessoas.filter(p => p.revisar);
  $('progresso').textContent = ok === n ? 'Todos responderam!' : `${ok} de ${n} responderam`;
  $('revisar').hidden = !revisar.length;
  $('revisar').textContent = 'Há respostas repetidas: a mesma pessoa foi marcada mais de uma vez. ' +
    `Confiram no celular: ${revisar.map(p => p.nome).join(', ')}.`;
  $('respostas').innerHTML = E.pessoas.map(p => {
    const texto = p.respondeu ? 'Respondeu' : p.revisar ? 'Conferir resposta' : p.entrou ? 'Escolhendo…' : 'Aguardando';
    return `<li class="${p.respondeu ? 'pronto' : 'espera'}">${disco(p)}<b>${esc(p.nome)}<small>${texto}</small></b>
      ${p.entrou ? `<button class="tirar" data-id="${p.id}" title="Apagar a resposta e liberar para outro celular" aria-label="Liberar ${esc(p.nome)}">&#8635;</button>` : ''}</li>`;
  }).join('');
  $('irDado').disabled = ok < n;
}
function trocarRede() {
  $('qr').src = `/qr.svg?url=${encodeURIComponent($('rede').value)}`;
  $('endereco').textContent = $('rede').value.replace('http://', '');
}
$('rede').onchange = trocarRede;
$('respostas').addEventListener('click', e => {
  const b = e.target.closest('.tirar');
  if (b) agir('liberar', { id: b.dataset.id });
});
$('irDado').onclick = () => agir('dado');
$('voltar').onclick = () => agir('voltar');

setInterval(async () => {
  if (ocupado || (E && E.fase !== 'coleta')) return;
  try {
    const novo = await pedir('/api/computador');
    if (!ocupado) mostrar(novo);
  } catch (e) { avisar(e.message); }
}, 1000);

/* ---------- etapa 3 A ---------- */
const PONTOS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
$('dado').innerHTML = [1, 2, 3, 4, 5, 6].map(n =>
  `<div class="face f${n}">${PONTOS[n].map(c => `<i style="grid-area:${Math.ceil(c / 3)}/${(c - 1) % 3 + 1}"></i>`).join('')}</div>`).join('');
const GIRO = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };

function dado(antes, mudou) {
  if (animandoDado) return;
  const rolou = E.ordem.length > 0;
  $('rolar').hidden = rolou;
  $('comecar').hidden = !rolou;
  $('tituloDado').textContent = rolou ? `${pessoa(E.ordem[0]).nome} começa!` : 'Um dado só decide a ordem de todos';
  $('ordem').innerHTML = E.ordem.map((id, i) =>
    `<li style="animation-delay:${mudou ? 0 : i * .16}s"><span>${i + 1}º</span>${disco(pessoa(id))}<b>${esc(pessoa(id).nome)}</b></li>`).join('');
}
$('rolar').onclick = async () => {
  animandoDado = true;
  $('rolar').disabled = true;
  const ok = await agir('rolar');
  if (ok) {
    const [x, y] = GIRO[1 + Math.floor(Math.random() * 6)];
    $('dado').style.transform = `rotateX(-20deg) rotateY(26deg) rotateX(${x + 1440}deg) rotateY(${y + 1080}deg)`;
    if (!poucoMovimento) {
      $('dado').parentElement.classList.add('rolando');
      await espera(2500);
      $('dado').parentElement.classList.remove('rolando');
    }
  }
  animandoDado = false;
  $('rolar').disabled = false;
  if (ok) dado(null, false);
};
$('comecar').onclick = () => agir('comecar');

/* ---------- etapa 3 B ---------- */
function mesa(antes, mudou) {
  const n = E.pessoas.length, id = E.ordem[E.vez], p = pessoa(id);
  const trocou = mudou || antes.vez !== E.vez || antes.rodada !== E.rodada;
  if (trocou) {
    selecionada = null;
    $('vezIcone').innerHTML = disco(p);
    $('vezNome').textContent = p.nome;
    $('rodada').textContent = `${E.rodada}ª rodada · vez de`;
    $('proximo').textContent = `Depois: ${pessoa(E.ordem[(E.vez + 1) % n]).nome}`;
    reanimar($('cartaoVez'), 'troca');
  }
  const sobram = E.maxJogadas - E.jogadas;
  $('lampadas').innerHTML = Array.from({ length: E.maxJogadas }, (_, i) => `<i class="${i < sobram ? 'acesa' : ''}"></i>`).join('') +
    `<span>${sobram === 0 ? 'Sem jogadas' : sobram === 1 ? 'Resta 1 jogada' : `Restam ${sobram} jogadas`}</span>`;
  $('lampadas').setAttribute('aria-label', `${sobram} de ${E.maxJogadas} jogadas restantes`);
  $('encerrar').textContent = E.jogadas ? 'Encerrar a vez' : 'Passar a vez';
  $('encerrar').classList.toggle('chama-atencao', sobram === 0);
  $('desfazer').disabled = E.jogadas === 0;

  $('acertos').innerHTML = E.acertos === null ? '?' : `${E.acertos}<span>/${n}</span>`;
  $('acertosNota').textContent = E.acertos === null ? 'Aparece quando todos jogarem uma vez' : 'Atualiza no fim de cada vez';
  if (!mudou && trocou && E.acertos !== null) reanimar($('acertos'), 'salta');

  if (mudou) {
    for (const lado of [1, 2]) {
      const el = $(`linha${lado}`);
      el.style.setProperty('--n', n);
      el.innerHTML = E.pessoas.map(q =>
        `<button class="carta" data-lado="${lado}" data-id="${q.id}">${disco(q)}<b>${esc(q.nome)}</b><i class="soquete"></i></button>`).join('');
    }
  }
  pintarCartas();
  requestAnimationFrame(desenharFios);
}
function reanimar(el, classe) {
  el.classList.remove(classe); void el.offsetWidth; el.classList.add(classe);
}
const carta = (lado, id) => $(`linha${lado}`).querySelector(`[data-id="${id}"]`);

function pintarCartas() {
  const de = Object.fromEntries(Object.entries(E.ligacoes).map(([a, b]) => [b, a]));
  document.querySelectorAll('.carta').forEach(c => {
    const { id } = c.dataset, lado = +c.dataset.lado;
    const dono = lado === 1 ? (E.ligacoes[id] ? id : null) : de[id];
    c.classList.toggle('ligada', !!dono);
    c.style.setProperty('--fio', dono ? cor(pessoa(dono)) : 'transparent');
    c.classList.toggle('escolhida', selecionada?.lado === lado && selecionada.id === id);
    c.classList.toggle('alvo', !!selecionada && selecionada.lado !== lado && selecionada.id !== id);
    c.classList.toggle('proibida', !!selecionada && selecionada.lado !== lado && selecionada.id === id);
    c.setAttribute('aria-pressed', selecionada?.lado === lado && selecionada.id === id);
    const par = lado === 1 ? E.ligacoes[id] : de[id];
    c.setAttribute('aria-label', `${pessoa(id).nome}, ${lado === 1 ? 'quem tirou' : 'amigo secreto'}, ${par ? `ligado a ${pessoa(par).nome}` : 'sem ligação'}`);
  });
}

function ponta(el) {
  const m = $('mesa').getBoundingClientRect(), r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2 - m.left, y: (el.dataset.lado === '1' ? r.bottom : r.top) - m.top };
}
function curva(a, b) {
  const d = (b.y - a.y) * .5;
  return `M${a.x} ${a.y}C${a.x} ${a.y + d} ${b.x} ${b.y - d} ${b.x} ${b.y}`;
}
const SVG = 'http://www.w3.org/2000/svg';
const criar = (nome, atr) => {
  const el = document.createElementNS(SVG, nome);
  for (const k in atr) el.setAttribute(k, atr[k]);
  return el;
};
// Cada ligação é um pisca-pisca com a cor de quem tirou.
function desenharFios() {
  if (E.fase !== 'mesa') return;
  const svg = $('fios');
  svg.replaceChildren();
  for (const [de, para] of Object.entries(E.ligacoes)) {
    const nova = E.inicio[de] !== para;
    const g = criar('g', { class: nova ? 'fio nova' : 'fio', 'data-de': de, 'data-para': para, style: `--fio:${cor(pessoa(de))}` });
    const caminho = criar('path', { d: curva(ponta(carta(1, de)), ponta(carta(2, para))) });
    g.append(caminho);
    svg.append(g);
    const total = caminho.getTotalLength(), qtd = Math.max(3, Math.round(total / 34));
    for (let i = 1; i < qtd; i++) {
      const pt = caminho.getPointAtLength(total * i / qtd);
      g.append(criar('circle', { cx: pt.x, cy: pt.y, r: nova ? 6 : 4.8, style: `animation-delay:${(i % 3) * .4}s` }));
    }
  }
}
addEventListener('resize', () => E && desenharFios());

function ligar(a, b) {
  const de = a.lado === 1 ? a.id : b.id, para = a.lado === 1 ? b.id : a.id;
  selecionada = null;
  pintarCartas();
  if (de === para) {
    [1, 2].forEach(l => reanimar(carta(l, de), 'treme'));
    return avisar('Ninguém tira a si mesmo.');
  }
  agir('ligar', { de, para });
}
const lerCarta = el => ({ lado: +el.dataset.lado, id: el.dataset.id });

// Clique numa carta e depois na outra…
$('mesa').addEventListener('click', e => {
  const el = e.target.closest('.carta');
  if (!el) { selecionada = null; return pintarCartas(); }
  const c = lerCarta(el);
  if (selecionada && selecionada.lado !== c.lado) return ligar(selecionada, c);
  selecionada = selecionada?.id === c.id ? null : c;
  pintarCartas();
});
// …ou arraste de uma até a outra.
let arrasto = null;
$('mesa').addEventListener('pointerdown', e => {
  const el = e.target.closest('.carta');
  if (el && e.button === 0) arrasto = { el, x: e.clientX, y: e.clientY, linha: null };
});
addEventListener('pointermove', e => {
  if (!arrasto) return;
  if (!arrasto.linha) {
    if (Math.hypot(e.clientX - arrasto.x, e.clientY - arrasto.y) < 10) return;
    selecionada = lerCarta(arrasto.el);
    pintarCartas();
    arrasto.linha = criar('path', { class: 'puxando' });
    $('fios').append(arrasto.linha);
  }
  const m = $('mesa').getBoundingClientRect(), p = ponta(arrasto.el);
  arrasto.linha.setAttribute('d', `M${p.x} ${p.y}L${e.clientX - m.left} ${e.clientY - m.top}`);
});
addEventListener('pointerup', e => {
  const a = arrasto;
  arrasto = null;
  if (!a?.linha) return;
  a.linha.remove();
  const alvo = document.elementFromPoint(e.clientX, e.clientY)?.closest('.carta');
  if (alvo === a.el) { selecionada = null; return; } // o clique seguinte seleciona
  if (alvo && alvo.dataset.lado !== a.el.dataset.lado) return ligar(lerCarta(a.el), lerCarta(alvo));
  selecionada = null;
  pintarCartas();
});
addEventListener('pointercancel', () => {
  arrasto?.linha?.remove();
  arrasto = null;
});
// Passar o mouse destaca o fio daquela carta.
$('mesa').addEventListener('pointerover', e => {
  const c = e.target.closest('.carta');
  const fios = [...document.querySelectorAll('.fio')];
  const meu = f => c && f.dataset[c.dataset.lado === '1' ? 'de' : 'para'] === c.dataset.id;
  const algum = fios.some(meu);
  fios.forEach(f => f.classList.toggle('apagado', algum && !meu(f)));
});
addEventListener('keydown', e => {
  if (e.key === 'Escape' && E?.fase === 'mesa') { selecionada = null; pintarCartas(); }
});
$('encerrar').onclick = () => agir('encerrar');
$('desfazer').onclick = () => agir('desfazer');

/* ---------- fim ---------- */
const combinacoes = n => n === 1 ? '1 combinação certa' : `${n} combinações certas`;
function fim() {
  const [primeiro] = E.ranking, p = pessoa(primeiro.id);
  $('campeao').innerHTML = `${disco(p)}<div><h1>${esc(p.nome)} venceu!</h1><p>Fechou a mesa com todas as combinações certas.</p></div>`;
  $('ranking').innerHTML = E.ranking.map((r, i) => `
    <li class="${r.lugar === 1 ? 'ouro' : ''}" style="animation-delay:${.3 + i * .12}s"><span>${r.lugar}º</span>${disco(pessoa(r.id))}
      <b>${esc(pessoa(r.id).nome)}<small>${combinacoes(r.certas)}</small></b></li>`).join('');
  $('pares').innerHTML = E.pessoas.map(q => {
    const a = pessoa(E.ligacoes[q.id]);
    return `<li>${disco(q)}<b>${esc(q.nome)}</b><em>tirou</em>${disco(a)}<b>${esc(a.nome)}</b></li>`;
  }).join('');
  confete();
}
$('denovo').onclick = () => agir('reiniciar', { manter: true });
$('zerar').onclick = () => agir('reiniciar', { manter: false });
$('recomecar').onclick = () => { $('confirmar').returnValue = ''; $('confirmar').showModal(); };
$('confirmar').addEventListener('close', () => {
  if ($('confirmar').returnValue === 'sim') agir('reiniciar', { manter: true });
});

function confete() {
  if (poucoMovimento) return;
  const tela = $('confete'), ctx = tela.getContext('2d');
  tela.width = innerWidth; tela.height = innerHeight;
  const ps = Array.from({ length: 180 }, () => ({
    x: Math.random() * tela.width, y: -Math.random() * tela.height, v: 160 + Math.random() * 200,
    c: CORES[Math.floor(Math.random() * CORES.length)], g: Math.random() * 7, t: 5 + Math.random() * 7,
  }));
  const inicio = performance.now();
  let antes = inicio;
  requestAnimationFrame(function quadro(t) {
    const dt = Math.min(.05, (t - antes) / 1000); antes = t;
    ctx.clearRect(0, 0, tela.width, tela.height);
    if (t - inicio > 8000) return;
    for (const p of ps) {
      p.y += p.v * dt; p.g += dt * 5;
      ctx.save();
      ctx.translate(p.x + Math.sin(p.g) * 18, p.y); ctx.rotate(p.g);
      ctx.fillStyle = p.c; ctx.fillRect(-p.t / 2, -p.t / 4, p.t, p.t / 2);
      ctx.restore();
    }
    requestAnimationFrame(quadro);
  });
}

nevar($('neve'), 70);
pedir('/api/computador').then(mostrar).catch(e => avisar(e.message));
