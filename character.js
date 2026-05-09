/* ================================================
   FitQuest - 角色页逻辑 (character.html)
   ================================================ */

document.addEventListener('DOMContentLoaded', () => {
  const data = loadData();
  // 检查并发放新成就
  const newlyEarned = checkBadges(data);
  if (newlyEarned.length) saveData(data);

  renderCharacterPage(data);
  bindEvents(data);

  // 加载动画结束
  const splash = document.getElementById('splash');
  if (splash) setTimeout(() => splash.classList.add('hidden'), 800);

  // 如果有新成就，延迟弹出通知
  if (newlyEarned.length) {
    setTimeout(() => {
      const b = newlyEarned[0];
      showBadgeModal(b, true);
    }, 600);
  }
});

// ── 渲染 ──────────────────────────────────────────

function renderCharacterPage(data) {
  renderCharShowcase(data);
  renderCharStats(data);
  renderBadgeGrid(data);
  renderTitleList(data);
  renderEquipSlots(data);
}

function renderCharShowcase(data) {
  document.getElementById('topLevel').textContent = `Lv.${data.level}`;
  document.getElementById('charName').textContent = data.profile.name || '冒险者';
  document.getElementById('charLv').textContent = `Lv.${data.level}`;

  // 称号
  const titleText = data.activeTitle
    ? TITLES_ALL.find(t => t.id === data.activeTitle)?.name || getTitle(data.profile.charClass, data.level)
    : getTitle(data.profile.charClass, data.level);
  document.getElementById('charTitleBadge').textContent = titleText;

  // 经验条
  const cur = xpInLevel(data.xp);
  const pct = cur / XP_PER_LEVEL * 100;
  document.getElementById('charXpFill').style.width = pct + '%';
  document.getElementById('charXpLabel').textContent = `${cur} / ${XP_PER_LEVEL} XP`;
  document.getElementById('charXpNext').textContent = `距下一级还需 ${XP_PER_LEVEL - cur} 经验`;
}

function renderEquipSlots(data) {
  ['head', 'body', 'weapon'].forEach(slot => {
    const item = getEquippedItem(slot, data);
    const slotEl = document.getElementById('slot' + slot.charAt(0).toUpperCase() + slot.slice(1));
    const nameEl = document.getElementById('equip' + slot.charAt(0).toUpperCase() + slot.slice(1) + 'Name');
    if (item.id !== 'none') {
      slotEl.classList.add('equipped');
      slotEl.querySelector('.equip-icon').innerHTML = item.icon;
      nameEl.textContent = item.name;
    } else {
      slotEl.classList.remove('equipped');
      slotEl.querySelector('.equip-icon').innerHTML = slot === 'head' ? '&#127913;' : slot === 'body' ? '&#128085;' : '&#9876;';
      nameEl.textContent = '未装备';
    }
  });
}

function renderCharStats(data) {
  document.getElementById('statMinutes').textContent = data.totalMinutes;
  document.getElementById('statSteps').textContent = formatNumber(data.totalSteps);
  document.getElementById('statCalories').textContent = formatNumber(data.totalCalories);
  document.getElementById('statStreak').textContent = data.streak;
}

function renderBadgeGrid(data) {
  const grid = document.getElementById('badgeGrid');
  grid.innerHTML = '';
  BADGES.forEach(b => {
    const earned = data.badges.includes(b.id);
    const el = document.createElement('div');
    el.className = 'badge-item' + (earned ? '' : ' locked');
    el.innerHTML = `
      <div class="badge-icon ${earned ? 'earned' : 'locked'}">${b.icon}</div>
      <span class="badge-item-name">${earned ? b.name : '???'}</span>
    `;
    el.addEventListener('click', () => showBadgeModal(b, earned));
    grid.appendChild(el);
  });
}

