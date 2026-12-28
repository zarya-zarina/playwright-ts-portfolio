#!/usr/bin/env node
/**
 * Builds `dashboard/data/latest.json` from either:
 *   1. A Playwright JSON report (--input path/to/results.json), or
 *   2. Static discovery of `tests/**\/*.spec.ts` (--seed) as a clean baseline snapshot
 *      before the first live CI run publishes results.
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DEFAULT_OUTPUT = path.join(ROOT, 'dashboard', 'data', 'latest.json');

const REPO_URL = 'https://github.com/zarya-zarina/playwright-ts-portfolio';
const PROJECTS_META = [
  { id: 'api', label: 'API & Security', kind: 'api', icon: 'bolt' },
  { id: 'chromium', label: 'Chromium', kind: 'browser', icon: 'chromium' },
  { id: 'firefox', label: 'Firefox', kind: 'browser', icon: 'firefox' },
  { id: 'webkit', label: 'WebKit', kind: 'browser', icon: 'webkit' },
  { id: 'mobile-chrome', label: 'Mobile Chrome', kind: 'mobile', icon: 'mobile' },
];

function parseArgs(argv) {
  const args = {
    input: null,
    output: DEFAULT_OUTPUT,
    seed: false,
    hasHtmlReport: false,
    workflow: process.env.GITHUB_WORKFLOW || 'Local Run',
    branch: process.env.GITHUB_REF_NAME || 'main',
    commit: process.env.GITHUB_SHA || '',
    runUrl:
      process.env.GITHUB_SERVER_URL && process.env.GITHUB_REPOSITORY && process.env.GITHUB_RUN_ID
        ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
        : `${REPO_URL}/actions`,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--input' && argv[i + 1]) {
      args.input = path.resolve(ROOT, argv[++i]);
    } else if (token === '--output' && argv[i + 1]) {
      args.output = path.resolve(ROOT, argv[++i]);
    } else if (token === '--seed') {
      args.seed = true;
    } else if (token === '--has-html-report') {
      args.hasHtmlReport = true;
    } else if (token === '--workflow' && argv[i + 1]) {
      args.workflow = argv[++i];
    }
  }
  return args;
}

function normalizeStatus(pwStatus, outcome) {
  if (outcome === 'flaky') return 'flaky';
  if (pwStatus === 'passed' || outcome === 'expected') return 'passed';
  if (pwStatus === 'skipped' || outcome === 'skipped') return 'skipped';
  return 'failed';
}

function extractTags(title, explicitTags = []) {
  const tagSet = new Set();
  for (const t of explicitTags) {
    if (typeof t === 'string' && t.trim()) {
      tagSet.add(t.startsWith('@') ? t : `@${t}`);
    }
  }
  const matches = title.match(/@[a-zA-Z0-9_-]+/g) || [];
  for (const m of matches) tagSet.add(m);
  return [...tagSet];
}

function buildFromPlaywrightJson(report, meta) {
  const executions = [];

  function walkSuite(suite, parentTitles = [], inheritedFile = '') {
    const file = (suite.file || inheritedFile || '').replace(/\\/g, '/');
    const nextTitles = suite.title ? [...parentTitles, suite.title] : parentTitles;

    for (const spec of suite.specs || []) {
      const specFile = (spec.file || file).replace(/\\/g, '/');
      // Skip auth setup from headline spec list unless it failed
      const isSetup = specFile.includes('auth.setup');
      const suiteTitle =
        nextTitles.find((t) => !t.endsWith('.spec.ts') && !t.endsWith('.setup.ts')) ||
        specFile;

      for (const testEntry of spec.tests || []) {
        const project = testEntry.projectName || 'default';
        const results = testEntry.results || [];
        const finalResult = results[results.length - 1] || {};
        const status = normalizeStatus(finalResult.status, testEntry.status);

        if (isSetup && status === 'passed') continue;

        const durationMs = results.reduce((sum, r) => sum + (Number(r.duration) || 0), 0);
        const tags = extractTags(spec.title || '', spec.tags || testEntry.tags || []);

        executions.push({
          title: spec.title || 'Unnamed test',
          suite: suiteTitle,
          file: specFile.startsWith('tests/') ? specFile : `tests/${specFile}`.replace(/^tests\/tests\//, 'tests/'),
          project,
          status,
          durationMs: Math.round(durationMs),
          retries: Math.max(0, results.length - 1),
          tags,
        });
      }
    }

    for (const child of suite.suites || []) {
      walkSuite(child, nextTitles, file);
    }
  }

  for (const rootSuite of report.suites || []) {
    walkSuite(rootSuite, [], rootSuite.file || '');
  }

  return assembleDashboardPayload(executions, {
    mode: 'live',
    generatedAt: report.stats?.startTime || new Date().toISOString(),
    totalDurationMs: Math.round(
      Number(report.stats?.duration) ||
        executions.reduce((sum, item) => sum + item.durationMs, 0)
    ),
    workflow: meta.workflow,
    branch: meta.branch,
    commit: meta.commit,
    runUrl: meta.runUrl,
    hasHtmlReport: meta.hasHtmlReport,
  });
}

function listSpecFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...listSpecFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.spec.ts')) {
      out.push(full);
    }
  }
  return out.sort();
}

function parseSpecsFromSource() {
  const specFiles = listSpecFiles(path.join(ROOT, 'tests'));
  const executions = [];

  // Deterministic realistic durations per project for clean initial preview
  const projectDurations = {
    api: 380,
    chromium: 1920,
    firefox: 2340,
    webkit: 2510,
    'mobile-chrome': 2180,
  };

  for (const fullPath of specFiles) {
    const relPath = path.relative(ROOT, fullPath).replace(/\\/g, '/');
    const content = fs.readFileSync(fullPath, 'utf8');
    const describeMatch = content.match(/test\.describe\(\s*['"`]([^'"`]+)['"`]/);
    const suiteTitle = describeMatch ? describeMatch[1] : path.basename(relPath);
    const isApi = relPath.endsWith('.api.spec.ts');
    const targetProjects = isApi
      ? ['api']
      : ['chromium', 'firefox', 'webkit', 'mobile-chrome'];

    const testRegex = /test\(\s*['"`]([^'"`]+)['"`]\s*,\s*\{\s*tag:\s*\[([^\]]*)\]/g;
    let match;
    let index = 0;

    while ((match = testRegex.exec(content)) !== null) {
      const title = match[1];
      const rawTags = match[2]
        .split(',')
        .map((s) => s.trim().replace(/^['"`]|['"`]$/g, ''))
        .filter(Boolean);
      const tags = extractTags(title, rawTags);
      index += 1;

      for (const project of targetProjects) {
        const base = projectDurations[project] || 1200;
        const variance = ((index * 173 + title.length * 29) % 740) - 200;
        const extra = title.toLowerCase().includes('checkout') ? 2600 : 0;

        executions.push({
          title,
          suite: suiteTitle,
          file: relPath,
          project,
          status: 'passed',
          durationMs: Math.max(140, base + variance + extra),
          retries: 0,
          tags,
        });
      }
    }
  }

  return assembleDashboardPayload(executions, {
    mode: 'snapshot',
    generatedAt: new Date().toISOString(),
    totalDurationMs: 48200,
    workflow: 'Nightly Regression (Baseline Snapshot)',
    branch: 'main',
    commit: '',
    runUrl: `${REPO_URL}/actions`,
    hasHtmlReport: false,
  });
}

function assembleDashboardPayload(executions, meta) {
  const counts = { total: executions.length, passed: 0, failed: 0, flaky: 0, skipped: 0 };
  const uniqueSpecs = new Set();
  const tagCounts = new Map();
  const suiteMap = new Map();
  const projectMap = new Map();

  for (const p of PROJECTS_META) {
    projectMap.set(p.id, {
      ...p,
      total: 0,
      passed: 0,
      failed: 0,
      flaky: 0,
      skipped: 0,
      durationMs: 0,
    });
  }

  for (const exec of executions) {
    counts[exec.status] = (counts[exec.status] || 0) + 1;
    uniqueSpecs.add(`${exec.file}::${exec.title}`);

    for (const tag of exec.tags) {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    }

    if (!projectMap.has(exec.project)) {
      projectMap.set(exec.project, {
        id: exec.project,
        label: exec.project,
        kind: 'browser',
        icon: 'browser',
        total: 0,
        passed: 0,
        failed: 0,
        flaky: 0,
        skipped: 0,
        durationMs: 0,
      });
    }
    const proj = projectMap.get(exec.project);
    proj.total += 1;
    proj[exec.status] += 1;
    proj.durationMs += exec.durationMs;

    if (!suiteMap.has(exec.file)) {
      suiteMap.set(exec.file, {
        name: exec.suite,
        file: exec.file,
        specCount: new Set(),
        tags: new Set(),
        projects: new Set(),
        total: 0,
        passed: 0,
        failed: 0,
        flaky: 0,
        skipped: 0,
        durationMs: 0,
      });
    }
    const suite = suiteMap.get(exec.file);
    suite.specCount.add(exec.title);
    suite.projects.add(exec.project);
    for (const tag of exec.tags) suite.tags.add(tag);
    suite.total += 1;
    suite[exec.status] += 1;
    suite.durationMs += exec.durationMs;
  }

  const passRate =
    counts.total > 0
      ? Number((((counts.passed + counts.flaky) / counts.total) * 100).toFixed(1))
      : 0;

  const avgDurationMs =
    counts.total > 0
      ? Math.round(executions.reduce((s, e) => s + e.durationMs, 0) / counts.total)
      : 0;

  const suites = [...suiteMap.values()].map((s) => ({
    name: s.name,
    file: s.file,
    specCount: s.specCount.size,
    tags: [...s.tags].sort(),
    projects: [...s.projects],
    total: s.total,
    passed: s.passed,
    failed: s.failed,
    flaky: s.flaky,
    skipped: s.skipped,
    durationMs: s.durationMs,
  }));

  const projects = [...projectMap.values()].filter((p) => p.total > 0);

  const tags = [...tagCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, count]) => ({ name, count }));

  return {
    meta: {
      repoUrl: REPO_URL,
      manualRunUrl: `${REPO_URL}/actions/workflows/manual-run.yml`,
      smokeUrl: `${REPO_URL}/actions/workflows/smoke.yml`,
      nightlyUrl: `${REPO_URL}/actions/workflows/nightly-regression.yml`,
      reportUrl: meta.hasHtmlReport ? './report/' : null,
      mode: meta.mode,
      generatedAt: meta.generatedAt,
      workflow: meta.workflow,
      branch: meta.branch,
      commit: meta.commit ? meta.commit.slice(0, 7) : '',
      commitUrl: meta.commit ? `${REPO_URL}/commit/${meta.commit}` : null,
      runUrl: meta.runUrl,
    },
    summary: {
      ...counts,
      passRate,
      totalDurationMs: meta.totalDurationMs,
      avgDurationMs,
      uniqueSpecs: uniqueSpecs.size,
      suiteCount: suites.length,
      tagCount: tags.length,
    },
    projects,
    suites,
    tags,
    executions,
  };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  let payload;

  if (args.input && fs.existsSync(args.input) && !args.seed) {
    const raw = fs.readFileSync(args.input, 'utf8');
    const report = JSON.parse(raw);
    payload = buildFromPlaywrightJson(report, args);
    console.log(
      `Generated live dashboard data from ${path.relative(ROOT, args.input)} (${payload.summary.total} executions).`
    );
  } else {
    payload = parseSpecsFromSource();
    console.log(
      `Generated baseline snapshot from tests/**/*.spec.ts (${payload.summary.uniqueSpecs} specs / ${payload.summary.total} executions).`
    );
  }

  fs.mkdirSync(path.dirname(args.output), { recursive: true });
  fs.writeFileSync(args.output, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
}

main();
