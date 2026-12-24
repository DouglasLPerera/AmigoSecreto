const tela = document.getElementById('tela');
let E = null, eu = null, alvo = null, passo = 'quem', ultimo = '', enviando = false;

let token;
try { token = localStorage.getItem('amigo-secreto'); } catch { /* navegação privada */ }
if (!token) {
  // crypto.randomUUID só existe em https; getRandomValues funciona no Wi-Fi local.
  token = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  try { localStorage.setItem('amigo-secreto', token); } catch { /* vale só para esta visita */ }
}
const pessoa = id => E.pessoas.find(p => p.id === id);

async function agir(acao, corpo) {
  if (enviando) return false;
  enviando = true;
  try {
    E = await pedir(`/api/celular/${acao}`, { token, ...corpo });
    return true;
  } catch (e) { avisar(e.message); return false; }
  finally { enviando = false; }
}

function receber(novo) {
  const antes = E;
  E = novo;
  if (E.fase === 'coleta') {
    const p = eu && pessoa(eu);
    // O computador liberou este nome ou a partida recomeçou.
    if (eu && (!p || !p.minha)) { eu = alvo = null; passo = 'quem'; }
    else if (p && passo === 'enviado' && !p.respondeu) { alvo = null; passo = 'tirou'; }
    // Página recarregada: volta para onde estava.
    if (!antes && !eu) {
      const minha = E.pessoas.find(q => q.minha && !q.respondeu) || E.pessoas.find(q => q.minha);
      if (minha) { eu = minha.id; passo = minha.respondeu ? 'enviado' : 'tirou'; }
    }
  } else { eu = alvo = null; passo = 'quem'; }
  desenhar();
}

const grade = (pessoas, marcada) => `<div class="grade">${pessoas.map(p =>
  `<button class="opcao" data-id="${p.id}" aria-pressed="${p.id === marcada}" ${p.ocupado || (passo === 'quem' && p.respondeu) ? 'disabled' : ''}>
    ${disco(p)}<b>${esc(p.nome)}</b>${passo === 'quem' && (p.ocupado || p.respondeu) ? '<small>Já entrou</small>' : ''}</button>`).join('')}</div>`;

function desenhar() {
  let html;
  const p = eu && pessoa(eu);
  if (E.fase === 'cadastro') {
    html = `<div class="meio">${icone(1)}<h1>Quase lá</h1><p>A lista de participantes está sendo montada no computador. Esta tela abre sozinha.</p></div>`;
  } else if (E.fase === 'coleta' && passo === 'quem') {
    html = `<h1>Quem é você?</h1>${grade(E.pessoas)}`;
  } else if (E.fase === 'coleta' && passo === 'tirou') {
    html = `<h1>${esc(p.nome)}, quem você tirou?</h1>
      ${p.revisar ? '<p class="alerta">Outra pessoa marcou o mesmo amigo secreto que você. Confira seu papelzinho e responda de novo.</p>' : '<p>Só você vê esta tela. Esconda dos curiosos!</p>'}
      ${grade(E.pessoas.filter(q => q.id !== eu).map(q => ({ ...q, ocupado: false })), alvo)}
      <div class="rodape"><button id="enviar" class="principal largo" ${alvo ? '' : 'disabled'}>${alvo ? `Tirei ${esc(pessoa(alvo).nome)}` : 'Escolha uma pessoa'}</button>
      <button id="naoSou" class="leve">Não sou ${esc(p.nome)}</button></div>`;
  } else if (E.fase === 'coleta') {
    html = `<div class="meio">${icone(6)}<h1>Segredo guardado, ${esc(p.nome)}!</h1><p>Agora é com o computador. O jogo começa quando todos responderem.</p>
      <button id="corrigir" class="leve">Corrigir minha resposta</button>
      <button id="outro" class="leve">Responder por outra pessoa neste celular</button></div>`;
  } else if (E.fase === 'dado') {
    html = `<div class="meio">${icone(8)}<h1>Todos responderam!</h1><p>Olhe para o computador: o dado vai decidir a ordem.</p></div>`;
  } else if (E.fase === 'mesa') {
    const v = pessoa(E.vez);
    html = `<div class="meio">${disco(v)}<h1>${v.minha ? `${esc(v.nome)}, é a sua vez!` : `Vez de ${esc(v.nome)}`}</h1><p>As jogadas são feitas na mesa, no computador.</p></div>`;
  } else {
    html = `<h1>${esc(pessoa(E.ranking[0].id).nome)} venceu!</h1><ol id="ranking">${E.ranking.map(r =>
      `<li class="${r.lugar === 1 ? 'ouro' : ''}"><span>${r.lugar}º</span>${disco(pessoa(r.id))}<b>${esc(pessoa(r.id).nome)}<small>${r.certas === 1 ? '1 combinação certa' : `${r.certas} combinações certas`}</small></b></li>`).join('')}</ol>`;
  }
  if (html !== ultimo) { tela.innerHTML = html; ultimo = html; }
}

tela.addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.classList.contains('opcao')) {
    if (passo === 'tirou') { alvo = b.dataset.id; return desenhar(); }
    const id = b.dataset.id;
    if (await agir('identificar', { id })) { eu = id; alvo = null; passo = 'tirou'; scrollTo(0, 0); }
  } else if (b.id === 'enviar') {
    if (await agir('responder', { id: eu, alvo })) {
      // Se a resposta veio repetida, o servidor já devolveu para conferir.
      passo = pessoa(eu).respondeu ? 'enviado' : 'tirou';
      alvo = null;
      scrollTo(0, 0);
    }
  } else if (b.id === 'naoSou') {
    if (await agir('desistir', { id: eu })) { eu = alvo = null; passo = 'quem'; }
  } else if (b.id === 'corrigir') { alvo = null; passo = 'tirou'; }
  else if (b.id === 'outro') { eu = alvo = null; passo = 'quem'; }
  desenhar();
});

async function atualizar() {
  if (enviando) return;
  try {
    const novo = await pedir(`/api/celular?token=${token}`);
    if (!enviando) receber(novo);
  } catch (e) { avisar(e.message); }
}
nevar(document.getElementById('neve'), 30);
atualizar();
setInterval(atualizar, 1500);
