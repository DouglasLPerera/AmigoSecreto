// Ícones animados e utilidades usadas nas duas telas.
const CORES = ['#FFD23F', '#FF6B6B', '#5CC8FF', '#FF9BD2', '#FF9F43', '#B79CFF', '#C3D0DC',
  '#6FF0A8', '#3FE0D0', '#E3B27C', '#C6F04D', '#8FA8FF', '#FFB9AC', '#DE7BFF', '#9FE8FF',
  '#FFE99A', '#FF7FB0', '#A6D8A0', '#D8C4FF', '#FFC46B'];

const olhos = (a, b, y, r = 3.4, cor = '#22201d') =>
  `<g class="pisca" fill="${cor}"><circle cx="${a}" cy="${y}" r="${r}"/><circle cx="${b}" cy="${y}" r="${r}"/></g>`;
const sorriso = (x, y, l = 7, cor = '#22201d') =>
  `<path d="M${x - l} ${y}q${l} ${l} ${l * 2} 0" fill="none" stroke="${cor}" stroke-width="2.6" stroke-linecap="round"/>`;
const bochechas = (a, b, y) =>
  `<g fill="#ff8b80" opacity=".55"><circle cx="${a}" cy="${y}" r="4.5"/><circle cx="${b}" cy="${y}" r="4.5"/></g>`;

