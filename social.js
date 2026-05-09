/* ================================================
   FitQuest - 社交页逻辑 (social.html)
   ================================================ */

// ── 模拟数据 ──────────────────────────────────────

const AVATARS = [
  '&#128104;','&#128105;','&#129464;','&#128170;','&#129337;',
  '&#127939;','&#128526;','&#128522;','&#129299;','&#129463;',
  '&#128103;','&#129489;','&#129495;','&#129395;','&#129490;',
];

const NAMES = [
  '张伟','李娜','王磊','刘洋','陈思',
  '赵宇','周杰','吴芳','孙明','郑琪',
  '跑步小将','健身达人','瑜伽女神','铁人三项','单车骑士',
  '晨跑先锋','夜跑侠','游泳健将','跳绳高手','拳击手',
];

// 稳定的伪随机数生成器（同一天生成相同数据）
function seededRandom(seed) {
  let s = seed;
  return function() {
    s = (s * 16807 + 0) % 2147483647;
    return s / 2147483647;
  };
}

/** 生成排行榜 — 用当天日期做种子保证稳定性 */
function generateLeaderboard(type) {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const seed = parseInt(today, 10) + (type === 'friend' ? 0 : type === 'class' ? 1 : 2);
  const rand = seededRandom(seed);

  const count = type === 'friend' ? 12 : type === 'class' ? 18 : 20;
  const myRank = Math.floor(rand() * count);
  const entries = [];

  const myData = loadData();
  const myName = myData.profile.name || '冒险者';
  const mySteps = myData.totalSteps || 0;
  const myMinutes = myData.totalMinutes || 0;
  const myLevel = myData.level || 1;

  // 生成合理的运动数据分布
  const levelRanges = { friend: [1, 12], class: [1, 15], school: [1, 20] };
  const [lvMin, lvMax] = levelRanges[type];

  for (let i = 0; i < count; i++) {
    const lv = Math.floor(rand() * (lvMax - lvMin + 1)) + lvMin;
    // 等级越高，步数越多（加噪声）
    const baseSteps = lv * 3000 + Math.floor(rand() * 8000);
    const baseMinutes = lv * 15 + Math.floor(rand() * 60);

    if (i === myRank) {
      entries.push({
        rank: 0,
        avatar: '&#129464;',
        name: myName + ' (我)',
        steps: mySteps + Math.floor(rand() * 2000),
        minutes: myMinutes + Math.floor(rand() * 20),
        level: myLevel,
        isMe: true,
      });
    } else {
      entries.push({
        rank: 0,
        avatar: AVATARS[Math.floor(rand() * AVATARS.length)],
        name: NAMES[i % NAMES.length],
        steps: baseSteps,
        minutes: baseMinutes,
        level: lv,
        isMe: false,
      });
    }
  }

  entries.sort((a, b) => b.steps - a.steps);
  entries.forEach((e, idx) => e.rank = idx + 1);
  return entries;
}

