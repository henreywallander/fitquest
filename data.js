/* ================================================
   FitQuest - 数据可视化 (data.html)
   ================================================ */

// ── 模拟数据生成 ──────────────────────────────────

// 稳定的伪随机数（同一天生成相同数据）
function seededRandom(seed) {
  let s = seed;
  return function() {
    s = (s * 16807 + 0) % 2147483647;
    return s / 2147483647;
  };
}

function generateDailyData(days) {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = seededRandom(parseInt(today, 10));
  const data = [];
  const now = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dow = d.getDay();
    const isWeekend = dow === 0 || dow === 6;

    // 健身趋势：越近期数据越好（模拟进步）
    const progress = 1 + (days - i) / days * 0.3;

    // 周末运动量降低（休息日）
    const dayFactor = isWeekend ? 0.65 + rand() * 0.2 : 0.85 + rand() * 0.3;

    // 基础步数 4000~12000，受趋势和星期影响
    const steps = Math.floor((4000 + rand() * 8000) * dayFactor * progress);

    // 运动时长与步数正相关
    const minutes = Math.floor(steps / 250 * (0.8 + rand() * 0.4));

    // 卡路里与步数和时长正相关
    const calories = Math.floor(steps * 0.04 + minutes * 3 + rand() * 50);

    // 任务完成概率与运动量相关
    const questChance = steps > 5000 ? 0.7 : 0.3;
    const quests = Math.floor(rand() < questChance ? 2 + rand() * 2 : rand() * 2);

    data.push({
      date: d.toISOString().slice(0, 10),
      steps,
      minutes,
      calories,
      quests: Math.min(quests, 3),
    });
  }
  return data;
}

function generateBodyData(count) {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = seededRandom(parseInt(today, 10) + 100);
  const data = [];
  const now = new Date();
  let weight = 65 + rand() * 10;
  let fat = 18 + rand() * 6;
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i * 3);
    // 模拟减脂趋势：体重和体脂缓慢下降
    weight += (rand() - 0.6) * 0.3;
    fat += (rand() - 0.55) * 0.25;
    data.push({
      date: d.toISOString().slice(0, 10),
      weight: Math.max(40, Math.min(150, +weight.toFixed(1))),
      fat: Math.max(5, Math.min(50, +fat.toFixed(1))),
    });
  }
  return data;
}

// ── 全局状态 ──────────────────────────────────────

const daily90 = generateDailyData(90);
const daily7 = daily90.slice(-7);
const daily30 = daily90.slice(-30);
let bodyData = generateBodyData(10);
let bodyMetric = 'weight';

document.addEventListener('DOMContentLoaded', () => {
  const data = loadData();
  document.getElementById('topLevel').textContent = `Lv.${data.level}`;

  // 加载动画结束
  const splash = document.getElementById('splash');
  if (splash) setTimeout(() => splash.classList.add('hidden'), 800);

  renderWeekly();
  renderHeatmap();
  drawStepChart();
  drawBarChart();
  renderBodyChart();
  bindEvents();
});

// ── 1. 本周概览 ──────────────────────────────────

function renderWeekly() {
  const week = daily7;
  const prevWeek = daily90.slice(-14, -7); // 上一周数据
  const sum = (arr, key) => arr.reduce((s, d) => s + d[key], 0);

  const steps = sum(week, 'steps');
  const minutes = sum(week, 'minutes');
  const calories = sum(week, 'calories');
  const quests = sum(week, 'quests');

  document.getElementById('weekSteps').textContent = (steps / 1000).toFixed(1) + 'k';
  document.getElementById('weekMinutes').textContent = minutes + ' min';
  document.getElementById('weekCalories').textContent = calories + ' kcal';
  document.getElementById('weekQuests').textContent = quests;

  // 日期范围
  document.getElementById('weeklyRange').textContent =
    `${formatShort(week[0].date)} - ${formatShort(week[week.length - 1].date)}`;

  // 与上周对比（基于实际数据）
  const prevSteps = sum(prevWeek, 'steps') || 1;
  const prevMinutes = sum(prevWeek, 'minutes') || 1;
  const prevCalories = sum(prevWeek, 'calories') || 1;
  const prevQuests = sum(prevWeek, 'quests') || 1;

  setDelta('weekStepsDelta', Math.round((steps - prevSteps) / prevSteps * 100));
  setDelta('weekMinutesDelta', Math.round((minutes - prevMinutes) / prevMinutes * 100));
  setDelta('weekCaloriesDelta', Math.round((calories - prevCalories) / prevCalories * 100));
  setDelta('weekQuestsDelta', quests - prevQuests);
}

