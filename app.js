/* ================================================
   FitQuest - 数据模型、工具函数与业务逻辑
   ================================================
   架构说明：
   - 纯前端 SPA 数据层，所有数据存储在 LocalStorage
   - 每日任务在 loadData() 时自动重置（按日期判断）
   - 经验值公式：EXP = 步数×0.1 + 时长×2 + 卡路里×0.5
   - 动画引擎使用 CSS @keyframes + JS requestAnimationFrame
   ================================================ */

// ═══════════════════════════════════════════════════
// 1. 常量与配置
// ═══════════════════════════════════════════════════

const STORAGE_KEY = 'fitquest';
const XP_PER_LEVEL = 100;
const QUEST_REWARD = 50;

// 经验值计算系数
const XP_COEFF = { steps: 0.1, minutes: 2, calories: 0.5 };

// 职业称号
const CLASS_TITLES = {
  战士: ['初出茅庐', '见习战士', '铁壁守卫', '无畏战神', '传奇英雄'],
  游侠: ['初出茅庐', '丛林猎手', '疾风行者', '幻影刺客', '暗影大师'],
  贤者: ['初出茅庐', '冥想学徒', '智慧使者', '平衡守护者', '圣贤之光'],
};

// 每日任务定义
const DAILY_QUESTS = [
  { key: 'walk',     name: '步行 5000 步',   target: 5000, unit: '步',     progressEl: 'progressWalk',     textEl: 'textWalk' },
  { key: 'exercise', name: '运动 30 分钟',    target: 30,   unit: '分钟',   progressEl: 'progressExercise', textEl: 'textExercise' },
  { key: 'calorie',  name: '消耗 300 卡路里', target: 300,  unit: '卡路里', progressEl: 'progressCalorie',  textEl: 'textCalorie' },
];

// ═══════════════════════════════════════════════════
// 2. 成就 / 装备 / 称号 数据
// ═══════════════════════════════════════════════════