/** 生成好友动态 */
function generateFeed() {
  const activities = [
    { action: '完成了晨跑',     dist: () => (3 + Math.random() * 7).toFixed(1) + ' 公里',   time: () => Math.floor(20 + Math.random() * 30) + ' 分钟' },
    { action: '做了一组深蹲',   dist: () => Math.floor(30 + Math.random() * 70) + ' 次',    time: () => Math.floor(10 + Math.random() * 15) + ' 分钟' },
    { action: '骑行打卡',       dist: () => Math.floor(8 + Math.random() * 20) + ' 公里',   time: () => Math.floor(25 + Math.random() * 40) + ' 分钟' },
    { action: '完成了 HIIT 训练', dist: () => Math.floor(20 + Math.random() * 20) + ' 分钟', time: () => Math.floor(20 + Math.random() * 20) + ' 分钟' },
    { action: '瑜伽练习',       dist: () => Math.floor(30 + Math.random() * 30) + ' 分钟',   time: () => Math.floor(30 + Math.random() * 30) + ' 分钟' },
    { action: '游泳训练',       dist: () => Math.floor(500 + Math.random() * 1500) + ' 米',  time: () => Math.floor(20 + Math.random() * 30) + ' 分钟' },
    { action: '跳绳挑战',       dist: () => Math.floor(500 + Math.random() * 1500) + ' 次',  time: () => Math.floor(15 + Math.random() * 20) + ' 分钟' },
    { action: '完成了力量训练', dist: () => '全身',                                           time: () => Math.floor(30 + Math.random() * 40) + ' 分钟' },
    { action: '公园散步',       dist: () => (2 + Math.random() * 4).toFixed(1) + ' 公里',    time: () => Math.floor(20 + Math.random() * 30) + ' 分钟' },
    { action: '夜跑打卡',       dist: () => (4 + Math.random() * 8).toFixed(1) + ' 公里',    time: () => Math.floor(25 + Math.random() * 35) + ' 分钟' },
    { action: '平板支撑挑战',   dist: () => Math.floor(60 + Math.random() * 180) + ' 秒',    time: () => Math.floor(5 + Math.random() * 15) + ' 分钟' },
    { action: '拳击训练',       dist: () => Math.floor(6 + Math.random() * 12) + ' 回合',    time: () => Math.floor(20 + Math.random() * 30) + ' 分钟' },
    { action: '爬楼梯训练',     dist: () => Math.floor(30 + Math.random() * 70) + ' 层',     time: () => Math.floor(15 + Math.random() * 25) + ' 分钟' },
    { action: '拉伸放松',       dist: () => '全身拉伸',                                       time: () => Math.floor(15 + Math.random() * 20) + ' 分钟' },
  ];

  const feed = [];
  const now = Date.now();

  for (let i = 0; i < 14; i++) {
    const act = activities[i];
    const dist = typeof act.dist === 'function' ? act.dist() : act.dist;
    const time = typeof act.time === 'function' ? act.time() : act.time;
    const minutesAgo = Math.floor(Math.random() * 2880) + 5;

    feed.push({
      id: 'feed_' + i,
      avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)],
      name: NAMES[i % NAMES.length],
      action: act.action,
      detail: `${dist} · ${time}`,
      time: now - minutesAgo * 60000,
      likes: Math.floor(Math.random() * 30),
      comments: Math.floor(Math.random() * 8),
      liked: false,
    });
  }

  feed.sort((a, b) => b.time - a.time);
  return feed;
}

// ── 全局状态 ──────────────────────────────────────

let currentBoard = 'friend';
let boards = {
  friend: generateLeaderboard('friend'),
  class: generateLeaderboard('class'),
  school: generateLeaderboard('school'),
};
let feed = generateFeed();

// ── 渲染 ──────────────────────────────────────────

function renderLeaderboard(type) {
  const list = document.getElementById('leaderboardList');
  const entries = boards[type];
  const medalIcons = ['', '&#129351;', '&#129352;', '&#129353;'];

  // 使用 DocumentFragment 减少 DOM 回流
  const fragment = document.createDocumentFragment();
  entries.forEach(entry => {
    const el = document.createElement('div');
    el.className = 'lb-row' + (entry.isMe ? ' lb-me' : '');
    el.innerHTML = `
      <span class="lb-rank">${medalIcons[entry.rank] || entry.rank}</span>
      <span class="lb-avatar">${entry.avatar}</span>
      <div class="lb-info">
        <span class="lb-name">${entry.name}</span>
        <span class="lb-stats">&#128095; ${formatNum(entry.steps)} 步 · &#9201; ${entry.minutes} 分钟</span>
      </div>
      <span class="lb-lv">Lv.${entry.level}</span>
    `;
    fragment.appendChild(el);
  });
  list.innerHTML = '';
  list.appendChild(fragment);
}

