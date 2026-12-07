(() => {
  const stages = ['小树挂着青果', '青果长大了一点', '青果快成熟了'];
  const scene = $('#garden-scene');
  const tree = $('#garden-tree');
  const main = $('#garden-main');
  const wish = $('#garden-wish');
  const can = $('#garden-can');
  const canLabel = $('#garden-can-label');
  const pick = $('#garden-pick');
  const winter = $('#garden-winter');
  const current = () => state.garden || { wish: '', days: [], harvest: '' };
  const localDay = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date());
  let animationTimer;

  function paintGarden() {
    const garden = current();
    const stage = Math.min(garden.days.length, 3);
    const watered = garden.days.includes(localDay());
    scene.dataset.stage = stage;
    scene.classList.toggle('unplanted', !garden.wish);
    scene.classList.toggle('harvested', Boolean(garden.harvest));
    tree.setAttribute('aria-label', garden.wish ? '点击树查看心愿' : '种下我的心愿');
    $('#garden-progress').value = stage;
    $('#garden-status').textContent = !garden.wish ? '等你种下一颗心愿' :
      garden.harvest ? '秋日收获已保存' : stage === 3 ? '熟果落到树下了，点一下捡起来' :
      stages[stage] + ' · 已浇水 ' + stage + ' / 3 次';
    main.textContent = !garden.wish ? '种下我的心愿' : '回看秋日收获';
    main.hidden = Boolean(garden.wish) && !garden.harvest;
    can.disabled = stage === 3 || watered;
    canLabel.textContent = stage === 3 ? '果实已成熟' : watered ? '今天已浇水' : '点击浇水';
    can.setAttribute('aria-label', stage === 3 || watered ? canLabel.textContent : garden.wish ? '给心愿树浇水' : '先种心愿，再浇水');
    wish.hidden = !garden.wish;
    pick.hidden = stage < 3 || Boolean(garden.harvest);
    pick.disabled = scene.classList.contains('is-ripening');
    winter.hidden = !garden.harvest;
    const saved = $('#garden-saved');
    saved.hidden = !garden.harvest;
    saved.textContent = garden.harvest;
    $('#online-start').firstChild.textContent = garden.harvest ? '去拍江大的冬天 ' : garden.wish ? '去看我的心愿树 ' : '去种一颗心愿 ';
    if (garden.harvest) $('#map-autumn').textContent = garden.harvest;
  }

  function bindForm(selector, save) {
    $(selector).addEventListener('submit', event => {
      event.preventDefault();
      event.stopPropagation();
      save(event.currentTarget);
    });
  }

  function openWish(edit = false) {
    const garden = current();
    if (!garden.wish || edit) {
      activeModule = 'garden-seed';
      const title = edit ? '修改我的心愿' : '种下我的心愿';
      showModal('秋日心愿树', '<h2 class="modal-title">' + title + '</h2>' +
        note('把未来站的心愿带进来。如果没有到现场，也可以种下今天想做的一件小事。') +
        '<form id="garden-seed-form">' + field('我的心愿', 'wish', garden.wish || state.goal, '例如：在小组讨论中先说出一个想法。') +
        submit(edit ? '保存心愿' : '种下这颗种子') + '</form>');
      bindForm('#garden-seed-form', form => {
        const value = form.elements.wish.value.trim();
        if (!value) return toast('写一句心愿，再把它种下');
        state.garden = { ...current(), wish: value };
        persist();
        closeModal();
        toast(edit ? '心愿已更新' : '种子已经种下，可以给它浇水了');
      });
      return;
    }
    activeModule = 'garden-wish';
    showModal('秋日心愿树', '<h2 class="modal-title">我种下的心愿</h2><p class="garden-personal">' +
      safe(garden.wish) + '</p><button class="outline-button" id="garden-edit" type="button">修改心愿</button>');
    $('#garden-edit').onclick = () => openWish(true);
  }

  function openHarvest() {
    const garden = current();
    if (garden.days.length < 3) return;
    activeModule = 'garden-harvest';
    showModal('秋日拾光', '<h2 class="modal-title">我的秋日收获</h2><p class="garden-personal">' +
      safe(garden.wish) + '</p>' + note('想一想，为这颗心愿做过什么，有没有一件值得记住的小事？') +
      '<form id="garden-harvest-form">' + field('这一路，我发现……', 'harvest', garden.harvest, '写下做过的一件事，或一个关于自己的新发现。') +
      submit('保存秋日收获') + '</form>');
    bindForm('#garden-harvest-form', form => {
      const value = form.elements.harvest.value.trim();
      if (!value) return toast('给这颗果实留下一句收获吧');
      state.garden = { ...current(), harvest: value };
      persist();
      closeModal();
      winter.focus();
      toast('秋日收获已放进成长地图');
    });
  }

  main.onclick = () => current().harvest ? openHarvest() : openWish();
  can.onclick = () => {
    const garden = current();
    if (!garden.wish) return openWish();
    if (garden.days.length >= 3) return;
    const day = localDay();
    if (garden.days.includes(day)) return;
    const ripe = garden.days.length === 2;
    clearTimeout(animationTimer);
    scene.classList.add('is-watering');
    if (ripe && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      scene.classList.add('is-ripening');
    }
    state.garden = { ...garden, days: [...garden.days, day] };
    persist();
    animationTimer = setTimeout(() => {
      scene.classList.remove('is-watering', 'is-ripening');
      paintGarden();
    }, ripe ? 1500 : 950);
    toast(ripe ? '果实成熟了，去树下捡起来' : '浇水打卡成功，明天再来看它');
  };
  tree.onclick = () => openWish();
  wish.onclick = () => openWish();
  pick.onclick = openHarvest;
  $('#online-start').onclick = () => $(current().harvest ? '#campus' : '#autumn-card').scrollIntoView({ behavior: 'smooth' });
  const previousRender = render;
  render = function () {
    previousRender();
    paintGarden();
  };
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) paintGarden();
  });
  window.addEventListener('focus', paintGarden);
  paintGarden();
})();