function renderTitleList(data) {
  const list = document.getElementById('titleList');
  list.innerHTML = '';
  TITLES_ALL.forEach(t => {
    // 只显示当前职业或通用称号
    if (!t.classes.includes(data.profile.charClass)) return;

    const unlocked = isTitleUnlocked(t, data);
    const isActive = data.activeTitle === t.id;
    const el = document.createElement('div');
    el.className = 'title-item' + (unlocked ? '' : ' locked');
    el.innerHTML = `
      <span class="title-item-icon">${unlocked ? '&#127942;' : '&#128274;'}</span>
      <div class="title-item-info">
        <span class="title-item-name">${t.name}</span>
        <span class="title-item-desc">${unlocked ? t.desc : t.desc}</span>
      </div>
      <div class="title-item-action">
        ${unlocked
          ? `<button class="btn-equip${isActive ? ' active' : ''}" data-title-id="${t.id}">${isActive ? '已装备' : '装备'}</button>`
          : '<button class="btn-equip" disabled>未解锁</button>'}
      </div>
    `;
    list.appendChild(el);
  });

  // 绑定称号装备按钮
  list.querySelectorAll('.btn-equip:not([disabled])').forEach(btn => {
    btn.addEventListener('click', () => {
      const titleId = btn.dataset.titleId;
      data.activeTitle = data.activeTitle === titleId ? '' : titleId;
      saveData(data);
      renderCharShowcase(data);
      renderTitleList(data);
    });
  });
}

// ── 装备选择弹窗 ─────────────────────────────────

function openEquipModal(slot, data) {
  const items = EQUIPMENT[slot];
  const modal = document.getElementById('equipModal');
  const options = document.getElementById('equipOptions');
  const titleMap = { head: '选择头部装备', body: '选择身体装备', weapon: '选择武器装备' };
  document.getElementById('equipModalTitle').textContent = titleMap[slot];

  options.innerHTML = '';
  items.forEach(item => {
    const locked = item.unlockLv > 0 && data.level < item.unlockLv;
    const isEquipped = data.equipped[slot] === item.id;
    const el = document.createElement('div');
    el.className = 'equip-option' + (isEquipped ? ' selected' : '');
    el.innerHTML = `
      <span class="equip-option-icon">${locked ? '&#128274;' : item.icon}</span>
      <span class="equip-option-name">${locked ? `${item.name} (Lv.${item.unlockLv} 解锁)` : item.name}${isEquipped ? ' ✓' : ''}</span>
    `;
    if (!locked) {
      el.addEventListener('click', () => {
        data.equipped[slot] = item.id;
        saveData(data);
        renderEquipSlots(data);
        modal.classList.remove('active');
      });
    }
    options.appendChild(el);
  });

  modal.classList.add('active');
}

// ── 成就详情弹窗 ─────────────────────────────────

function showBadgeModal(badge, earned) {
  document.getElementById('badgeModalIcon').innerHTML = badge.icon;
  document.getElementById('badgeModalTitle').textContent = badge.name;
  document.getElementById('badgeModalBody').textContent = badge.desc;
  const statusEl = document.getElementById('badgeModalStatus');
  statusEl.textContent = earned ? '已获得' : '未获得';
  statusEl.className = 'badge-modal-status ' + (earned ? 'earned' : 'locked');
  document.getElementById('badgeModal').classList.add('active');
}

// ── 升级动画 ─────────────────────────────────────

function showLevelUpAnimation(newLevel, charClass) {
  const overlay = document.getElementById('levelupOverlay');
  document.getElementById('levelupLv').textContent = `Lv.${newLevel}`;
  document.getElementById('levelupTitle').textContent = getTitle(charClass, newLevel);
  overlay.classList.add('active');
  setTimeout(() => overlay.classList.remove('active'), 2500);
}

// ── 工具 ─────────────────────────────────────────

function formatNumber(n) {
  if (n >= 10000) return (n / 10000).toFixed(1) + '万';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
  return String(n);
}

// ── 事件绑定 ─────────────────────────────────────

function bindEvents(data) {
  // 装备槽点击
  document.querySelectorAll('.equip-slot').forEach(slot => {
    slot.addEventListener('click', () => {
      openEquipModal(slot.dataset.slot, data);
    });
  });

  // 关闭装备弹窗
  document.getElementById('btnCloseEquip').addEventListener('click', () => {
    document.getElementById('equipModal').classList.remove('active');
  });

  // 关闭成就弹窗
  document.getElementById('btnCloseBadge').addEventListener('click', () => {
    document.getElementById('badgeModal').classList.remove('active');
  });

  // 弹窗背景点击关闭
  ['equipModal', 'badgeModal'].forEach(id => {
    document.getElementById(id).addEventListener('click', e => {
      if (e.target === e.currentTarget) e.currentTarget.classList.remove('active');
    });
  });
}