const BADGES = [
  // 入门
  { id: 'first_step',    icon: '&#127939;', name: '首次起跑',   desc: '完成第一次运动',         rarity: 'starter', points: 10,  check: d => d.totalWorkouts >= 1,       progress: d => ({ current: Math.min(d.totalWorkouts, 1), target: 1 }) },
  { id: 'streak_3',      icon: '&#128293;', name: '三日连续',   desc: '连续运动 3 天',          rarity: 'starter', points: 15,  check: d => d.streak >= 3,              progress: d => ({ current: Math.min(d.streak, 3), target: 3 }) },
  { id: 'steps_1k',      icon: '&#128095;', name: '千里之行',   desc: '累计步数达到 1,000',      rarity: 'starter', points: 10,  check: d => d.totalSteps >= 1000,       progress: d => ({ current: Math.min(d.totalSteps, 1000), target: 1000 }) },
  { id: 'calorie_100',   icon: '&#128293;', name: '燃烧吧！',   desc: '累计消耗 100 卡路里',     rarity: 'starter', points: 10,  check: d => d.totalCalories >= 100,     progress: d => ({ current: Math.min(d.totalCalories, 100), target: 100 }) },
  { id: 'workout_1',     icon: '&#127942;', name: '初心者',     desc: '累计完成 1 次训练',       rarity: 'starter', points: 10,  check: d => d.totalWorkouts >= 1,       progress: d => ({ current: Math.min(d.totalWorkouts, 1), target: 1 }) },
  { id: 'lv_2',          icon: '&#127775;', name: '小有成就',   desc: '角色等级达到 Lv.2',       rarity: 'starter', points: 15,  check: d => d.level >= 2,               progress: d => ({ current: Math.min(d.level, 2), target: 2 }) },
  // 进阶
  { id: 'streak_7',      icon: '&#128170;', name: '坚持者',     desc: '连续运动 7 天',           rarity: 'advanced', points: 30,  check: d => d.streak >= 7,              progress: d => ({ current: Math.min(d.streak, 7), target: 7 }) },
  { id: 'steps_10k',     icon: '&#128694;', name: '万里行',     desc: '累计步数达到 10,000',      rarity: 'advanced', points: 25,  check: d => d.totalSteps >= 10000,      progress: d => ({ current: Math.min(d.totalSteps, 10000), target: 10000 }) },
  { id: 'workout_10',    icon: '&#127793;', name: '健身达人',   desc: '累计完成 10 次训练',       rarity: 'advanced', points: 25,  check: d => d.totalWorkouts >= 10,      progress: d => ({ current: Math.min(d.totalWorkouts, 10), target: 10 }) },
  { id: 'calorie_1k',    icon: '&#127839;', name: '卡路里猎人', desc: '累计消耗 1,000 卡路里',    rarity: 'advanced', points: 25,  check: d => d.totalCalories >= 1000,    progress: d => ({ current: Math.min(d.totalCalories, 1000), target: 1000 }) },
  { id: 'lv_5',          icon: '&#9889;',   name: '崭露头角',   desc: '角色等级达到 Lv.5',        rarity: 'advanced', points: 30,  check: d => d.level >= 5,               progress: d => ({ current: Math.min(d.level, 5), target: 5 }) },
  { id: 'minutes_100',   icon: '&#9201;',   name: '时间管理者', desc: '累计运动 100 分钟',        rarity: 'advanced', points: 25,  check: d => d.totalMinutes >= 100,      progress: d => ({ current: Math.min(d.totalMinutes, 100), target: 100 }) },
  // 大师
  { id: 'streak_30',     icon: '&#127942;', name: '月度勇士',   desc: '连续运动 30 天',           rarity: 'master', points: 60,  check: d => d.streak >= 30,             progress: d => ({ current: Math.min(d.streak, 30), target: 30 }) },
  { id: 'steps_100k',    icon: '&#127749;', name: '环球旅者',   desc: '累计步数达到 100,000',      rarity: 'master', points: 50,  check: d => d.totalSteps >= 100000,     progress: d => ({ current: Math.min(d.totalSteps, 100000), target: 100000 }) },
  { id: 'workout_50',    icon: '&#127775;', name: '传奇战士',   desc: '累计完成 50 次训练',        rarity: 'master', points: 50,  check: d => d.totalWorkouts >= 50,      progress: d => ({ current: Math.min(d.totalWorkouts, 50), target: 50 }) },
  { id: 'calorie_10k',   icon: '&#128171;', name: '燃脂大师',   desc: '累计消耗 10,000 卡路里',    rarity: 'master', points: 50,  check: d => d.totalCalories >= 10000,   progress: d => ({ current: Math.min(d.totalCalories, 10000), target: 10000 }) },
  { id: 'lv_10',         icon: '&#128142;', name: '勇者无畏',   desc: '角色等级达到 Lv.10',        rarity: 'master', points: 60,  check: d => d.level >= 10,              progress: d => ({ current: Math.min(d.level, 10), target: 10 }) },
  { id: 'marathon',      icon: '&#127939;', name: '马拉松勇士', desc: '单次跑步超过 42 公里',      rarity: 'master', points: 80,  check: d => d.totalSteps >= 42000,      progress: d => ({ current: Math.min(d.totalSteps, 42000), target: 42000 }) },
  // 稀有
  { id: 'streak_100',    icon: '&#128293;', name: '钢铁之躯',   desc: '连续运动 100 天',           rarity: 'rare', points: 100, check: d => d.streak >= 100,            progress: d => ({ current: Math.min(d.streak, 100), target: 100 }) },
  { id: 'workout_200',   icon: '&#127942;', name: '千锤百炼',   desc: '累计完成 200 次训练',        rarity: 'rare', points: 100, check: d => d.totalWorkouts >= 200,     progress: d => ({ current: Math.min(d.totalWorkouts, 200), target: 200 }) },
  { id: 'calorie_100k',  icon: '&#127775;', name: '烈焰之心',   desc: '累计消耗 100,000 卡路里',    rarity: 'rare', points: 100, check: d => d.totalCalories >= 100000,  progress: d => ({ current: Math.min(d.totalCalories, 100000), target: 100000 }) },
  { id: 'steps_1m',      icon: '&#127751;', name: '环绕地球',   desc: '累计步数达到 1,000,000',     rarity: 'rare', points: 120, check: d => d.totalSteps >= 1000000,   progress: d => ({ current: Math.min(d.totalSteps, 1000000), target: 1000000 }) },
  { id: 'morning_10',    icon: '&#127749;', name: '晨跑先锋',   desc: '早上 6 点前运动 10 次',      rarity: 'rare', points: 80,  check: d => d.totalWorkouts >= 10,      progress: d => ({ current: Math.min(d.totalWorkouts, 10), target: 10 }) },
  // 隐藏
  { id: 'night_owl',     icon: '&#129412;', name: '夜猫子',     desc: '晚上 11 点后运动 5 次',      rarity: 'hidden', points: 60,  check: d => d.totalWorkouts >= 5,       progress: d => ({ current: Math.min(d.totalWorkouts, 5), target: 5 }) },
  { id: 'rain_warrior',  icon: '&#127783;', name: '雨中战士',   desc: '雨天运动 5 次',              rarity: 'hidden', points: 80,  check: d => d.totalWorkouts >= 5,       progress: d => ({ current: Math.min(d.totalWorkouts, 5), target: 5 }) },
  { id: 'perfectionist', icon: '&#11088;',  name: '完美主义者', desc: '一天内完成全部 3 个每日任务', rarity: 'hidden', points: 50,  check: d => d.questDone.walk && d.questDone.exercise && d.questDone.calorie, progress: d => ({ current: (d.questDone.walk?1:0) + (d.questDone.exercise?1:0) + (d.questDone.calorie?1:0), target: 3 }) },
  { id: 'speed_demon',   icon: '&#9889;',   name: '闪电侠',     desc: '一天内获得 150 EXP',         rarity: 'hidden', points: 70,  check: d => d.xp >= 150,               progress: d => ({ current: Math.min(d.xp % 150 + (d.xp >= 150 ? 150 : 0), 150), target: 150 }) },
];

