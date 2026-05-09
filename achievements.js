/* ================================================
   FitQuest - 成就页逻辑 (achievements.html)
   ================================================ */

const RARITY_INFO = {
  starter:  { label: '入门', medal: '&#129353;', color: '#a0aec0', barColor: '#cbd5e1' },
  advanced: { label: '进阶', medal: '&#129352;', color: '#60a5fa', barColor: '#93c5fd' },
  master:   { label: '大师', medal: '&#129351;', color: '#fbbf24', barColor: '#fcd34d' },
  rare:     { label: '稀有', medal: '&#128142;', color: '#a78bfa', barColor: '#c4b5fd' },
  hidden:   { label: '隐藏', medal: '&#127775;', color: '#f472b6', barColor: '#f9a8d4' },
};

const SEASON_RANKS = [
  { name: '青铜 III',  min: 0 },
  { name: '青铜 II',   min: 100 },
  { name: '青铜 I',    min: 250 },
  { name: '白银 III',  min: 500 },
  { name: '白银 II',   min: 800 },
  { name: '白银 I',    min: 1200 },
  { name: '黄金 III',  min: 1800 },
  { name: '黄金 II',   min: 2500 },
  { name: '黄金 I',    min: 3500 },
  { name: '钻石',      min: 5000 },
];

let currentRarity = 'all';

document.addEventListener('DOMContentLoaded', () => {
  const data = loadData();
  checkBadges(data);
  saveData(data);

  document.getElementById('topLevel').textContent = `Lv.${data.level}`;

  // 加载动画结束
  const splash = document.getElementById('splash');
  if (splash) setTimeout(() => splash.classList.add('hidden'), 800);

  renderSummary(data);
  renderSeason(data);
  renderGrid(data);
  bindEvents(data);
});

// ── 顶部统计 ──────────────────────────────────────

function renderSummary(data) {
  const earned = data.badges.length;
  const total = BADGES.length;
  document.getElementById('achCount').textContent = earned;
  document.getElementById('achTotal').textContent = `/ ${total}`;

  // 环形进度条
  const circumference = 2 * Math.PI * 52; // r=52
  const pct = total > 0 ? earned / total : 0;
  const offset = circumference * (1 - pct);
  const ring = document.getElementById('achRingFill');
  ring.style.strokeDasharray = circumference;
  ring.style.strokeDashoffset = offset;

  // 成就点数
  let points = 0;
  data.badges.forEach(id => {
    const b = BADGES.find(x => x.id === id);
    if (b) points += b.points;
  });
  document.getElementById('achPoints').textContent = points;

  // 稀有度分布
  const container = document.getElementById('achRarityBars');
  container.innerHTML = '';
  ['starter', 'advanced', 'master', 'rare', 'hidden'].forEach(rarity => {
    const totalOfRarity = BADGES.filter(b => b.rarity === rarity).length;
    const earnedOfRarity = data.badges.filter(id => {
      const b = BADGES.find(x => x.id === id);
      return b && b.rarity === rarity;
    }).length;
    const pctVal = totalOfRarity > 0 ? earnedOfRarity / totalOfRarity * 100 : 0;
    const info = RARITY_INFO[rarity];

    const row = document.createElement('div');
    row.className = 'rarity-bar-row';
    row.innerHTML = `
      <span class="rarity-bar-label">${info.medal} ${info.label}</span>
      <div class="rarity-bar-track">
        <div class="rarity-bar-fill" style="width:${pctVal}%;background:${info.color}"></div>
      </div>
      <span class="rarity-bar-count">${earnedOfRarity}/${totalOfRarity}</span>
    `;
    container.appendChild(row);
  });
}

// ── 赛季信息 ──────────────────────────────────────

function renderSeason(data) {
  // 赛季名称
  const now = new Date();
  document.getElementById('seasonName').textContent =
    `${now.getFullYear()}年${now.getMonth() + 1}月赛季`;

  // 倒计时 — 赛季月末结束
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  const daysLeft = Math.max(0, Math.ceil((endOfMonth - now) / 86400000));
  document.getElementById('seasonEnd').textContent = `剩余 ${daysLeft} 天`;

  // 赛季 EXP = xp + totalWorkouts * 20
  const seasonXP = data.xp + data.totalWorkouts * 20;

  // 段位
  let currentRank = SEASON_RANKS[0];
  let nextRank = SEASON_RANKS[1];
  for (let i = SEASON_RANKS.length - 1; i >= 0; i--) {
    if (seasonXP >= SEASON_RANKS[i].min) {
      currentRank = SEASON_RANKS[i];
      nextRank = SEASON_RANKS[i + 1] || null;
      break;
    }
  }
  document.getElementById('seasonBadge').textContent = currentRank.name;

  if (nextRank) {
    const needed = nextRank.min - seasonXP;
    const span = nextRank.min - currentRank.min;
    const pct = span > 0 ? (seasonXP - currentRank.min) / span * 100 : 100;
    document.getElementById('seasonProgressFill').style.width = pct + '%';
    document.getElementById('seasonProgressText').textContent = `距下一段位「${nextRank.name}」还需 ${needed} EXP`;
  } else {
    document.getElementById('seasonProgressFill').style.width = '100%';
    document.getElementById('seasonProgressText').textContent = '已达到最高段位！';
  }
}