function setDelta(elId, val) {
  const el = document.getElementById(elId);
  if (val > 0) {
    el.textContent = `↑ ${val}%`;
    el.className = 'weekly-delta positive';
  } else if (val < 0) {
    el.textContent = `↓ ${Math.abs(val)}%`;
    el.className = 'weekly-delta negative';
  } else {
    el.textContent = '—';
    el.className = 'weekly-delta';
  }
}

// ── 2. 热力图 ────────────────────────────────────

function renderHeatmap() {
  const container = document.getElementById('heatmap');
  const labels = document.getElementById('heatmapLabels');
  container.innerHTML = '';
  labels.innerHTML = '';

  const dayLabels = ['日', '一', '二', '三', '四', '五', '六'];

  // 计算起始日（从最近的周日开始）
  const first = new Date(daily90[0].date);
  const startDay = first.getDay();
  const totalCells = daily90.length + startDay;

  // 周标签
  const weeks = Math.ceil(totalCells / 7);
  for (let w = 0; w < weeks; w++) {
    // 每行的行标签
  }

  // 创建格子
  for (let i = 0; i < totalCells; i++) {
    const cell = document.createElement('div');
    cell.className = 'heatmap-cell';

    if (i < startDay) {
      cell.classList.add('level-empty');
    } else {
      const d = daily90[i - startDay];
      if (d) {
        const level = getHeatLevel(d.steps);
        cell.classList.add('level-' + level);
        cell.dataset.date = d.date;
        cell.dataset.steps = d.steps;
        cell.dataset.minutes = d.minutes;
        cell.dataset.calories = d.calories;
      } else {
        cell.classList.add('level-empty');
      }
    }
    container.appendChild(cell);
  }

  // 行标签（星期几）
  dayLabels.forEach(l => {
    const lbl = document.createElement('span');
    lbl.className = 'heatmap-day-label';
    lbl.textContent = l;
    labels.appendChild(lbl);
  });

  // 悬停提示
  container.querySelectorAll('.heatmap-cell:not(.level-empty)').forEach(cell => {
    cell.addEventListener('mouseenter', e => {
      const tip = document.getElementById('heatmapTooltip');
      tip.innerHTML = `
        <strong>${cell.dataset.date}</strong><br>
        &#128095; ${cell.dataset.steps} 步 · &#9201; ${cell.dataset.minutes} 分钟 · &#128293; ${cell.dataset.calories} 卡
      `;
      tip.classList.add('active');
      const rect = cell.getBoundingClientRect();
      const wrapRect = document.querySelector('.heatmap-scroll').getBoundingClientRect();
      tip.style.left = (rect.left - wrapRect.left + rect.width / 2 - tip.offsetWidth / 2) + 'px';
      tip.style.top = (rect.top - wrapRect.top - tip.offsetHeight - 6) + 'px';
    });
    cell.addEventListener('mouseleave', () => {
      document.getElementById('heatmapTooltip').classList.remove('active');
    });
  });
}

function getHeatLevel(steps) {
  if (steps < 1000) return 0;
  if (steps < 3000) return 1;
  if (steps < 6000) return 2;
  if (steps < 10000) return 3;
  return 4;
}

// ── 3. Canvas 图表 ───────────────────────────────