const EQUIPMENT = {
  head: [
    { id: 'none',     icon: '&#10060;',  name: '无',       unlockLv: 0 },
    { id: 'headband', icon: '&#127913;', name: '运动头带', unlockLv: 2 },
    { id: 'helmet',   icon: '&#9937;',   name: '铁壁头盔', unlockLv: 5 },
    { id: 'crown',    icon: '&#128081;', name: '勇者之冠', unlockLv: 10 },
  ],
  body: [
    { id: 'none',   icon: '&#10060;',  name: '无',       unlockLv: 0 },
    { id: 'tshirt', icon: '&#128085;', name: '运动T恤',  unlockLv: 1 },
    { id: 'armor',  icon: '&#128737;', name: '轻甲',     unlockLv: 4 },
    { id: 'plate',  icon: '&#128736;', name: '重装铠甲', unlockLv: 8 },
  ],
  weapon: [
    { id: 'none',     icon: '&#10060;',  name: '无',         unlockLv: 0 },
    { id: 'dumbbell', icon: '&#129685;', name: '哑铃',       unlockLv: 2 },
    { id: 'sword',    icon: '&#9876;',   name: '运动之剑',   unlockLv: 5 },
    { id: 'axe',      icon: '&#129683;', name: '破纪录之斧', unlockLv: 10 },
  ],
};

