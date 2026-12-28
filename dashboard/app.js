/* Playwright QA Automation Dashboard — Dual-Style Interactive Logic */

const state = {
  data: null,
  selectedProject: 'all',
  selectedTag: 'all',
  selectedStatus: 'all',
  searchQuery: '',
};

const PROJECT_META = {
  api: { code: 'API', emoji: '⚡', cls: 'sticker-gold' },
  chromium: { code: 'CR', emoji: '🌐', cls: 'sticker-cyan' },
  firefox: { code: 'FF', emoji: '🦊', cls: 'sticker-orange' },
  webkit: { code: 'WK', emoji: '🧭', cls: 'sticker-violet' },
  'mobile-chrome': { code: 'MOB', emoji: '📱', cls: 'sticker-pink' },
};

const TAG_CLASS_MAP = {
  '@smoke': 'tag-smoke',
  '@regression': 'tag-regression',
  '@api': 'tag-api',
  '@security': 'tag-security',
  '@auth': 'tag-auth',
  '@catalog': 'tag-catalog',
  '@checkout': 'tag-checkout',
  '@hybrid': 'tag-hybrid',
  '@mock': 'tag-mock',
};

const BURST_COLORS = ['#ff2ea6', '#ff9900', '#ffe600', '#00e5a0', '#00d4ff', '#b24bff'];

const FAVICON_PRO =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='pg' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%230f766e'/%3E%3Cstop offset='100%25' stop-color='%23042f2e'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='16' fill='url(%23pg)'/%3E%3Cpath d='M19 33l9 9 18-20' fill='none' stroke='%235eead4' stroke-width='6.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E";

const FAVICON_RAINBOW =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%23ff2ea6'/%3E%3Cstop offset='35%25' stop-color='%23ff9900'/%3E%3Cstop offset='68%25' stop-color='%2300e5ff'/%3E%3Cstop offset='100%25' stop-color='%239b4dff'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='18' fill='url(%23g)'/%3E%3Cpath d='M32 50S13 38.2 13 24.5C13 18 18.1 13 24.4 13c3.6 0 6.5 1.8 7.6 4.4 1.1-2.6 4-4.4 7.6-4.4C45.9 13 51 18 51 24.5 51 38.2 32 50 32 50z' fill='%23fff'/%3E%3C/svg%3E";

function isRainbowMode() {
  return document.documentElement.getAttribute('data-style') === 'rainbow';
}

function formatDuration(ms) {
  const n = Number(ms) || 0;
  if (n < 1000) return `${Math.round(n)}ms`;
  const sec = n / 1000;
  if (sec < 60) return `${sec.toFixed(1)}s`;
  const mins = Math.floor(sec / 60);
  const rem = Math.round(sec % 60);
  return `${mins}m ${rem}s`;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(d);
}

/* Style (Professional <-> Rainbow), Theme (Light/Dark), and Sparkles Controls */
function initStyleThemeAndSparkles() {
  const html = document.documentElement;
  const styleBtn = document.getElementById('styleToggle');
  const styleLabel = document.getElementById('styleToggleLabel');
  const themeBtn = document.getElementById('themeToggle');
  const sparkleBtn = document.getElementById('sparkleToggle');
  const mascot = document.getElementById('mascotTrigger');
  const favicon = document.getElementById('faviconLink');

  function syncStyleUI() {
    const rainbow = isRainbowMode();
    styleBtn.setAttribute('aria-pressed', String(rainbow));
    styleLabel.textContent = rainbow ? 'Business Mode' : 'Rainbow Mode';
    styleBtn.title = rainbow
      ? 'Switch back to Business Mode view'
      : 'Switch to Lisa Frank-inspired Rainbow HQ mode';
    document.title = rainbow
      ? 'Playwright Rainbow HQ · Zara Zsembery QA Dashboard'
      : 'Zara Zsembery · Playwright QA Automation Dashboard';
    if (favicon) {
      favicon.href = rainbow ? FAVICON_RAINBOW : FAVICON_PRO;
    }
    if (mascot) {
      mascot.title = rainbow ? 'Click for extra holographic sparkles!' : 'Back to top';
    }
  }

  function syncSparkleBtn() {
    const on = html.getAttribute('data-sparkles') !== 'off';
    sparkleBtn.setAttribute('aria-pressed', String(on));
    sparkleBtn.querySelector('.pill-label').textContent = on ? 'Sparkles On' : 'Sparkles Off';
  }

  styleBtn.addEventListener('click', (e) => {
    const next = isRainbowMode() ? 'professional' : 'rainbow';
    html.setAttribute('data-style', next);
    try {
      localStorage.setItem('qa-dashboard-style', next);
    } catch (_) {}
    syncStyleUI();
    if (state.data) {
      renderProjects(state.data);
      renderSpecTable();
    }
    if (next === 'rainbow') {
      spawnSparkleBurst(e.clientX || window.innerWidth - 100, e.clientY || 64, 14);
    }
  });

  themeBtn.addEventListener('click', (e) => {
    const current = html.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    try {
      localStorage.setItem('lf-qa-theme', next);
    } catch (_) {}
    spawnSparkleBurst(e.clientX || window.innerWidth - 160, e.clientY || 64);
  });

  sparkleBtn.addEventListener('click', (e) => {
    const on = html.getAttribute('data-sparkles') !== 'off';
    const next = on ? 'off' : 'on';
    html.setAttribute('data-sparkles', next);
    try {
      localStorage.setItem('lf-qa-sparkles', next);
    } catch (_) {}
    syncSparkleBtn();
    if (next === 'on') {
      spawnSparkleBurst(e.clientX, e.clientY);
    }
  });

  mascot.addEventListener('click', (e) => {
    spawnSparkleBurst(e.clientX, e.clientY, 12);
  });

  document.querySelectorAll('.lf-sticker').forEach((sticker) => {
    sticker.addEventListener('click', (e) => spawnSparkleBurst(e.clientX, e.clientY, 8));
  });

  syncStyleUI();
  syncSparkleBtn();
  populateAmbientSparkles();
  initSparkleCursorTrail();
}

