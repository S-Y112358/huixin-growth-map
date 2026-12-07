const explorerCards = [
  {
    id: 'traits', no: '01', tag: '春 · 特点站', title: '原来我<br>不止一面',
    word: 'DISCOVER', color: '#bdebd7', ip: 'fox', name: '戏小言',
    quote: '你可以有很多面，每一面都值得被看见。',
    note: '安静和热情可以同时住在你心里。今天，留意一个自己喜欢的特点。',
    cta: '翻开我的特点档案'
  },
  {
    id: 'emotion', no: '02', tag: '夏 · 情绪站', title: '每种感受<br>都算数',
    word: 'FEEL', color: '#ffd8de', ip: 'cat', name: '光小眠',
    quote: '感受可以慢慢说，也可以先安静一会儿。',
    note: '如果一时说不清，就从「我现在有一点……」开始。',
    cta: '听听此刻的感受'
  },
  {
    id: 'challenge', no: '03', tag: '夏 · 挑战站', title: '试一小步<br>又何妨',
    word: 'TRY', color: '#ffe59a', ip: 'squirrel', name: '奔小穗',
    quote: '做得不熟练，也算迈出了一步。',
    note: '试一次，停一下，再决定要不要继续。每一次尝试都算数。',
    cta: '抽取我的小挑战'
  },
  {
    id: 'future', no: '04', tag: '夏 · 未来站', title: '我的方向<br>我来画',
    word: 'GROW', color: '#c6defe', ip: 'owl', name: '局小察',
    quote: '路可以边走边画。今天，先选一小步。',
    note: '找一件今天能做的小事，给自己的期待一个起点。',
    cta: '写下我的第一步'
  }
];

const stage = $('#card-stage');
const dots = $('#deck-dots');
const angles = [0, -9, 9, 14];
let activeCard = 0;
let cardFlipped = false;
let touchStart;
stage.innerHTML = explorerCards.map(c => `
  <article class="explorer-card" style="--card: ${c.color}">
    <div class="card-inner">
      <button type="button" class="card-face card-front" data-flip aria-label="翻开${c.tag}">
        <span class="card-top"><span>${c.tag}</span><b>${c.no}</b></span>
        <span class="card-title">${c.title}</span>
        <span class="card-illustration"><img src="assets/ip-${c.ip}.webp" alt=""><small>${c.name} · 陪你探索</small></span>
        <span class="card-bottom"><b>${c.word}</b><span>翻开看看</span></span>
      </button>
      <div class="card-face card-back">
        <div class="card-top"><span>${c.tag}</span><button type="button" data-flip aria-label="返回卡片正面">↶</button></div>
        <p class="back-eyebrow">${c.name}想和你说</p>
        <h3>${c.quote}</h3>
        <p class="back-note">${c.note}</p>
        <button type="button" class="primary" data-open="${c.id}">${c.cta}</button>
      </div>
    </div>
  </article>
`).join('');
dots.innerHTML = explorerCards.map((c, i) =>
  `<button type="button" data-card-index="${i}" aria-label="切换到${c.tag}">${c.no}</button>`
).join('');
const cards = $$('.explorer-card', stage);
const cardTabs = $$('button', dots);

function showFace(face, shown) {
  face.inert = !shown;
  face.setAttribute('aria-hidden', String(!shown));
}

function paintDeck() {
  cards.forEach((card, i) => {
    const offset = (i - activeCard + cards.length) % cards.length;
    const current = offset === 0;
    card.style.setProperty('--offset', offset);
    card.style.setProperty('--angle', angles[offset] + 'deg');
    card.style.zIndex = cards.length - offset;
    card.inert = !current;
    card.classList.toggle('is-active', current);
    card.classList.toggle('is-flipped', current && cardFlipped);
    showFace($('.card-front', card), current && !cardFlipped);
    showFace($('.card-back', card), current && cardFlipped);
    cardTabs[i].classList.toggle('selected', current);
    cardTabs[i].setAttribute('aria-current', String(current));
  });
  $('#deck-hint').textContent = cardFlipped ? '读完这句话，继续写自己的发现。' : '左右切换 · 点卡片翻面';
}

function chooseCard(index) {
  activeCard = (index + cards.length) % cards.length;
  cardFlipped = false;
  paintDeck();
}

stage.addEventListener('click', event => {
  if (!event.target.closest('[data-flip]')) return;
  cardFlipped = !cardFlipped;
  paintDeck();
  $(cardFlipped ? '.card-back [data-flip]' : '.card-front', cards[activeCard]).focus({ preventScroll: true });
});
$('#prev-card').onclick = () => chooseCard(activeCard - 1);
$('#next-card').onclick = () => chooseCard(activeCard + 1);
dots.addEventListener('click', event => {
  const tab = event.target.closest('[data-card-index]');
  if (tab) chooseCard(Number(tab.dataset.cardIndex));
});
stage.addEventListener('touchstart', event => {
  const point = event.changedTouches[0];
  touchStart = { x: point.clientX, y: point.clientY };
}, { passive: true });
stage.addEventListener('touchend', event => {
  if (!touchStart) return;
  const point = event.changedTouches[0];
  const dx = point.clientX - touchStart.x;
  const dy = point.clientY - touchStart.y;
  touchStart = null;
  if (Math.abs(dx) <= 55 || Math.abs(dx) < Math.abs(dy)) return;
  event.preventDefault();
  chooseCard(activeCard + (dx > 0 ? -1 : 1));
}, { passive: false });
stage.addEventListener('touchcancel', () => { touchStart = null; });
stage.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  chooseCard(activeCard + (event.key === 'ArrowLeft' ? -1 : 1));
  $('.card-front', cards[activeCard]).focus({ preventScroll: true });
});
$('#begin').onclick = () => {
  cardFlipped = true;
  paintDeck();
  $('#stations').scrollIntoView({ behavior: 'smooth', block: 'center' });
};
document.addEventListener('click', event => {
  if (!event.target.closest('#draw-challenge')) return;
  const select = $('select[name=challenge]');
  const choices = challengeOptions.filter(choice => choice !== select.value);
  const result = choices[Math.floor(Math.random() * choices.length)];
  select.value = result;
  const preview = $('#draw-result');
  preview.textContent = result;
  preview.classList.remove('pop');
  requestAnimationFrame(() => preview.classList.add('pop'));
});
paintDeck();