const TITLES_ALL = [
  { id: 'starter',   name: '初出茅庐',   desc: '初始称号',          unlockLv: 1, classes: ['战士','游侠','贤者'] },
  { id: 'warrior_2', name: '见习战士',   desc: '战士 Lv.2 解锁',    unlockLv: 2, classes: ['战士'] },
  { id: 'ranger_2',  name: '丛林猎手',   desc: '游侠 Lv.2 解锁',    unlockLv: 2, classes: ['游侠'] },
  { id: 'sage_2',    name: '冥想学徒',   desc: '贤者 Lv.2 解锁',    unlockLv: 2, classes: ['贤者'] },
  { id: 'warrior_3', name: '铁壁守卫',   desc: '战士 Lv.3 解锁',    unlockLv: 3, classes: ['战士'] },
  { id: 'ranger_3',  name: '疾风行者',   desc: '游侠 Lv.3 解锁',    unlockLv: 3, classes: ['游侠'] },
  { id: 'sage_3',    name: '智慧使者',   desc: '贤者 Lv.3 解锁',    unlockLv: 3, classes: ['贤者'] },
  { id: 'warrior_4', name: '无畏战神',   desc: '战士 Lv.5 解锁',    unlockLv: 5, classes: ['战士'] },
  { id: 'ranger_4',  name: '幻影刺客',   desc: '游侠 Lv.5 解锁',    unlockLv: 5, classes: ['游侠'] },
  { id: 'sage_4',    name: '平衡守护者', desc: '贤者 Lv.5 解锁',    unlockLv: 5, classes: ['贤者'] },
  { id: 'streak_10', name: '不屈之魂',   desc: '连续运动 10 天解锁', unlockLv: 0, classes: ['战士','游侠','贤者'], streakReq: 10 },
  { id: 'streak_30', name: '钢铁意志',   desc: '连续运动 30 天解锁', unlockLv: 0, classes: ['战士','游侠','贤者'], streakReq: 30 },
];

// ═══════════════════════════════════════════════════
// 3. 数据模型（User / Task / Achievement）
// ═══════════════════════════════════════════════════

/** 创建 User 对象 */
function createDefaultData() {
  return {
    // ── 用户档案 ──
    profile: { name: '', charClass: '战士' },
    xp: 0,
    level: 1,
    totalWorkouts: 0,
    totalMinutes: 0,
    totalCalories: 0,
    totalSteps: 0,
    streak: 0,
    lastActiveDate: null,

    // ── 成就系统 ──
    badges: [],        // 已获得的 badge id
    badgeTimes: {},    // { [badgeId]: ISO string }

    // ── 装备系统 ──
    equipped: { head: 'none', body: 'tshirt', weapon: 'none' },
    activeTitle: '',

    // ── 每日任务状态（Task 对象，每天重置）──
    questState: { walk: 0, exercise: 0, calorie: 0 },
    questDone: { walk: false, exercise: false, calorie: false },
    questDate: null,
  };
}

// ═══════════════════════════════════════════════════
// 4. LocalStorage 持久化
// ═══════════════════════════════════════════════════

/** 加载用户数据，每日任务自动重置 */
function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultData();
    const data = Object.assign(createDefaultData(), JSON.parse(raw));
    const today = todayStr();
    if (data.questDate !== today) {
      data.questState  = { walk: 0, exercise: 0, calorie: 0 };
      data.questDone   = { walk: false, exercise: false, calorie: false };
      data.questDate   = today;
    }
    return data;
  } catch {
    return createDefaultData();
  }
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// ═══════════════════════════════════════════════════
// 5. 工具函数
// ═══════════════════════════════════════════════════

/** 今日日期 YYYY-MM-DD */
function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

/** 格式化数字：1000 → 1k，12345 → 1.2万 */
function formatNum(n) {
  if (n >= 10000) return (n / 10000).toFixed(1) + '万';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
  return String(n);
}