const ICONES = [
  { nome: 'Papai Noel', anim: 'balanca', svg: `
    <circle cx="50" cy="55" r="25" fill="#ffd3b0"/>
    <path d="M22 54q-2 38 28 38t28-38q-6 10-16 8-6-5-12 0-6-5-12 0-10 2-16-8z" fill="#fff"/>
    <g class="tomba"><path d="M24 42Q30 10 58 12q22 2 26 26l-8 2q-4-10-10-11 8 6 9 14z" fill="#d92f3a"/><circle cx="82" cy="42" r="7" fill="#fff"/></g>
    <rect x="20" y="37" width="60" height="11" rx="5.5" fill="#fff"/>
    ${olhos(41, 59, 54)}<circle cx="50" cy="60" r="4.5" fill="#f08a72"/><path d="M44 71q6 5 12 0" fill="none" stroke="#b5483c" stroke-width="2.6" stroke-linecap="round"/>` },
  { nome: 'Rena', anim: 'acena', svg: `
    <g fill="none" stroke="#6b4226" stroke-width="5" stroke-linecap="round"><path d="M36 32Q24 24 24 9M28 23l-13-3M64 32q12-8 12-23M72 23l13-3"/></g>
    <g class="tomba"><ellipse cx="22" cy="43" rx="11" ry="6" fill="#a8713f" transform="rotate(18 22 43)"/></g><ellipse cx="78" cy="43" rx="11" ry="6" fill="#a8713f" transform="rotate(-18 78 43)"/>
    <path d="M28 46q0-19 22-19t22 19q0 14-6 22-4 22-16 22T34 68q-6-8-6-22z" fill="#a8713f"/>
    <ellipse cx="50" cy="75" rx="15" ry="13" fill="#e0b98c"/>${olhos(40, 60, 50, 3.8)}
    <circle class="brilha" cx="50" cy="69" r="7.5" fill="#f2333f"/>${sorriso(50, 80, 5)}` },
  { nome: 'Boneco de neve', anim: 'quica', svg: `
    <path d="M21 72l-12-12M79 72l12-12" stroke="#7a5230" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="50" cy="76" r="22" fill="#fff"/><circle cx="50" cy="43" r="19" fill="#fff"/>
    <path d="M33 56q17 9 34 0v8q-17 9-34 0z" fill="#d92f3a"/><path class="tomba" d="M61 62l9-2 3 17-9 1z" fill="#d92f3a"/>
    <rect x="36" y="7" width="28" height="20" rx="3" fill="#26332f"/><rect x="36" y="19" width="28" height="5" fill="#d92f3a"/><rect x="28" y="24" width="44" height="6" rx="3" fill="#26332f"/>
    ${olhos(43, 57, 40, 3)}<path d="M50 45l16 4-16 4z" fill="#ff8b2b"/><circle cx="50" cy="77" r="2.6" fill="#26332f"/><circle cx="50" cy="87" r="2.6" fill="#26332f"/>` },
  { nome: 'Pinheirinho', anim: 'balanca', svg: `
    <rect x="43" y="80" width="14" height="13" rx="2" fill="#7a4b2a"/>
    <path d="M50 14l21 27H29z" fill="#33a968"/><path d="M50 27l27 33H23z" fill="#28955a"/><path d="M50 45l33 38H17z" fill="#1f824d"/>
    <path class="brilha" d="M50 3l3.4 7 7.6 1-5.500 5.300 1.300 7.700L50 20.300 43.200 24l1.300-7.700L39 11l7.600-1z" fill="#ffd23f"/>
    ${olhos(43, 57, 62, 3.2)}${sorriso(50, 68, 5)}
    <circle class="luz a" cx="30" cy="76" r="4" fill="#ff5d5d"/><circle class="luz b" cx="50" cy="79" r="4" fill="#ffd23f"/><circle class="luz c" cx="70" cy="76" r="4" fill="#5cc8ff"/><circle class="luz c" cx="40" cy="47" r="3.500" fill="#ff9bd2"/><circle class="luz a" cx="61" cy="49" r="3.500" fill="#ffd23f"/>` },
  { nome: 'Biscoito', anim: 'balanca', svg: `
    <g fill="#c07a3c"><path class="tomba" d="M62 55l22-13a7 7 0 0 1 7 12L68 70z"/><path d="M38 55L16 44a7 7 0 0 0-6 13l24 13z"/><rect x="34" y="70" width="14" height="24" rx="7"/><rect x="52" y="70" width="14" height="24" rx="7"/><rect x="31" y="48" width="38" height="36" rx="13"/><circle cx="50" cy="32" r="22"/></g>
    <g fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round"><path d="M35 88q3-3 6 0t6 0M53 88q3-3 6 0t6 0"/></g>
    ${olhos(42, 58, 30)}${sorriso(50, 37, 7, '#fff')}${bochechas(36, 64, 37)}<circle cx="50" cy="61" r="3.200" fill="#d92f3a"/><circle cx="50" cy="72" r="3.200" fill="#2f9e62"/>` },
  { nome: 'Pinguim', anim: 'ginga', svg: `
    <path d="M37 90h-9q2-8 10-7zM63 90h9q-2-8-10-7z" fill="#ff9f2b"/>
    <path class="tomba" d="M74 50q14 8 13 22-9-1-14-8z" fill="#253746"/><path d="M26 50Q12 58 13 72q9-1 14-8z" fill="#253746"/>
    <rect x="24" y="22" width="52" height="66" rx="26" fill="#2d4356"/><path d="M50 40q-18-10-18 10v18q0 17 18 17t18-17V50q0-20-18-10z" fill="#fff"/>
    ${olhos(42, 58, 49)}<path d="M44 55h12l-6 7z" fill="#ff9f2b"/>${bochechas(36, 64, 57)}
    <path d="M25 33q2-20 25-20t25 20z" fill="#d92f3a"/><rect x="22" y="29" width="56" height="9" rx="4.500" fill="#fff"/><circle cx="50" cy="11" r="6" fill="#fff"/>` },
  { nome: 'Presente', anim: 'quica', svg: `
    <rect x="18" y="46" width="64" height="44" rx="5" fill="#e23d4a"/><rect x="43" y="46" width="14" height="44" fill="#ffd23f"/>
    ${olhos(32, 68, 62, 3.600, '#fff')}<path d="M26 71q6 5 12 0M62 71q6 5 12 0" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/>
    <g class="tampa"><path d="M50 31Q30 4 24 18q-4 12 26 13zM50 31Q70 4 76 18q4 12-26 13z" fill="#ffd23f"/><rect x="13" y="31" width="74" height="17" rx="5" fill="#c92a38"/><rect x="43" y="31" width="14" height="17" fill="#ffe17a"/></g>` },
  { nome: 'Sino', anim: 'badala', svg: `
    <circle cx="50" cy="12" r="6" fill="none" stroke="#c8871a" stroke-width="4"/>
    <circle cx="50" cy="84" r="8" fill="#a8650f"/><path d="M50 17q25 0 27 32 1 17 9 25 1 6-4 6H18q-5 0-4-6 8-8 9-25 2-32 27-32z" fill="#ffc62e"/>
    <path d="M34 30q-4 8-4 18" stroke="#fff0b8" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="15" y="70" width="70" height="10" rx="5" fill="#e9a21c"/>
    ${olhos(42, 58, 48)}${sorriso(50, 55)}${bochechas(35, 65, 56)}` },
  { nome: 'Estrela', anim: 'balanca', svg: `
    <path class="brilha" d="M50 6l13 27 30 4-22 21 6 30-27-15-27 15 6-30L7 37l30-4z" fill="#ffd23f" stroke="#ffd23f" stroke-width="6" stroke-linejoin="round"/>
    ${olhos(42, 58, 47, 3.800)}${sorriso(50, 55)}${bochechas(34, 66, 55)}` },
  { nome: 'Duende', anim: 'acena', svg: `
    <path d="M27 55L8 43q2 20 21 23zM73 55l19-12q-2 20-21 23z" fill="#f6c199"/><circle cx="50" cy="60" r="25" fill="#ffd3b0"/>
    <path d="M27 88q5-9 23-9t23 9v6H27z" fill="#2f9e62"/>
    <g class="tomba"><path d="M24 45Q32 20 66 5q1 12 10 40z" fill="#2f9e62"/><circle class="brilha" cx="66" cy="7" r="6" fill="#ffd23f"/></g>
    <path d="M22 42h56l-4 10-8-6-8 7-8-7-8 7-8-7-8 6z" fill="#d92f3a"/>${olhos(41, 59, 61)}${sorriso(50, 70, 8)}${bochechas(34, 66, 69)}` },
  { nome: 'Urso polar', anim: 'ginga', svg: `
    <g fill="#eef4f7"><circle cx="27" cy="26" r="11"/><circle cx="73" cy="26" r="11"/></g><g fill="#f3aebb"><circle cx="27" cy="26" r="5"/><circle cx="73" cy="26" r="5"/></g>
    <circle cx="50" cy="47" r="31" fill="#fff"/><ellipse cx="50" cy="58" rx="14" ry="11" fill="#e4edf2"/>
    ${olhos(37, 63, 44, 3.800)}<ellipse cx="50" cy="53" rx="5.500" ry="4" fill="#22201d"/>${sorriso(50, 61, 5)}
    <path d="M23 72q27 15 54 0v11q-27 14-54 0z" fill="#2f7fc4"/><path class="tomba" d="M63 81l11-3 3 17-11 2z" fill="#2f7fc4"/>` },
  { nome: 'Bengala doce', anim: 'balanca', svg: `
    <path d="M37 88V39a17 17 0 0 1 34 0v6" fill="none" stroke="#fff" stroke-width="17" stroke-linecap="round"/>
    <path class="corre" d="M37 88V39a17 17 0 0 1 34 0v6" fill="none" stroke="#e23d4a" stroke-width="17" stroke-dasharray="9 11"/>
    <path d="M37 63q-22-14-22 1t22 1q22 14 22-1t-22-1z" fill="#2f9e62"/><circle cx="37" cy="64" r="6" fill="#ffd23f"/>
    <circle cx="37" cy="42" r="0"/>` },
  { nome: 'Bola de Natal', anim: 'badala', svg: `
    <path d="M50 2v14" stroke="#ffe9a8" stroke-width="2.500"/><rect x="41" y="14" width="18" height="11" rx="3" fill="#f0b429"/>
    <circle cx="50" cy="57" r="34" fill="#8a4fd3"/><path d="M17 63q8-8 16.500 0t16.500 0 16.500 0 16.500 0v9q-8 8-16.500 0T50 72t-16.500 0T19 71z" fill="#ffd23f"/>
    <path d="M29 38q5-8 13-10" stroke="#d3b3ff" stroke-width="5" fill="none" stroke-linecap="round"/>${olhos(41, 59, 48, 3.600, '#fff')}${sorriso(50, 54, 6, '#fff')}` },
  { nome: 'Meia', anim: 'badala', svg: `
    <circle class="luz a" cx="48" cy="10" r="7" fill="#ffd23f"/><rect class="tampa" x="54" y="4" width="11" height="22" rx="3" fill="#5cc8ff"/>
    <path d="M34 26h34v30q0 6 8 11 14 8 7 19-5 7-17 4L43 79q-9-4-9-15z" fill="#d92f3a"/><path d="M70 90q-3-14 10-20 10 8 4 16-4 6-14 4z" fill="#fff"/>
    <rect x="29" y="17" width="44" height="16" rx="7" fill="#fff"/>${olhos(43, 59, 46, 3.300, '#fff')}${sorriso(51, 52, 6, '#fff')}` },
  { nome: 'Coruja', anim: 'acena', svg: `
    <path d="M24 28l5-15 14 10zM76 28l-5-15-14 10z" fill="#7b5a45"/><rect x="21" y="19" width="58" height="69" rx="28" fill="#93705a"/>
    <path class="tomba" d="M77 48q12 14 2 30-7-6-7-20z" fill="#7b5a45"/><path d="M23 48Q11 62 21 78q7-6 7-20z" fill="#7b5a45"/>
    <path d="M33 66q17-10 34 0-2 20-17 20T33 66z" fill="#f0dcc0"/><circle cx="38" cy="43" r="13" fill="#fff"/><circle cx="62" cy="43" r="13" fill="#fff"/>
    ${olhos(39, 61, 43, 6)}<path d="M45 52h10l-5 8z" fill="#ff9f2b"/><path d="M41 90v4M46 90v4M54 90v4M59 90v4" stroke="#ff9f2b" stroke-width="3" stroke-linecap="round"/>` },
  { nome: 'Vela', anim: 'quica', svg: `
    <path class="chama" d="M50 4q15 16 9 26-9 9-18 0Q36 20 50 4z" fill="#ff9f2b"/><path class="chama" d="M50 15q7 8 4 14-4 4-8 0-3-6 4-14z" fill="#fff0a8"/>
    <rect x="36" y="36" width="28" height="48" rx="5" fill="#fff"/><path d="M36 43v-3q0-5 5-5h18q5 0 5 5v11q-4 5-7 0-3-6-6-1-3 7-7 1-4-6-8-8z" fill="#f3d9dc"/>
    ${olhos(44, 56, 62, 3)}${sorriso(50, 68, 5)}<path d="M50 84q-28-13-30 0t30 6q28 7 30-6t-30 0z" fill="#2f9e62"/><circle cx="45" cy="87" r="4.500" fill="#e23d4a"/><circle cx="54" cy="87" r="4.500" fill="#e23d4a"/>` },
];