function drawStepChart() {
  const canvas = document.getElementById('stepChart');
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);

  const data = daily7;
  const values = data.map(d => d.steps);
  const maxVal = Math.max(...values) * 1.2 || 1;
  const padding = { top: 20, right: 16, bottom: 36, left: 44 };
  const chartW = w - padding.left - padding.right;
  const chartH = h - padding.top - padding.bottom;

  // 网格线 + Y 轴标签
  ctx.strokeStyle = '#e5e7eb';
  ctx.lineWidth = 1;
  ctx.fillStyle = '#9ca3af';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'right';
  for (let i = 0; i <= 4; i++) {
    const y = padding.top + chartH * (1 - i / 4);
    const val = Math.round(maxVal * i / 4);
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(w - padding.right, y);
    ctx.stroke();
    ctx.fillText(val.toLocaleString(), padding.left - 6, y + 3);
  }

  // X 轴标签
  ctx.textAlign = 'center';
  data.forEach((d, i) => {
    const x = padding.left + (chartW / (data.length - 1)) * i;
    ctx.fillText(formatShort(d.date), x, h - 8);
  });

  // 渐变填充
  const gradient = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartH);
  gradient.addColorStop(0, 'rgba(255, 107, 53, 0.25)');
  gradient.addColorStop(1, 'rgba(255, 107, 53, 0.02)');

  // 填充区域
  ctx.beginPath();
  values.forEach((v, i) => {
    const x = padding.left + (chartW / (values.length - 1)) * i;
    const y = padding.top + chartH * (1 - v / maxVal);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.lineTo(padding.left + chartW, padding.top + chartH);
  ctx.lineTo(padding.left, padding.top + chartH);
  ctx.closePath();
  ctx.fillStyle = gradient;
  ctx.fill();

  // 折线
  ctx.beginPath();
  ctx.strokeStyle = '#FF6B35';
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  values.forEach((v, i) => {
    const x = padding.left + (chartW / (values.length - 1)) * i;
    const y = padding.top + chartH * (1 - v / maxVal);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  // 数据点
  values.forEach((v, i) => {
    const x = padding.left + (chartW / (values.length - 1)) * i;
    const y = padding.top + chartH * (1 - v / maxVal);
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#FF6B35';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
  });
}

function drawBarChart() {
  const canvas = document.getElementById('barChart');
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);

  // 只显示最近 14 天（30 条太密）
  const data = daily30.slice(-14);
  const values = data.map(d => d.minutes);
  const maxVal = Math.max(...values) * 1.2 || 1;
  const padding = { top: 20, right: 12, bottom: 36, left: 36 };
  const chartW = w - padding.left - padding.right;
  const chartH = h - padding.top - padding.bottom;
  const barGap = 4;
  const barW = (chartW / data.length) - barGap;

  // 网格
  ctx.strokeStyle = '#e5e7eb';
  ctx.lineWidth = 1;
  ctx.fillStyle = '#9ca3af';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'right';
  for (let i = 0; i <= 4; i++) {
    const y = padding.top + chartH * (1 - i / 4);
    const val = Math.round(maxVal * i / 4);
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(w - padding.right, y);
    ctx.stroke();
    ctx.fillText(val + 'm', padding.left - 4, y + 3);
  }

  // 柱状
  const gradient = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartH);
  gradient.addColorStop(0, '#004E89');
  gradient.addColorStop(1, '#1a7bc4');

  data.forEach((d, i) => {
    const x = padding.left + (chartW / data.length) * i + barGap / 2;
    const barH = chartH * (d.minutes / maxVal);
    const y = padding.top + chartH - barH;

    ctx.fillStyle = gradient;
    // 圆角柱
    const r = 3;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + barW - r, y);
    ctx.quadraticCurveTo(x + barW, y, x + barW, y + r);
    ctx.lineTo(x + barW, padding.top + chartH);
    ctx.lineTo(x, padding.top + chartH);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.fill();

    // X 标签（每隔几天显示）
    if (i % 3 === 0) {
      ctx.fillStyle = '#9ca3af';
      ctx.textAlign = 'center';
      ctx.fillText(formatShort(d.date), x + barW / 2, h - 8);
    }
  });
}

// ── 4. 身体数据 ──────────────────────────────────

