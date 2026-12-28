/* Playwright Rainbow HQ — Interactive Dashboard Logic */

const state = {
  data: null,
  selectedProject: 'all',
  selectedTag: 'all',
  selectedStatus: 'all',
  searchQuery: '',
};

const PROJECT_ICONS = {
  api: { emoji: '⚡', cls: 'sticker-gold' },
  chromium: { emoji: '🌐', cls: 'sticker-cyan' },
  firefox: { emoji: '🦊', cls: 'sticker-orange' },
  webkit: { emoji: '🧭', cls: 'sticker-violet' },
  'mobile-chrome': { emoji: '📱', cls: 'sticker-pink' },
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

/* Theme & Sparkles Controls */
function initThemeAndSparkles() {
  const html = document.documentElement;
  const themeBtn = document.getElementById('themeToggle');
  const sparkleBtn = document.getElementById('sparkleToggle');
  const mascot = document.getElementById('mascotTrigger');

  function syncSparkleBtn() {
    const on = html.getAttribute('data-sparkles') !== 'off';
    sparkleBtn.setAttribute('aria-pressed', String(on));
    sparkleBtn.querySelector('.pill-label').textContent = on ? 'Sparkles On' : 'Sparkles Off';
  }

  themeBtn.addEventListener('click', (e) => {
    const current = html.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    try {
      localStorage.setItem('lf-qa-theme', next);
    } catch (_) {}
    spawnSparkleBurst(e.clientX || window.innerWidth - 160, e.clientY || 40);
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

  for (const id of ['heroManualRunBtn', 'headerManualRunBtn']) {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('click', (e) => spawnSparkleBurst(e.clientX, e.clientY, 10));
    }
  }

  document.querySelectorAll('.lf-sticker').forEach((sticker) => {
    sticker.addEventListener('click', (e) => spawnSparkleBurst(e.clientX, e.clientY, 8));
  });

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

  // Links
  if (meta.manualRunUrl) {
    document.getElementById('heroManualRunBtn').href = meta.manualRunUrl;
    document.getElementById('headerManualRunBtn').href = meta.manualRunUrl;
  }
  if (meta.repoUrl) {
    document.getElementById('repoLinkBtn').href = meta.repoUrl;
  }

  const reportBtn = document.getElementById('htmlReportBtn');
  const reportLabel = document.getElementById('htmlReportBtnLabel');
  if (meta.reportUrl) {
    reportBtn.href = meta.reportUrl;
    reportLabel.textContent = 'Open Playwright HTML Report';
  } else {
    reportBtn.href = meta.runUrl || `${meta.repoUrl}/actions`;
    reportLabel.textContent = 'View CI Runs & Reports';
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
    modeBadgeText.textContent = 'Baseline Snapshot · Ready for CI';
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

  grid.innerHTML = data.projects
    .map((proj) => {
      const iconMeta = PROJECT_ICONS[proj.id] || { emoji: '✨', cls: 'sticker-violet' };
      const rate = proj.total ? Math.round(((proj.passed + proj.flaky) / proj.total) * 100) : 0;
      const isActive = state.selectedProject === proj.id;
      return `
        <button
          type="button"
          class="project-card holo-card ${isActive ? 'active' : ''}"
          data-project="${escapeHtml(proj.id)}"
          aria-pressed="${isActive}"
        >
          <div class="project-top">
            <span class="project-badge ${iconMeta.cls}" aria-hidden="true">${iconMeta.emoji}</span>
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
    flaky: '⚡',
    skipped: '○',
  };

  tbody.innerHTML = filtered
    .map((exec) => {
      const fileUrl = `${repoUrl}/blob/main/${exec.file}`;
      const projMeta = PROJECT_ICONS[exec.project] || { emoji: '✨' };
      const tagsHtml = exec.tags
        .map((tag) => {
          const cls = TAG_CLASS_MAP[tag] || 'tag-default';
          return `<span class="mini-tag ${cls}">${escapeHtml(tag)}</span>`;
        })
        .join('');

      const retryNote = exec.retries > 0 ? ` · ${exec.retries} retry` : '';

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
              <span aria-hidden="true">${projMeta.emoji}</span>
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
  initThemeAndSparkles();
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