const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const cor = p => CORES[p.cor % CORES.length];

function icone(i) {
  // Atraso diferente para os ícones não se mexerem todos juntos.
  return `<svg class="ico ${ICONES[i].anim}" style="--atraso:-${(i * 0.37) % 3}s" viewBox="0 0 100 100" aria-hidden="true">${ICONES[i].svg}</svg>`;
}
const disco = p => `<span class="disco" style="--cor:${cor(p)}">${icone(p.icone)}</span>`;

async function pedir(caminho, corpo) {
  let r;
  try {
    r = await fetch(caminho, corpo && {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo),
    });
  } catch {
    throw new Error('Sem conexão com o jogo. Confira o Wi-Fi e se o jogo está aberto no computador.');
  }
  const d = await r.json();
  if (!r.ok) throw new Error(d.erro);
  return d;
}

let relogioAviso;
function avisar(texto) {
  const el = document.getElementById('aviso');
  el.textContent = texto;
  el.classList.add('visivel');
  clearTimeout(relogioAviso);
  relogioAviso = setTimeout(() => el.classList.remove('visivel'), 4200);
}

const poucoMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;

function nevar(tela, quantidade) {
  if (poucoMovimento) return;
  const ctx = tela.getContext('2d');
  const novo = () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.6, v: .02 + Math.random() * .04, f: Math.random() * 7 });
  const flocos = Array.from({ length: quantidade }, novo);
  const medir = () => { tela.width = innerWidth; tela.height = innerHeight; };
  addEventListener('resize', medir); medir();
  let antes = performance.now();
  requestAnimationFrame(function quadro(t) {
    const dt = Math.min(.05, (t - antes) / 1000); antes = t;
    ctx.clearRect(0, 0, tela.width, tela.height);
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    for (const f of flocos) {
      f.y += f.v * dt * f.r * .6;
      if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); }
      ctx.beginPath();
      ctx.arc((f.x + Math.sin(t / 1800 + f.f) * .008) * tela.width, f.y * tela.height, f.r, 0, 7);
      ctx.fill();
    }
    requestAnimationFrame(quadro);
  });
}