function renderBodyChart() {
  const canvas = document.getElementById('bodyChart');
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  if (bodyData.length < 2) {
    ctx.fillStyle = '#9ca3af';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('暂无数据，点击"+ 记录"添加', w / 2, h / 2);
    updateBodyLatest();
    return;
  }

  const key = bodyMetric;
  const values = bodyData.map(d => d[key]);
  const minVal = Math.min(...values) * 0.98;
  const maxVal = Math.max(...values) * 1.02;
  const range = maxVal - minVal || 1;
  const padding = { top: 16, right: 16, bottom: 30, left: 36 };
  const chartW = w - padding.left - padding.right;
  const chartH = h - padding.top - padding.bottom;

  // Y 轴
  ctx.strokeStyle = '#e5e7eb';
  ctx.lineWidth = 1;
  ctx.fillStyle = '#9ca3af';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'right';
  for (let i = 0; i <= 3; i++) {
    const y = padding.top + chartH * (1 - i / 3);
    const val = (minVal + range * i / 3).toFixed(1);
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(w - padding.right, y);
    ctx.stroke();
    ctx.fillText(val, padding.left - 4, y + 3);
  }

  // X 轴
  ctx.textAlign = 'center';
  bodyData.forEach((d, i) => {
    if (i % Math.max(1, Math.floor(bodyData.length / 5)) === 0 || i === bodyData.length - 1) {
      const x = padding.left + (chartW / (bodyData.length - 1)) * i;
      ctx.fillText(formatShort(d.date), x, h - 6);
    }
  });

  // 填充
  const color = bodyMetric === 'weight' ? '#FF6B35' : '#004E89';
  const gradient = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartH);
  gradient.addColorStop(0, bodyMetric === 'weight' ? 'rgba(255,107,53,.2)' : 'rgba(0,78,137,.2)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');

  ctx.beginPath();
  values.forEach((v, i) => {
    const x = padding.left + (chartW / (values.length - 1)) * i;
    const y = padding.top + chartH * (1 - (v - minVal) / range);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  const lastX = padding.left + chartW;
  const firstX = padding.left;
  ctx.lineTo(lastX, padding.top + chartH);
  ctx.lineTo(firstX, padding.top + chartH);
  ctx.closePath();
  ctx.fillStyle = gradient;
  ctx.fill();

  // 折线
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  values.forEach((v, i) => {
    const x = padding.left + (chartW / (values.length - 1)) * i;
    const y = padding.top + chartH * (1 - (v - minVal) / range);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  // 数据点
  values.forEach((v, i) => {
    const x = padding.left + (chartW / (values.length - 1)) * i;
    const y = padding.top + chartH * (1 - (v - minVal) / range);
    ctx.beginPath();
    ctx.arc(x, y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
  });

  updateBodyLatest();
}

function updateBodyLatest() {
  const label = bodyMetric === 'weight' ? '当前体重' : '当前体脂率';
  const unit = bodyMetric === 'weight' ? ' kg' : '%';
  document.getElementById('bodyLatestLabel').textContent = label;
  if (bodyData.length) {
    document.getElementById('bodyLatestValue').textContent = bodyData[bodyData.length - 1][bodyMetric] + unit;
  } else {
    document.getElementById('bodyLatestValue').textContent = '--';
  }
}

// ── 事件绑定 ─────────────────────────────────────

function bindEvents() {
  // 身体数据 Tab
  document.querySelectorAll('.body-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.body-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      bodyMetric = btn.dataset.metric;
      renderBodyChart();
    });
  });

  // 添加身体数据
  document.getElementById('btnAddBody').addEventListener('click', () => {
    document.getElementById('inputWeight').value = '';
    document.getElementById('inputFat').value = '';
    if (bodyData.length) {
      document.getElementById('inputWeight').placeholder = bodyData[bodyData.length - 1].weight;
      document.getElementById('inputFat').placeholder = bodyData[bodyData.length - 1].fat;
    }
    document.getElementById('bodyModal').classList.add('active');
  });

  document.getElementById('btnCancelBody').addEventListener('click', () => {
    document.getElementById('bodyModal').classList.remove('active');
  });

  document.getElementById('btnSaveBody').addEventListener('click', () => {
    const w = parseFloat(document.getElementById('inputWeight').value);
    const f = parseFloat(document.getElementById('inputFat').value);
    if (isNaN(w) && isNaN(f)) {
      document.getElementById('bodyModal').classList.remove('active');
      return;
    }
    bodyData.push({
      date: new Date().toISOString().slice(0, 10),
      weight: isNaN(w) ? bodyData[bodyData.length - 1].weight : w,
      fat: isNaN(f) ? bodyData[bodyData.length - 1].fat : f,
    });
    document.getElementById('bodyModal').classList.remove('active');
    renderBodyChart();
  });

  // 弹窗背景关闭
  document.getElementById('bodyModal').addEventListener('click', e => {
    if (e.target === e.currentTarget) e.currentTarget.classList.remove('active');
  });

  // 窗口大小改变重绘
  window.addEventListener('resize', () => {
    drawStepChart();
    drawBarChart();
    renderBodyChart();
  });
}

// ── 工具 ─────────────────────────────────────────

function formatShort(iso) {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}