function populateAmbientSparkles() {
  const field = document.getElementById('sparkleField');
  if (!field) return;

  const stars = [
    { top: '8%', left: '3%', size: 22, color: '#ff2ea6', delay: '0s', dur: '2.8s' },
    { top: '14%', left: '16%', size: 16, color: '#ffffff', delay: '0.7s', dur: '3.4s' },
    { top: '11%', left: '46%', size: 18, color: '#ffe600', delay: '1.2s', dur: '3.1s' },
    { top: '9%', left: '84%', size: 20, color: '#00e5ff', delay: '0.4s', dur: '2.9s' },
    { top: '17%', left: '96%', size: 22, color: '#b24bff', delay: '1.6s', dur: '3.3s' },
    { top: '28%', left: '2%', size: 19, color: '#00e5a0', delay: '1.9s', dur: '3.5s' },
    { top: '33%', left: '95%', size: 17, color: '#ff7a18', delay: '0.8s', dur: '2.7s' },
    { top: '42%', left: '5%', size: 15, color: '#ffe600', delay: '2.2s', dur: '3.2s' },
    { top: '48%', left: '97%', size: 21, color: '#ff2ea6', delay: '0.3s', dur: '3.0s' },
    { top: '57%', left: '3%', size: 20, color: '#00d4ff', delay: '1.4s', dur: '3.6s' },
    { top: '63%', left: '94%', size: 18, color: '#ffffff', delay: '2.0s', dur: '2.9s' },
    { top: '72%', left: '6%', size: 16, color: '#b24bff', delay: '0.6s', dur: '3.4s' },
    { top: '78%', left: '96%', size: 22, color: '#00e5a0', delay: '1.1s', dur: '3.1s' },
    { top: '88%', left: '4%', size: 18, color: '#ff2ea6', delay: '1.7s', dur: '2.8s' },
    { top: '91%', left: '52%', size: 16, color: '#00e5ff', delay: '0.9s', dur: '3.5s' },
    { top: '87%', left: '92%', size: 20, color: '#ffe600', delay: '2.4s', dur: '3.0s' },
  ];

  field.innerHTML = stars
    .map(
      (s) => `
      <svg
        class="ambient-star"
        viewBox="0 0 24 24"
        style="top:${s.top};left:${s.left};color:${s.color};--size:${s.size}px;--delay:${s.delay};--dur:${s.dur};"
      >
        <path d="M12 1l2.8 8.2L23 12l-8.2 2.8L12 23l-2.8-8.2L1 12l8.2-2.8z" fill="currentColor" />
      </svg>`
    )
    .join('');
}