// ── 徽章网格 ──────────────────────────────────────

function renderGrid(data) {
  const grid = document.getElementById('achGrid');
  grid.innerHTML = '';

  const filtered = currentRarity === 'all'
    ? BADGES
    : BADGES.filter(b => b.rarity === currentRarity);

  filtered.forEach(badge => {
    const earned = data.badges.includes(badge.id);
    const progress = badge.progress(data);
    const pct = progress.target > 0 ? Math.min(progress.current / progress.target * 100, 100) : (earned ? 100 : 0);
    const rarityInfo = RARITY_INFO[badge.rarity];

    const card = document.createElement('div');
    card.className = 'ach-card' + (earned ? ' earned' : ' locked');
    card.innerHTML = `
      <div class="ach-card-icon" style="${earned ? '' : 'filter:grayscale(1) opacity(.4)'}">
        ${badge.icon}
      </div>
      <span class="ach-card-name">${earned || badge.rarity !== 'hidden' ? badge.name : '???'}</span>
      <div class="ach-card-progress-bar">
        <div class="ach-card-progress-fill" style="width:${pct}%;background:${earned ? rarityInfo.color : '#d1d5db'}"></div>
      </div>
      <span class="ach-card-progress-text">${earned ? '已获得' : `${progress.current}/${progress.target}`}</span>
      <span class="ach-card-rarity" style="color:${rarityInfo.color}">${rarityInfo.medal} ${rarityInfo.label}</span>
    `;
    card.addEventListener('click', () => showBadgeDetail(badge, data));
    grid.appendChild(card);
  });
}

// ── 徽章详情弹窗 ─────────────────────────────────

function showBadgeDetail(badge, data) {
  const earned = data.badges.includes(badge.id);
  const progress = badge.progress(data);
  const pct = progress.target > 0 ? Math.min(progress.current / progress.target * 100, 100) : (earned ? 100 : 0);
  const rarityInfo = RARITY_INFO[badge.rarity];
  const displayName = earned || badge.rarity !== 'hidden' ? badge.name : '???';

  document.getElementById('modalBadgeIcon').innerHTML = badge.icon;
  document.getElementById('modalBadgeIcon').style.filter = earned ? 'none' : 'grayscale(1) opacity(.4)';
  document.getElementById('modalBadgeName').textContent = displayName;
  document.getElementById('modalBadgeDesc').textContent = badge.desc;

  document.getElementById('modalBadgeRarity').innerHTML =
    `<span style="color:${rarityInfo.color}">${rarityInfo.medal} ${rarityInfo.label}</span>
     <span style="margin-left:8px;color:var(--text-sec)">${badge.points} 点</span>`;

  document.getElementById('modalBadgeProgressFill').style.width = pct + '%';
  document.getElementById('modalBadgeProgressFill').style.background = earned ? rarityInfo.color : '#d1d5db';
  document.getElementById('modalBadgeProgressText').textContent =
    earned ? `进度：${progress.target} / ${progress.target} (已完成)` : `进度：${progress.current} / ${progress.target}`;

  const metaEl = document.getElementById('modalBadgeMeta');
  if (earned && data.badgeTimes[badge.id]) {
    const d = new Date(data.badgeTimes[badge.id]);
    metaEl.innerHTML = `<span class="badge-earned-time">&#128197; 获得于 ${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}</span>`;
  } else {
    metaEl.innerHTML = `<span class="badge-locked-hint">&#128274; 尚未解锁</span>`;
  }

  document.getElementById('badgeDetailModal').classList.add('active');
}

// ── 事件绑定 ─────────────────────────────────────

function bindEvents(data) {
  // 分类 Tab
  document.querySelectorAll('.ach-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.ach-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentRarity = btn.dataset.rarity;
      renderGrid(data);
    });
  });

  // 关闭弹窗
  document.getElementById('btnCloseBadgeDetail').addEventListener('click', () => {
    document.getElementById('badgeDetailModal').classList.remove('active');
  });
  document.getElementById('badgeDetailModal').addEventListener('click', e => {
    if (e.target === e.currentTarget) e.currentTarget.classList.remove('active');
  });
}