function renderFeed() {
  const list = document.getElementById('feedList');
  const fragment = document.createDocumentFragment();

  feed.forEach(item => {
    const el = document.createElement('div');
    el.className = 'feed-card';
    el.innerHTML = `
      <div class="feed-header">
        <span class="feed-avatar">${item.avatar}</span>
        <div class="feed-meta">
          <span class="feed-name">${item.name}</span>
          <span class="feed-time">${timeAgo(item.time)}</span>
        </div>
      </div>
      <div class="feed-body">
        <p class="feed-action">${item.action}</p>
        <p class="feed-detail">${item.detail}</p>
      </div>
      <div class="feed-footer">
        <button class="feed-btn like-btn${item.liked ? ' liked' : ''}" data-id="${item.id}">
          <span>${item.liked ? '&#128151;' : '&#128420;'}</span>
          <span class="like-count">${item.likes}</span>
        </button>
        <button class="feed-btn comment-btn" data-id="${item.id}">
          <span>&#128172;</span>
          <span>${item.comments}</span>
        </button>
      </div>
    `;
    fragment.appendChild(el);
  });
  list.innerHTML = '';
  list.appendChild(fragment);

  // 点赞（事件委托）
  list.addEventListener('click', e => {
    const likeBtn = e.target.closest('.like-btn');
    if (likeBtn) {
      const item = feed.find(f => f.id === likeBtn.dataset.id);
      if (!item) return;
      item.liked = !item.liked;
      item.likes += item.liked ? 1 : -1;
      likeBtn.classList.toggle('liked', item.liked);
      likeBtn.querySelector('span:first-child').innerHTML = item.liked ? '&#128151;' : '&#128420;';
      likeBtn.querySelector('.like-count').textContent = item.likes;
      return;
    }
    const commentBtn = e.target.closest('.comment-btn');
    if (commentBtn) {
      const item = feed.find(f => f.id === commentBtn.dataset.id);
      if (!item) return;
      const text = prompt(`对 ${item.name} 说点什么：`);
      if (!text) return;
      item.comments += 1;
      commentBtn.querySelector('span:last-child').textContent = item.comments;
    }
  });
}

// ── PK 弹窗 ──────────────────────────────────────

function openPKModal() {
  const list = document.getElementById('pkList');
  const fragment = document.createDocumentFragment();
  boards.friend.filter(e => !e.isMe).slice(0, 5).forEach(op => {
    const el = document.createElement('div');
    el.className = 'pk-option';
    el.innerHTML = `
      <span class="pk-option-avatar">${op.avatar}</span>
      <span class="pk-option-name">${op.name} · Lv.${op.level}</span>
    `;
    el.addEventListener('click', () => {
      document.getElementById('pkModal').classList.remove('active');
      showInfo('&#9876;', 'PK 已发起！', `向 ${op.name} 发起了运动 PK，等待对方接受！`);
    });
    fragment.appendChild(el);
  });
  list.innerHTML = '';
  list.appendChild(fragment);
  document.getElementById('pkModal').classList.add('active');
}

function showInfo(icon, title, body) {
  document.getElementById('infoModalIcon').innerHTML = icon;
  document.getElementById('infoModalTitle').textContent = title;
  document.getElementById('infoModalBody').textContent = body;
  document.getElementById('infoModal').classList.add('active');
}

// ── 工具 ─────────────────────────────────────────

function formatNum(n) {
  if (n >= 10000) return (n / 10000).toFixed(1) + '万';
  return n.toLocaleString();
}

function timeAgo(ts) {
  const diff = Math.floor((Date.now() - ts) / 60000);
  if (diff < 1) return '刚刚';
  if (diff < 60) return diff + ' 分钟前';
  const hours = Math.floor(diff / 60);
  if (hours < 24) return hours + ' 小时前';
  return Math.floor(hours / 24) + ' 天前';
}

// ── 初始化 ────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  const data = loadData();
  document.getElementById('topLevel').textContent = `Lv.${data.level}`;

  // 加载动画结束
  const splash = document.getElementById('splash');
  if (splash) setTimeout(() => splash.classList.add('hidden'), 800);

  // Tab 切换
  document.querySelectorAll('.social-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.social-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentBoard = btn.dataset.board;
      renderLeaderboard(currentBoard);
    });
  });

  // 快速操作
  document.getElementById('btnPK').addEventListener('click', openPKModal);
  document.getElementById('btnAddFriend').addEventListener('click', () => {
    showInfo('&#128100;', '添加好友', '好友搜索功能即将上线，敬请期待！');
  });
  document.getElementById('btnTeam').addEventListener('click', () => {
    showInfo('&#129309;', '创建组队', '组队运动功能开发中，快来邀请好友一起锻炼！');
  });

  // 弹窗关闭
  document.getElementById('btnClosePK').addEventListener('click', () => {
    document.getElementById('pkModal').classList.remove('active');
  });
  document.getElementById('btnCloseInfo').addEventListener('click', () => {
    document.getElementById('infoModal').classList.remove('active');
  });

  ['pkModal', 'infoModal'].forEach(id => {
    document.getElementById(id).addEventListener('click', e => {
      if (e.target === e.currentTarget) e.currentTarget.classList.remove('active');
    });
  });

  renderLeaderboard(currentBoard);
  renderFeed();
});