function initSparkleCursorTrail() {
  let lastSpawn = 0;
  let colorIdx = 0;

  window.addEventListener(
    'pointermove',
    (e) => {
      if (!isRainbowMode()) return;
      if (document.documentElement.getAttribute('data-sparkles') === 'off') return;
      const now = performance.now();
      if (now - lastSpawn < 55) return;
      lastSpawn = now;

      const color = BURST_COLORS[colorIdx % BURST_COLORS.length];
      colorIdx += 1;

      const el = document.createElement('span');
      el.className = 'trail-star';
      el.style.left = `${e.clientX + (Math.random() - 0.5) * 14}px`;
      el.style.top = `${e.clientY + (Math.random() - 0.5) * 14}px`;
      el.style.color = color;
      el.innerHTML =
        '<svg viewBox="0 0 24 24" width="14" height="14"><path d="M12 1l2.8 8.2L23 12l-8.2 2.8L12 23l-2.8-8.2L1 12l8.2-2.8z" fill="currentColor"/></svg>';
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 660);
    },
    { passive: true }
  );
}

function spawnSparkleBurst(x, y, count = 12) {
  if (!isRainbowMode()) return;
  if (document.documentElement.getAttribute('data-sparkles') === 'off') return;
  if (!x && !y) return;

  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const dist = 38 + Math.random() * 52;
    const tx = `${Math.round(Math.cos(angle) * dist)}px`;
    const ty = `${Math.round(Math.sin(angle) * dist)}px`;
    const color = BURST_COLORS[i % BURST_COLORS.length];

    const el = document.createElement('span');
    el.className = 'burst-star';
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.color = color;
    el.style.setProperty('--tx', tx);
    el.style.setProperty('--ty', ty);
    el.innerHTML =
      '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 1l2.8 8.2L23 12l-8.2 2.8L12 23l-2.8-8.2L1 12l8.2-2.8z" fill="currentColor"/></svg>';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 780);
  }
}

/* Render Dashboard Data */
function renderHeroAndKpis(data) {
  const { meta, summary, projects } = data;

  if (meta.repoUrl) {
    document.getElementById('repoLinkBtn').href = meta.repoUrl;
    document.getElementById('readmeLinkBtn').href = `${meta.repoUrl}#readme`;
  }

  const reportBtn = document.getElementById('htmlReportBtn');
  const reportLabel = document.getElementById('htmlReportBtnLabel');
  if (meta.reportUrl) {
    reportBtn.href = meta.reportUrl;
    reportLabel.textContent = 'Open Latest HTML Test Report';
    reportBtn.title = 'Open the merged Playwright HTML report published by Nightly Regression';
  } else {
    reportBtn.href = meta.nightlyUrl || meta.runUrl || `${meta.repoUrl}/actions`;
    reportLabel.textContent = 'Open Latest HTML Test Report';
    reportBtn.title = 'View latest Nightly Regression HTML report artifact on GitHub Actions';
  }

  // Status badge
  const modeBadge = document.getElementById('modeBadge');
  const modeBadgeText = document.getElementById('modeBadgeText');
  const hasFailures = summary.failed > 0;
  modeBadge.classList.toggle('has-failures', hasFailures);

  if (hasFailures) {
    modeBadgeText.textContent = `${summary.failed} Failing · Attention Needed`;
  } else if (meta.mode === 'live') {
    modeBadgeText.textContent = 'Live CI · All Suites Passing';
  } else {
    modeBadgeText.textContent = 'Baseline Snapshot · All Suites Passing';
  }

  document.getElementById('workflowChip').textContent = meta.workflow || 'Playwright CI';

  // Gauge ring
  const circumference = 2 * Math.PI * 74;
  const offset = circumference * (1 - Math.min(100, Math.max(0, summary.passRate)) / 100);
  const progressCircle = document.getElementById('gaugeProgress');
  progressCircle.style.strokeDasharray = String(circumference);
  requestAnimationFrame(() => {
    progressCircle.style.strokeDashoffset = String(offset);
  });

  document.getElementById('passRateValue').textContent = `${summary.passRate}%`;
  document.getElementById('passRateSub').textContent = `${summary.passed + summary.flaky} / ${summary.total} passing`;

  // KPI cards
  document.getElementById('kpiTotal').textContent = String(summary.total);
  const parts = [`${summary.passed} passed`];
  if (summary.failed) parts.push(`${summary.failed} failed`);
  if (summary.flaky) parts.push(`${summary.flaky} flaky`);
  if (summary.skipped) parts.push(`${summary.skipped} skipped`);
  document.getElementById('kpiBreakdown').textContent = parts.join(' · ');

  document.getElementById('kpiSpecs').textContent = String(summary.uniqueSpecs);
  document.getElementById('kpiSuites').textContent = `Across ${summary.suiteCount} suites & ${summary.tagCount} tags`;

  document.getElementById('kpiDuration').textContent = formatDuration(summary.totalDurationMs);
  document.getElementById('kpiAvgDuration').textContent = `Avg ${formatDuration(summary.avgDurationMs)} per execution`;

  document.getElementById('kpiProjects').textContent = String(projects.length);

  // Footer
  document.getElementById('footerUpdated').textContent = `Updated: ${formatDate(meta.generatedAt)}`;
  const commitEl = document.getElementById('footerCommit');
  if (meta.commit && meta.commitUrl) {
    commitEl.innerHTML = `Branch: <code>${escapeHtml(meta.branch)}</code> · Commit <a href="${escapeHtml(meta.commitUrl)}" target="_blank" rel="noopener noreferrer"><code>${escapeHtml(meta.commit)}</code></a>`;
  } else {
    commitEl.innerHTML = `Branch: <code>${escapeHtml(meta.branch || 'main')}</code>`;
  }
}