/** 格式化日期 ISO → YYYY-MM-DD */
function formatDate(iso) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 格式化日期简写 MM/DD */
function formatDateShort(iso) {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

/** 计算等级 */
function calcLevel(xp) { return Math.floor(xp / XP_PER_LEVEL) + 1; }

/** 当前等级内的经验 */
function xpInLevel(xp) { return xp % XP_PER_LEVEL; }

/** 升级所需总经验（当前→下一级） */
function xpToNextLevel(xp) { return XP_PER_LEVEL - xpInLevel(xp); }

/** 经验值公式：EXP = 步数×0.1 + 时长×2 + 卡路里×0.5 */
function calcXPFromActivity(steps, minutes, calories) {
  return Math.round(steps * XP_COEFF.steps + minutes * XP_COEFF.minutes + calories * XP_COEFF.calories);
}

/** 随机生成一个任务（每日推荐用） */
function generateRandomQuest() {
  const pool = [
    { name: '快走 3000 步',   target: 3000, unit: '步',     key: 'walk' },
    { name: '跑步 2 公里',    target: 4000, unit: '步',     key: 'walk' },
    { name: '跳绳 500 次',    target: 10,   unit: '分钟',   key: 'exercise' },
    { name: '力量训练 20 分', target: 20,   unit: '分钟',   key: 'exercise' },
    { name: '游泳 15 分钟',   target: 15,   unit: '分钟',   key: 'exercise' },
    { name: '消耗 200 卡',    target: 200,  unit: '卡路里', key: 'calorie' },
    { name: '消耗 500 卡',    target: 500,  unit: '卡路里', key: 'calorie' },
  ];
  return pool[Math.floor(Math.random() * pool.length)];
}

/** 获取称号 */
function getTitle(charClass, level) {
  const t = CLASS_TITLES[charClass] || CLASS_TITLES['战士'];
  return t[Math.min(level - 1, t.length - 1)];
}

// ═══════════════════════════════════════════════════
// 6. 核心业务逻辑
// ═══════════════════════════════════════════════════

/** 更新连续天数 */
function updateStreak(data) {
  const today = todayStr();
  if (data.lastActiveDate === today) return;
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  data.streak = data.lastActiveDate === yesterday ? data.streak + 1 : 1;
  data.lastActiveDate = today;
}

/** 增加经验值，返回 { leveledUp, newLevel, oldLevel } */
function addXP(data, amount) {
  const oldLevel = calcLevel(data.xp);
  data.xp += amount;
  data.level = calcLevel(data.xp);
  return { leveledUp: data.level > oldLevel, newLevel: data.level, oldLevel };
}

/** 检查并发放新成就 */
function checkBadges(data) {
  const newBadges = [];
  BADGES.forEach(b => {
    if (!data.badges.includes(b.id) && b.check(data)) {
      data.badges.push(b.id);
      data.badgeTimes[b.id] = new Date().toISOString();
      newBadges.push(b);
    }
  });
  return newBadges;
}

/** 检查称号是否解锁 */
function isTitleUnlocked(title, data) {
  if (title.unlockLv > 0 && data.level < title.unlockLv) return false;
  if (title.streakReq && data.streak < title.streakReq) return false;
  return true;
}

/** 获取装备槽已装备对象 */
function getEquippedItem(slot, data) {
  const id = data.equipped[slot] || 'none';
  return EQUIPMENT[slot].find(e => e.id === id) || EQUIPMENT[slot][0];
}

/** 完成每日任务 */
function completeQuest(data, questKey) {
  const qDef = DAILY_QUESTS.find(q => q.key === questKey);
  if (!qDef || data.questDone[questKey]) return null;

  // 补满进度
  data.questState[questKey] = qDef.target;
  data.questDone[questKey] = true;
  data.totalWorkouts += 1;
  if (questKey === 'walk')     data.totalSteps += qDef.target;
  if (questKey === 'exercise') data.totalMinutes += qDef.target;
  if (questKey === 'calorie')  data.totalCalories += qDef.target;

  updateStreak(data);
  const { leveledUp, newLevel } = addXP(data, QUEST_REWARD);
  const newBadges = checkBadges(data);
  saveData(data);

  return { leveledUp, newLevel, newBadges, questKey };
}

// ═══════════════════════════════════════════════════
// 7. 动画引擎
// ═══════════════════════════════════════════════════

/** 经验值数字滚动动画 */
function animateXPCounter(elementId, from, to, duration) {
  const el = document.getElementById(elementId);
  if (!el) return;
  const start = performance.now();
  const diff = to - from;

  function tick(now) {
    const t = Math.min((now - start) / duration, 1);
    const ease = 1 - Math.pow(1 - t, 3);
    el.textContent = Math.round(from + diff * ease);
    if (t < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

/** 进度条平滑动画 */
function animateProgressBar(elementId, targetPct, duration) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.style.transition = `width ${duration || 500}ms cubic-bezier(.25,.8,.25,1)`;
  el.style.width = targetPct + '%';
}

/** EXP 飘字动画：在元素上方飘出 "+50 EXP" */
function showXPFloat(anchorEl, amount) {
  const floater = document.createElement('span');
  floater.className = 'xp-float';
  floater.textContent = `+${amount} EXP`;

  // 定位到卡片内
  const card = anchorEl.closest('.quest-card') || anchorEl;
  card.style.position = 'relative';
  card.appendChild(floater);

  // 同时给经验条加一个 pop 效果
  const xpFill = document.getElementById('xpBarFill');
  if (xpFill) {
    xpFill.style.transition = 'width .3s ease, transform .15s';
    xpFill.style.transform = 'scaleY(1.4)';
    setTimeout(() => { xpFill.style.transform = 'scaleY(1)'; }, 200);
  }

  setTimeout(() => floater.remove(), 1100);
}

/** 任务完成打勾动画 */
function playCheckAnimation(card) {
  card.classList.add('animating');
  setTimeout(() => {
    card.classList.remove('animating');
    card.classList.add('completed');
  }, 350);
}

/** 获得徽章弹窗动画 */
function showBadgePopup(badge) {
  const overlay = document.createElement('div');
  overlay.className = 'badge-popup-overlay';
  overlay.innerHTML = `
    <div class="badge-popup-card">
      <div class="badge-popup-icon">${badge.icon}</div>
      <h3 class="badge-popup-title">获得成就！</h3>
      <p class="badge-popup-name">${badge.name}</p>
      <p class="badge-popup-desc">${badge.desc}</p>
      <span class="badge-popup-points">+${badge.points} 成就点</span>
    </div>
  `;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('active'));

  const close = () => {
    overlay.classList.remove('active');
    setTimeout(() => overlay.remove(), 350);
  };
  overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
  setTimeout(close, 3000);
}

/** 徽章网格解锁弹跳动画（用于 character.html） */
function animateBadgeUnlock(badgeId) {
  const items = document.querySelectorAll(`.badge-item`);
  items.forEach(item => {
    const icon = item.querySelector('.badge-icon');
    if (icon && !icon.classList.contains('earned')) return;
    // 延迟检查——页面可能需要重绘
    setTimeout(() => {
      const earnedIcon = item.querySelector('.badge-icon.earned');
      if (earnedIcon) {
        item.classList.add('just-earned');
        setTimeout(() => item.classList.remove('just-earned'), 700);
      }
    }, 100);
  });
}

/** 获取升级时新解锁的内容 */
function getNewUnlocks(newLevel, charClass) {
  const unlocks = [];
  // 新装备
  ['head', 'body', 'weapon'].forEach(slot => {
    EQUIPMENT[slot].forEach(item => {
      if (item.unlockLv === newLevel && item.id !== 'none') {
        unlocks.push({ icon: item.icon, text: `新装备：${item.name}` });
      }
    });
  });
  // 新称号
  TITLES_ALL.forEach(t => {
    if (t.unlockLv === newLevel && t.classes.includes(charClass)) {
      unlocks.push({ icon: '&#127942;', text: `新称号：${t.name}` });
    }
  });
  // 新成就（等级相关）
  BADGES.forEach(b => {
    if (b.check({ level: newLevel, totalWorkouts: 999, totalSteps: 999999, totalCalories: 99999, totalMinutes: 999, streak: 999, questDone: { walk: true, exercise: true, calorie: true }, xp: 999 })) {
      // 已通过 check 说明此等级可达
    }
  });
  return unlocks;
}

/** 升级烟花动画（含新解锁内容） */
function playLevelUpFireworks(newLevel, charClass) {
  const unlocks = getNewUnlocks(newLevel, charClass);
  const unlockHTML = unlocks.length ? `
    <div class="levelup-unlocks">
      ${unlocks.map(u => `
        <div class="levelup-unlock-item">
          <span class="levelup-unlock-icon">${u.icon}</span>
          <span class="levelup-unlock-text">${u.text}</span>
        </div>
      `).join('')}
    </div>
  ` : '';

  const overlay = document.createElement('div');
  overlay.className = 'levelup-overlay';
  overlay.innerHTML = `
    <div class="levelup-content">
      <div class="levelup-star">&#127775;</div>
      <h2 class="levelup-text">LEVEL UP!</h2>
      <p class="levelup-lv">Lv.${newLevel}</p>
      <p class="levelup-title">${getTitle(charClass, newLevel)}</p>
      ${unlockHTML}
    </div>
  `;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('active'));

  // 烟花粒子（两波）
  const colors = ['#FF6B35', '#FFB800', '#004E89', '#22c55e', '#a78bfa', '#f472b6'];
  const spawnParticles = (count, delay) => {
    setTimeout(() => {
      for (let i = 0; i < count; i++) {
        const p = document.createElement('div');
        p.className = 'firework-particle';
        p.style.setProperty('--x', (Math.random() - 0.5) * 350 + 'px');
        p.style.setProperty('--y', (Math.random() - 0.5) * 300 + 'px');
        p.style.background = colors[Math.floor(Math.random() * colors.length)];
        p.style.left = 30 + Math.random() * 40 + '%';
        p.style.top = 25 + Math.random() * 30 + '%';
        p.style.animationDelay = (Math.random() * 0.3) + 's';
        p.style.width = (4 + Math.random() * 5) + 'px';
        p.style.height = p.style.width;
        overlay.appendChild(p);
      }
    }, delay);
  };
  spawnParticles(25, 0);
  spawnParticles(15, 600);

  setTimeout(() => {
    overlay.classList.remove('active');
    setTimeout(() => overlay.remove(), 400);
  }, 3200);
}

// ═══════════════════════════════════════════════════
// 8. 首页渲染
// ═══════════════════════════════════════════════════

function renderAll(data) {
  renderTopBar(data);
  renderHeroCard(data);
  renderQuests(data);
  renderStats(data);
  renderProfile(data);
}

function renderTopBar(data) {
  const el = document.getElementById('topLevel');
  if (el) el.textContent = `Lv.${data.level}`;
}

function renderHeroCard(data) {
  const heroName = document.getElementById('heroName');
  if (heroName) heroName.textContent = data.profile.name || '冒险者';
  const heroTitle = document.getElementById('heroTitle');
  if (heroTitle) heroTitle.textContent = getTitle(data.profile.charClass, data.level);
  const lvBadge = document.getElementById('lvBadge');
  if (lvBadge) lvBadge.textContent = `Lv.${data.level}`;

  const xpFill = document.getElementById('xpBarFill');
  const xpLabel = document.getElementById('xpLabel');
  if (xpFill && xpLabel) {
    const current = xpInLevel(data.xp);
    const pct = current / XP_PER_LEVEL * 100;
    animateProgressBar('xpBarFill', pct, 600);
    xpLabel.textContent = `${current} / ${XP_PER_LEVEL} XP`;
  }
}

function renderQuests(data) {
  DAILY_QUESTS.forEach(q => {
    const card = document.querySelector(`.quest-card[data-quest="${q.key}"]`);
    if (!card) return;
    const val = Math.min(data.questState[q.key], q.target);
    const pct = val / q.target * 100;
    const progressEl = document.getElementById(q.progressEl);
    if (progressEl) progressEl.style.width = pct + '%';
    const textEl = document.getElementById(q.textEl);
    if (textEl) textEl.textContent = `${val} / ${q.target} ${q.unit}`;

    const btn = card.querySelector('.btn-check');
    if (data.questDone[q.key]) {
      card.classList.add('completed');
      if (btn) btn.disabled = true;
    } else {
      card.classList.remove('completed');
      if (btn) btn.disabled = false;
    }
  });
}

function renderStats(data) {
  const el = (id, val) => { const e = document.getElementById(id); if (e) e.textContent = val; };
  el('statStreak', data.streak);
  el('statMinutes', data.totalMinutes);
  el('statCalories', data.totalCalories);
}

function renderProfile(data) {
  const nameEl = document.getElementById('inputName');
  if (nameEl) nameEl.value = data.profile.name;
  const classEl = document.getElementById('selectClass');
  if (classEl) classEl.value = data.profile.charClass;
}

// ═══════════════════════════════════════════════════
// 9. 弹窗
// ═══════════════════════════════════════════════════

function showModal(icon, title, body) {
  const modalIcon = document.getElementById('modalIcon');
  const modalTitle = document.getElementById('modalTitle');
  const modalBody = document.getElementById('modalBody');
  if (modalIcon) modalIcon.textContent = icon;
  if (modalTitle) modalTitle.textContent = title;
  if (modalBody) modalBody.textContent = body;
  const overlay = document.getElementById('modalOverlay');
  if (overlay) overlay.classList.add('active');
}

// ═══════════════════════════════════════════════════
// 10. 首页初始化
// ═══════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
  // 仅在首页运行（检测 DOM 元素存在性）
  const questList = document.getElementById('questList');
  if (!questList) return;

  // 隐藏加载动画
  const splash = document.getElementById('splash');
  if (splash) setTimeout(() => splash.classList.add('hidden'), 800);

  const data = loadData();

  // Tab 切换
  document.querySelectorAll('.tab[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      const page = document.getElementById('page-' + btn.dataset.tab);
      if (page) page.classList.add('active');
    });
  });

  // 任务完成按钮
  document.querySelectorAll('.btn-check').forEach(btn => {
    btn.addEventListener('click', () => {
      const questKey = btn.closest('.quest-card')?.dataset.quest;
      if (!questKey) return;

      const result = completeQuest(data, questKey);
      if (!result) return;

      const card = document.querySelector(`.quest-card[data-quest="${questKey}"]`);

      // 1. EXP 飘字
      if (card) showXPFloat(card, QUEST_REWARD);

      // 2. 打勾动画
      if (card) playCheckAnimation(card);

      // 3. 经验条更新（延迟等飘字开始后）
      setTimeout(() => {
        renderQuests(data);
        renderTopBar(data);
        renderHeroCard(data);
        renderStats(data);
      }, 200);

      // 4. 徽章弹窗（延迟）
      if (result.newBadges.length) {
        setTimeout(() => showBadgePopup(result.newBadges[0]), 800);
      }

      // 5. 升级动画（烟花 + 新解锁内容）
      if (result.leveledUp) {
        setTimeout(() => playLevelUpFireworks(result.newLevel, data.profile.charClass), 400);
      }
    });
  });

  // 保存档案
  document.getElementById('btnSaveProfile')?.addEventListener('click', () => {
    data.profile.name = document.getElementById('inputName')?.value.trim() || '冒险者';
    data.profile.charClass = document.getElementById('selectClass')?.value || '战士';
    saveData(data);
    renderHeroCard(data);
  });

  // 弹窗关闭
  document.getElementById('btnCloseModal')?.addEventListener('click', () => {
    document.getElementById('modalOverlay')?.classList.remove('active');
  });

  // 快速操作
  document.getElementById('btnStart')?.addEventListener('click', () => {
    showModal('&#9654;', '开始运动', '运动追踪功能即将推出！');
  });
  document.getElementById('btnAchievement')?.addEventListener('click', () => {
    window.location.href = 'achievements.html';
  });
  document.getElementById('btnPK')?.addEventListener('click', () => {
    showModal('&#9876;', '好友 PK', '社交对战功能即将上线！');
  });

  renderAll(data);
});