function renderProjects(data) {
  const grid = document.getElementById('projectGrid');
  const clearBtn = document.getElementById('clearProjectBtn');
  clearBtn.classList.toggle('hidden', state.selectedProject === 'all');
  const rainbow = isRainbowMode();

  grid.innerHTML = data.projects
    .map((proj) => {
      const meta = PROJECT_META[proj.id] || { code: 'TEST', emoji: '✨', cls: 'sticker-violet' };
      const rate = proj.total ? Math.round(((proj.passed + proj.flaky) / proj.total) * 100) : 0;
      const isActive = state.selectedProject === proj.id;
      const badgeContent = rainbow ? meta.emoji : meta.code;
      return `
        <button
          type="button"
          class="project-card holo-card ${isActive ? 'active' : ''}"
          data-project="${escapeHtml(proj.id)}"
          aria-pressed="${isActive}"
        >
          <div class="project-top">
            <span class="project-badge ${meta.cls}" aria-hidden="true">${badgeContent}</span>
            <span class="project-rate ${proj.failed ? 'has-fail' : ''}">${rate}%</span>
          </div>
          <div class="project-name">${escapeHtml(proj.label)}</div>
          <div class="project-stats">${proj.passed}/${proj.total} passed · ${formatDuration(proj.durationMs)}</div>
          <div class="mini-bar">
            <div class="mini-bar-fill" style="width:${rate}%"></div>
          </div>
        </button>`;
    })
    .join('');

  grid.querySelectorAll('.project-card').forEach((card) => {
    card.addEventListener('click', (e) => {
      const id = card.getAttribute('data-project');
      state.selectedProject = state.selectedProject === id ? 'all' : id;
      renderProjects(state.data);
      renderSpecTable();
      spawnSparkleBurst(e.clientX, e.clientY, 6);
    });
  });
}

function renderSuites(data) {
  const list = document.getElementById('suiteList');
  const repoUrl = data.meta.repoUrl;

  list.innerHTML = data.suites
    .map((suite) => {
      const rate = suite.total ? Math.round(((suite.passed + suite.flaky) / suite.total) * 100) : 0;
      const fileUrl = `${repoUrl}/blob/main/${suite.file}`;
      return `
        <div class="suite-item">
          <div class="suite-row">
            <a class="suite-title-link" href="${escapeHtml(fileUrl)}" target="_blank" rel="noopener noreferrer">
              ${escapeHtml(suite.name)}
            </a>
            <span class="suite-count">${suite.passed}/${suite.total} passed</span>
          </div>
          <div class="suite-meta">
            <span>${escapeHtml(suite.file)}</span>
            <span>·</span>
            <span>${suite.specCount} specs</span>
            <span>·</span>
            <span>${formatDuration(suite.durationMs)}</span>
          </div>
          <div class="mini-bar">
            <div class="mini-bar-fill" style="width:${rate}%"></div>
          </div>
        </div>`;
    })
    .join('');
}

function renderTagBar(data) {
  const bar = document.getElementById('tagBar');
  const items = [{ name: 'all', label: 'All Tags', count: data.summary.total }].concat(
    data.tags.map((t) => ({ name: t.name, label: t.name, count: t.count }))
  );

  bar.innerHTML = items
    .map(
      (item) => `
      <button
        type="button"
        class="tag-pill ${state.selectedTag === item.name ? 'active' : ''}"
        data-tag="${escapeHtml(item.name)}"
      >
        <span>${escapeHtml(item.label)}</span>
        <span class="tag-count">${item.count}</span>
      </button>`
    )
    .join('');

  bar.querySelectorAll('.tag-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedTag = btn.getAttribute('data-tag');
      renderTagBar(state.data);
      renderSpecTable();
    });
  });
}

function renderSpecTable() {
  const tbody = document.getElementById('specTableBody');
  const emptyState = document.getElementById('emptyState');
  const countEl = document.getElementById('explorerCount');
  const query = state.searchQuery.trim().toLowerCase();
  const repoUrl = state.data.meta.repoUrl;
  const rainbow = isRainbowMode();

  const filtered = state.data.executions.filter((exec) => {
    if (state.selectedProject !== 'all' && exec.project !== state.selectedProject) return false;
    if (state.selectedStatus !== 'all' && exec.status !== state.selectedStatus) return false;
    if (state.selectedTag !== 'all' && !exec.tags.includes(state.selectedTag)) return false;
    if (query) {
      const hay = `${exec.title} ${exec.suite} ${exec.file} ${exec.project} ${exec.tags.join(' ')}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const filtersActive =
    state.selectedProject !== 'all' ||
    state.selectedTag !== 'all' ||
    state.selectedStatus !== 'all' ||
    query.length > 0;

  countEl.textContent = filtersActive
    ? `Showing ${filtered.length} of ${state.data.executions.length} executions`
    : `Showing all ${filtered.length} test executions across ${state.data.projects.length} projects`;

  if (filtered.length === 0) {
    tbody.innerHTML = '';
    emptyState.classList.remove('hidden');
    return;
  }

  emptyState.classList.add('hidden');

  const statusIcons = {
    passed: '✓',
    failed: '✕',
    flaky: '!',
    skipped: '○',
  };

  tbody.innerHTML = filtered
    .map((exec) => {
      const fileUrl = `${repoUrl}/blob/main/${exec.file}`;
      const projMeta = PROJECT_META[exec.project] || { code: 'TEST', emoji: '✨' };
      const tagsHtml = exec.tags
        .map((tag) => {
          const cls = TAG_CLASS_MAP[tag] || 'tag-default';
          return `<span class="mini-tag ${cls}">${escapeHtml(tag)}</span>`;
        })
        .join('');

      const retryNote = exec.retries > 0 ? ` · ${exec.retries} retry` : '';
      const projPrefix = rainbow ? `<span aria-hidden="true">${projMeta.emoji}</span>` : '';

      return `
        <tr>
          <td>
            <span class="status-badge status-${escapeHtml(exec.status)}">
              <span aria-hidden="true">${statusIcons[exec.status] || '•'}</span>
              <span>${escapeHtml(exec.status)}</span>
            </span>
          </td>
          <td>
            <div class="spec-title">${escapeHtml(exec.title)}</div>
            <div class="spec-sub">
              ${escapeHtml(exec.suite)} ·
              <a href="${escapeHtml(fileUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(exec.file)}</a>
            </div>
          </td>
          <td>
            <span class="proj-pill">
              ${projPrefix}
              <span>${escapeHtml(exec.project)}</span>
            </span>
          </td>
          <td><div class="spec-tags">${tagsHtml}</div></td>
          <td class="col-right duration-cell">${formatDuration(exec.durationMs)}${retryNote}</td>
        </tr>`;
    })
    .join('');
}

function initFilters() {
  const searchInput = document.getElementById('searchInput');
  const clearProjectBtn = document.getElementById('clearProjectBtn');
  const resetBtn = document.getElementById('resetFiltersBtn');
  const statusBtns = document.querySelectorAll('.status-pills .filter-chip');

  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderSpecTable();
  });

  statusBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedStatus = btn.getAttribute('data-status');
      statusBtns.forEach((b) => b.classList.toggle('active', b === btn));
      renderSpecTable();
    });
  });

  clearProjectBtn.addEventListener('click', () => {
    state.selectedProject = 'all';
    renderProjects(state.data);
    renderSpecTable();
  });

  resetBtn.addEventListener('click', () => {
    state.selectedProject = 'all';
    state.selectedTag = 'all';
    state.selectedStatus = 'all';
    state.searchQuery = '';
    searchInput.value = '';
    statusBtns.forEach((b) => b.classList.toggle('active', b.getAttribute('data-status') === 'all'));
    renderProjects(state.data);
    renderTagBar(state.data);
    renderSpecTable();
  });
}

async function bootstrap() {
  initStyleThemeAndSparkles();
  initFilters();

  try {
    const res = await fetch('./data/latest.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.data = await res.json();
    renderHeroAndKpis(state.data);
    renderProjects(state.data);
    renderSuites(state.data);
    renderTagBar(state.data);
    renderSpecTable();
  } catch (err) {
    console.error('Failed to load dashboard data:', err);
    document.getElementById('modeBadgeText').textContent = 'Could not load data/latest.json';
  }
}

document.addEventListener('DOMContentLoaded', bootstrap);
