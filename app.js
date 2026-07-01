// ─── Hiring Platform — Frontend SPA (Ashby & Stripe Inspired Light Theme) ────
'use strict';

// ─── Global State ─────────────────────────────────────────────────────────────
const state = {
  currentUser: null,
  jobs: [],
  candidates: [],
  interviewSlots: [],
  companySettings: {},
  dashboardData: null,
  selectedCandidateIds: [], // Track checked candidates in table
  activeDrawerTab: 'overview', // 'overview', 'resume', 'whatsapp', 'notes'
  activeShowcaseTab: 'table' // Landing page mockup showcase active tab
};

// ─── API Helpers ──────────────────────────────────────────────────────────────
function getToken() { return localStorage.getItem('hiring_token'); }
function setToken(t) { localStorage.setItem('hiring_token', t); }
function clearToken() { localStorage.removeItem('hiring_token'); }

async function api(method, path, body = null, isForm = false) {
  const token = getToken();
  const headers = {};
  if (token) headers['Authorization'] = token;
  if (!isForm && body) headers['Content-Type'] = 'application/json';

  const opts = { method, headers };
  if (body) opts.body = isForm ? body : JSON.stringify(body);

  const res = await fetch(path, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

// ─── Toast Notifications ──────────────────────────────────────────────────────
function showToast(message, type = 'default', duration = 3000) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icons = { success: '✓', error: '✕', warning: '⚠', default: 'ℹ' };
  toast.innerHTML = `<span>${icons[type] || icons.default}</span><span style="margin-left:6px">${message}</span>`;
  container.appendChild(toast);
  
  // Animate slide-in
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ─── Modal System ─────────────────────────────────────────────────────────────
function openModal(id) {
  const m = document.getElementById(id);
  if (m) m.classList.add('open');
}

function closeModal(id) {
  const m = document.getElementById(id);
  if (m) m.classList.remove('open');
}

function closeAllModals() {
  document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open'));
}

// ─── Drawer System (Candidate Details Panel) ──────────────────────────────────
function openDrawer() {
  const backdrop = document.getElementById('drawer-backdrop');
  const drawer = document.getElementById('candidate-drawer');
  if (backdrop && drawer) {
    backdrop.classList.add('open');
    drawer.classList.add('open');
  }
}

window.closeDrawer = function() {
  const backdrop = document.getElementById('drawer-backdrop');
  const drawer = document.getElementById('candidate-drawer');
  if (backdrop && drawer) {
    backdrop.classList.remove('open');
    drawer.classList.remove('open');
  }
  // Clear the id parameter from URL without page refresh
  const { path, query } = getRoute();
  delete query.id;
  const qs = Object.entries(query).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  window.location.hash = `${path}${qs ? '?' + qs : ''}`;
};

// ─── Router ───────────────────────────────────────────────────────────────────
function getRoute() {
  const hash = window.location.hash || '#dashboard';
  const [path, queryStr = ''] = hash.split('?');
  const query = {};
  queryStr.split('&').filter(Boolean).forEach(p => {
    const [k, v] = p.split('=');
    query[decodeURIComponent(k)] = decodeURIComponent(v || '');
  });
  return { path, query };
}

function navigate(path) {
  window.location.hash = path;
}

// ─── State Loader ─────────────────────────────────────────────────────────────
async function loadState() {
  const token = getToken();
  const { path } = getRoute();
  const publicPaths = ['#landing', '#login', '#register', '#forgot-password', '#apply', '#thank-you'];

  if (publicPaths.includes(path)) {
    state.currentUser = null;
    return;
  }

  if (!token) { state.currentUser = null; return; }

  try {
    const { user } = await api('GET', '/api/auth/me');
    state.currentUser = user;

    const [jobs, candidates, slots, settings, dash] = await Promise.all([
      api('GET', '/api/jobs').catch(() => []),
      api('GET', '/api/candidates').catch(() => []),
      api('GET', '/api/slots').catch(() => []),
      api('GET', '/api/settings').catch(() => ({})),
      api('GET', '/api/dashboard').catch(() => null)
    ]);

    state.jobs = jobs;
    state.candidates = candidates;
    state.interviewSlots = slots;
    state.companySettings = settings;
    state.dashboardData = dash;
  } catch (err) {
    clearToken();
    state.currentUser = null;
    throw err;
  }
}

// ─── Utility Helpers ──────────────────────────────────────────────────────────
function getInitials(name) {
  return (name || '??').split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase();
}

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function timeAgo(iso) {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

function formatSalary(val) {
  if (!val) return '—';
  const n = parseInt(val);
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  return `₹${n.toLocaleString('en-IN')}`;
}

function getScoreClass(score) {
  if (score >= 75) return 'high';
  if (score >= 55) return 'medium';
  return 'low';
}

function getStatusBadgeClass(status) {
  const map = {
    'New': 'status-new', 'Shortlisted': 'status-shortlisted',
    'Rejected': 'status-rejected', 'Interview Scheduled': 'status-interview',
    'Contacted': 'status-contacted', 'Hired': 'status-hired'
  };
  return map[status] || 'status-new';
}

// Global Theme Toggle Inside Dashboard
window.toggleAppTheme = function() {
  const isDark = document.body.classList.toggle('dark');
  localStorage.setItem('hiring_theme', isDark ? 'dark' : 'light');
  showToast(`Theme updated to ${isDark ? 'Dark Mode' : 'Light Mode'}`, 'success');
};

function getJobApplyLink(jobId) {
  return `${window.location.origin}/#apply?jobId=${jobId}`;
}

function copyToClipboard(text, successMsg = 'Copied!') {
  navigator.clipboard.writeText(text).then(() => showToast(successMsg, 'success')).catch(() => {
    const el = document.createElement('textarea');
    el.value = text; document.body.appendChild(el); el.select();
    document.execCommand('copy'); document.body.removeChild(el);
    showToast(successMsg, 'success');
  });
}

function getPageTitle(path) {
  const titles = {
    '#dashboard': 'Recruiter Dashboard',
    '#my-jobs': 'My Jobs Outpost',
    '#create-job': 'Create Job Listing',
    '#candidates': 'All Candidates Pipeline',
    '#interviews': 'Interviews Timeline',
    '#settings': 'Outpost Configuration',
    '#job-detail': 'Role Overview'
  };
  return titles[path] || 'Platform core';
}

// ─── Skeleton Loaders ─────────────────────────────────────────────────────────
function renderSkeletons(type) {
  if (type === '#dashboard') {
    return `
      <div>
        <div class="stats-grid">
          ${[1, 2, 3, 4].map(() => `
            <div class="stat-card">
              <div class="skeleton" style="width:44px; height:44px; border-radius:8px;"></div>
              <div style="flex:1;">
                <div class="skeleton" style="width:70px; height:14px; margin-bottom:6px;"></div>
                <div class="skeleton" style="width:50px; height:24px;"></div>
              </div>
            </div>
          `).join('')}
        </div>
        <div class="dashboard-grid">
          <div class="card">
            <div class="card-body">
              <div class="skeleton" style="width:160px; height:18px; margin-bottom:16px;"></div>
              ${[1, 2, 3].map(() => `
                <div style="display:flex; justify-content:space-between; margin-bottom:14px; padding-bottom:14px; border-bottom:1px solid var(--border-subtle);">
                  <div style="display:flex; gap:10px;">
                    <div class="skeleton skeleton-avatar"></div>
                    <div>
                      <div class="skeleton" style="width:120px; height:14px; margin-bottom:4px;"></div>
                      <div class="skeleton" style="width:70px; height:10px;"></div>
                    </div>
                  </div>
                  <div class="skeleton" style="width:50px; height:18px; border-radius:12px;"></div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }
  
  // Default table skeleton
  return `
    <div class="card">
      <div class="card-body" style="padding:0;">
        <div style="padding:16px; display:flex; gap:12px; background:var(--bg-main);">
          <div class="skeleton" style="width:140px; height:28px;"></div>
          <div class="skeleton" style="width:90px; height:28px;"></div>
        </div>
        <div style="padding:20px;">
          ${[1, 2, 3, 4, 5].map(() => `
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:16px;">
              <div style="display:flex; align-items:center; gap:10px; flex:1;">
                <div class="skeleton" style="width:16px; height:16px; border-radius:3px;"></div>
                <div class="skeleton skeleton-avatar"></div>
                <div>
                  <div class="skeleton" style="width:140px; height:14px; margin-bottom:4px;"></div>
                  <div class="skeleton" style="width:90px; height:10px;"></div>
                </div>
              </div>
              <div class="skeleton" style="width:110px; height:14px;"></div>
              <div class="skeleton" style="width:70px; height:18px; border-radius:12px; margin-left:20px;"></div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

function renderApplySkeleton() {
  return `
    <div class="apply-page">
      <div class="apply-container">
        <div class="skeleton" style="height:70px; border-radius:12px; margin-bottom:16px;"></div>
        <div class="card">
          <div class="card-body">
            <div class="skeleton" style="width:240px; height:24px; margin-bottom:12px;"></div>
            <div class="skeleton" style="width:100%; height:14px; margin-bottom:8px;"></div>
            <div class="skeleton" style="width:90%; height:14px; margin-bottom:8px;"></div>
            <div class="skeleton" style="width:50%; height:14px;"></div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ─── App Shell Layout ─────────────────────────────────────────────────────────
function renderShell(content, currentPath, pageTitle) {
  const u = state.currentUser;
  const navLinks = [
    { path: '#dashboard',  icon: '📊', label: 'Dashboard' },
    { path: '#my-jobs',    icon: '💼', label: 'My Jobs', badge: state.jobs.filter(j => j.status === 'Active').length || null },
    { path: '#candidates', icon: '👥', label: 'Candidates', badge: state.candidates.filter(c => c.status === 'New').length || null },
    { path: '#interviews', icon: '📅', label: 'Interviews' },
    { path: '#settings',   icon: '⚙️', label: 'Settings' }
  ];

  const isActive = (p) => (currentPath === p || (p === '#my-jobs' && ['#job-detail','#create-job','#edit-job'].includes(currentPath))) ? 'active' : '';
  const isDark = document.body.classList.contains('dark');

  return `
    <div class="app-layout">
      <!-- Sidebar -->
      <aside class="sidebar" id="app-sidebar">
        <div class="sidebar-logo">
          <div class="logo-mark">H</div>
          <span class="logo-name">Hiring</span>
        </div>

        <div class="sidebar-section">
          <div class="sidebar-section-label">Navigation</div>
          <ul style="list-style:none;">
            ${navLinks.map(l => `
              <li class="sidebar-item">
                <a href="${l.path}" class="sidebar-link ${isActive(l.path)}">
                  <span class="nav-icon">${l.icon}</span>
                  <span>${l.label}</span>
                  ${l.badge ? `<span class="nav-badge">${l.badge}</span>` : ''}
                </a>
              </li>
            `).join('')}
          </ul>
        </div>

        <div class="sidebar-footer">
          <button onclick="toggleAppTheme()" style="width:100%; display:flex; align-items:center; justify-content:space-between; padding:9px 12px; border:1px solid var(--border-subtle); border-radius:var(--r-md); background:var(--bg-main); cursor:pointer; font-size:0.82rem; color:var(--text-secondary); font-weight:500; margin-bottom:10px;">
            <span style="display:flex; align-items:center; gap:7px;">🌓 Appearance</span>
            <span style="font-size:0.72rem; font-weight:700; color:var(--indigo-600); background:rgba(99,102,241,0.1); padding:2px 8px; border-radius:var(--r-full);">${isDark ? 'Dark' : 'Light'}</span>
          </button>
          <div class="sidebar-user-info">
            <div class="sidebar-avatar">${getInitials(u?.name)}</div>
            <div>
              <div class="sidebar-user-name">${u?.name || '—'}</div>
              <div class="sidebar-user-company">${u?.company || '—'}</div>
            </div>
          </div>
          <button class="btn btn-ghost btn-full btn-sm" onclick="handleLogout()" style="color:var(--text-secondary); justify-content:flex-start;">
            🚪 Sign Out
          </button>
        </div>
      </aside>

      <!-- Main Layout -->
      <div class="main-content">
        <header class="top-header">
          <div style="display:flex; align-items:center; gap:10px;">
            <button class="header-btn mobile-toggle-btn" id="mobile-toggle" onclick="document.getElementById('app-sidebar').classList.toggle('open')" title="Menu">☰</button>
            <div class="header-title">${pageTitle}</div>
          </div>
          <div class="header-right">
            <div class="header-search">
              <span class="header-search-icon">🔍</span>
              <input type="text" placeholder="Search candidates..." oninput="handleGlobalSearch(this.value)" id="global-search">
            </div>
            <button class="header-btn" title="Notifications" onclick="showToast('No new notifications', 'default')">🔔</button>
            <div class="header-avatar" title="${u?.name}">${getInitials(u?.name)}</div>
          </div>
        </header>
        
        <main class="page-container" id="page-content">
          ${content}
        </main>
      </div>

      <!-- Mobile Bottom Nav -->
      <nav class="mobile-nav">
        ${navLinks.slice(0, 4).map(l => `
          <a href="${l.path}" class="mobile-nav-item ${isActive(l.path)}">
            <span class="icon">${l.icon}</span>
            <span>${l.label}</span>
          </a>
        `).join('')}
        <a href="#settings" class="mobile-nav-item ${isActive('#settings')}">
          <span class="icon">⚙️</span>
          <span>Settings</span>
        </a>
      </nav>
    </div>
  `;
}

// ─── SCREEN 1: Redesigned Landing Page (B2B SaaS Scratch) ──────────────────────
function renderLanding() {
  // Generate right hero mockup candidate details
  const heroMockupHTML = `
    <div class="hero-mockup">
      <div class="hero-mockup-header">
        <div style="display:flex; gap:6px;">
          <div class="mockup-dot" style="background:#ef4444;"></div>
          <div class="mockup-dot" style="background:#f59e0b;"></div>
          <div class="mockup-dot" style="background:#10b981;"></div>
        </div>
        <span style="font-size:0.75rem; font-weight:700; color:#64748b;">Hiring Recruiter Dashboard</span>
        <span class="badge badge-blue" style="font-size:0.65rem;">Active Pipeline</span>
      </div>
      <div class="hero-mockup-content">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; border-bottom:1px solid #f1f5f9; padding-bottom:10px;">
          <span style="font-weight:700; font-size:0.9rem; color:#0f172a;">Ranked Shortlist (Top Fit)</span>
          <span style="font-size:0.75rem; color:#4f46e5; font-weight:600;">AI Screen match rate: 94%</span>
        </div>
        <!-- Candidate Rank 1 -->
        <div style="display:flex; justify-content:space-between; align-items:center; padding:10px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; margin-bottom:8px;">
          <div style="display:flex; gap:8px; align-items:center;">
            <div class="sidebar-avatar" style="width:28px; height:28px; font-size:0.7rem; background:#4f46e5; color:#fff;">AS</div>
            <div>
              <div style="font-weight:700; font-size:0.82rem; color:#0f172a;">Aaditya Sharma</div>
              <div style="font-size:0.7rem; color:#64748b;">Senior React Architect · VIT Chennai</div>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <div class="score-ring high" style="width:26px; height:26px; font-size:0.65rem;">96</div>
            <span class="status-badge status-shortlisted" style="font-size:0.65rem;">Shortlisted</span>
          </div>
        </div>
        <!-- Candidate Rank 2 -->
        <div style="display:flex; justify-content:space-between; align-items:center; padding:10px; background:#ffffff; border:1px solid #f1f5f9; border-radius:8px; margin-bottom:12px;">
          <div style="display:flex; gap:8px; align-items:center;">
            <div class="sidebar-avatar" style="width:28px; height:28px; font-size:0.7rem; background:#7c3aed; color:#fff;">RN</div>
            <div>
              <div style="font-weight:700; font-size:0.82rem; color:#0f172a;">Rohan Nair</div>
              <div style="font-size:0.7rem; color:#64748b;">Node.js Platform Lead · Bangalore</div>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <div class="score-ring high" style="width:26px; height:26px; font-size:0.65rem;">91</div>
            <span class="status-badge status-shortlisted" style="font-size:0.65rem;">Shortlisted</span>
          </div>
        </div>
        <!-- AI Insights card -->
        <div style="background:#f5f3ff; border:1px solid #ddd6fe; border-radius:8px; padding:12px; margin-bottom:12px;">
          <div style="font-size:0.75rem; font-weight:700; color:#5b21b6; display:flex; align-items:center; gap:4px;">
            <span>🤖</span> Outpost AI Insights
          </div>
          <p style="font-size:0.72rem; color:#6d28d9; margin-top:4px; line-height:1.45;">Aaditya Sharma possesses matching profiles in engineering and led front-end systems at TechCorp Solutions. Fits all 4 required skill tags.</p>
        </div>
        <!-- Upcoming timeline -->
        <div style="border-top:1px solid #f1f5f9; padding-top:10px;">
          <div style="font-size:0.72rem; font-weight:700; color:#94a3b8; text-transform:uppercase; margin-bottom:6px;">Upcoming Scheduled Interviews</div>
          <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.75rem; color:#475569;">
            <span>📅 Jun 28, 11:00 AM — Aaditya Sharma</span>
            <span class="badge badge-purple" style="font-size:0.65rem;">Confirmed</span>
          </div>
        </div>
      </div>
    </div>
  `;

  return `
    <div class="landing-page">
      <!-- Sticky Navigation -->
      <nav class="landing-nav">
        <div class="landing-nav-brand" onclick="navigate('#landing')">
          <div class="logo-mark">H</div>
          <span class="logo-name">Hiring</span>
        </div>
        <div class="landing-nav-links">
          <a href="#features-anchor">Features</a>
          <a href="#how-it-works-anchor">How It Works</a>
          <a href="#pricing-anchor">Pricing</a>
          <a href="#customers-anchor">Customers</a>
          <a href="#faq-anchor">FAQ</a>
        </div>
        <div class="landing-nav-links" style="gap:12px;">
          <a href="#login" class="btn btn-ghost btn-sm">Login</a>
          <a href="#register" class="btn btn-primary btn-sm">Start Free</a>
        </div>
      </nav>

      <!-- Hero Section -->
      <section class="landing-hero">
        <div style="text-align: left;">
          <div class="hero-badge">✨ Category-Defining Recruitment SaaS</div>
          <h1 class="hero-title">Stop reviewing resumes.<br><span>Start interviewing the right candidates.</span></h1>
          <p class="hero-sub">Hiring automatically screens applicants, ranks candidates by job fit, and helps recruiters move faster from application to interview.</p>
          
          <ul class="hero-benefits" style="list-style:none; padding:0; margin-bottom:28px;">
            <li><span>✓</span> AI Resume Screening</li>
            <li><span>✓</span> Candidate Ranking</li>
            <li><span>✓</span> Faster Shortlisting</li>
            <li><span>✓</span> Interview Scheduling</li>
          </ul>

          <div class="hero-actions">
            <a href="#register" class="btn btn-primary btn-lg">Start Hiring</a>
            <a href="#login" class="btn btn-secondary btn-lg">Book Demo</a>
          </div>
        </div>
        <div>
          ${heroMockupHTML}
        </div>
      </section>

      <!-- Trust Bar -->
      <section class="trust-bar">
        <div class="trust-title">Trusted by recruiters and growing teams</div>
        <div class="logos-container">
          <span class="grayscale-logo">stripe</span>
          <span class="grayscale-logo">GREENHOUSE</span>
          <span class="grayscale-logo">rippling</span>
          <span class="grayscale-logo">L I N E A R</span>
          <span class="grayscale-logo">Notion</span>
          <span class="grayscale-logo">RAMP</span>
        </div>
      </section>

      <!-- Problem Section -->
      <section class="problem-section">
        <div style="max-width:600px; margin:0 auto 40px; text-align:center;">
          <h2>Recruiters spend hours reviewing resumes manually.</h2>
          <p style="margin-top:8px;">Manually auditing credentials, certifications, and skills keywords creates hiring bottlenecks. Hiring cuts screening overhead by 90% by piping incoming profiles through automated filters.</p>
        </div>
        <div class="problem-grid">
          <div class="funnel-step">
            <div class="funnel-num">500</div>
            <div class="funnel-label">Applications</div>
            <p class="funnel-desc">Incoming inbox overload from job boards and portals.</p>
          </div>
          <div class="funnel-arrow">➔</div>
          <div class="funnel-step">
            <div class="funnel-num">50</div>
            <div class="funnel-label">Relevant Candidates</div>
            <p class="funnel-desc">AI screens files for core skills and years of experience.</p>
          </div>
          <div class="funnel-arrow">➔</div>
          <div class="funnel-step" style="border-color:#10b981; background:#f0fdf4;">
            <div class="funnel-num" style="color:#059669;">10</div>
            <div class="funnel-label" style="color:#059669;">Interview-Worthy</div>
            <p class="funnel-desc">High fit scores verified and ready for slot calendar scheduling.</p>
          </div>
        </div>
      </section>

      <!-- How It Works Visual Timeline -->
      <section class="timeline-section" id="how-it-works-anchor">
        <div style="max-width:500px; margin:0 auto; text-align:center;">
          <h2>Outpost Workflow in Four Steps</h2>
          <p style="margin-top:6px; color:var(--text-secondary);">Go from publishing roles to confirmed interview timelines in minutes.</p>
        </div>
        <div class="timeline-grid">
          <div class="timeline-card">
            <div class="timeline-step-badge">1</div>
            <h4 style="margin-bottom:6px;">Create Job</h4>
            <p style="font-size:0.85rem; color:var(--text-secondary);">Define required experience levels, tags, and parameters.</p>
          </div>
          <div class="timeline-card">
            <div class="timeline-step-badge">2</div>
            <h4 style="margin-bottom:6px;">Share Application Link</h4>
            <p style="font-size:0.85rem; color:var(--text-secondary);">Distribute custom application endpoints to candidates.</p>
          </div>
          <div class="timeline-card">
            <div class="timeline-step-badge">3</div>
            <h4 style="margin-bottom:6px;">AI Reviews Every Resume</h4>
            <p style="font-size:0.85rem; color:var(--text-secondary);">Screening algorithms rank fits instantly upon submission.</p>
          </div>
          <div class="timeline-card">
            <div class="timeline-step-badge">4</div>
            <h4 style="margin-bottom:6px;">Interview Top Candidates</h4>
            <p style="font-size:0.85rem; color:var(--text-secondary);">Hook up scheduling calendars and WhatsApp templates.</p>
          </div>
        </div>
      </section>

      <!-- Features Section -->
      <section class="features-section" id="features-anchor">
        <div style="max-width:500px; margin:0 auto; text-align:center;">
          <h2>Enterprise Recruiter Utility Grid</h2>
          <p style="margin-top:6px; color:var(--text-secondary);">Everything you need to bypass resume screening and accelerate outreach.</p>
        </div>
        <div class="features-grid-landing">
          <div class="feature-card-landing">
            <div class="feature-icon-landing">🤖</div>
            <h3 class="feature-title-landing">AI Resume Screening</h3>
            <p class="feature-desc-landing">Automatically analyze resumes and extract skills, experience, education, and job relevance.</p>
          </div>
          <div class="feature-card-landing">
            <div class="feature-icon-landing">📊</div>
            <h3 class="feature-title-landing">Candidate Match Scores</h3>
            <p class="feature-desc-landing">Rank candidates based on job requirements and recruiter preferences.</p>
          </div>
          <div class="feature-card-landing">
            <div class="feature-icon-landing">⚡</div>
            <h3 class="feature-title-landing">Smart Shortlists</h3>
            <p class="feature-desc-landing">Instantly identify the strongest applicants through custom scores threshold filters.</p>
          </div>
          <div class="feature-card-landing">
            <div class="feature-icon-landing">📅</div>
            <h3 class="feature-title-landing">Interview Scheduling</h3>
            <p class="feature-desc-landing">Coordinate interviews without endless back-and-forth email/chat cycles.</p>
          </div>
          <div class="feature-card-landing">
            <div class="feature-icon-landing">💬</div>
            <h3 class="feature-title-landing">WhatsApp Outreach</h3>
            <p class="feature-desc-landing">Generate personalized candidate messages instantly from details drawers.</p>
          </div>
          <div class="feature-card-landing">
            <div class="feature-icon-landing">📈</div>
            <h3 class="feature-title-landing">Recruitment Analytics</h3>
            <p class="feature-desc-landing">Track hiring performance, application volume, and conversion timelines.</p>
          </div>
        </div>
      </section>

      <!-- Dashboard Showcase Section -->
      <section class="showcase-section">
        <div style="max-width:600px; margin:0 auto 24px;">
          <h2>Realistic Product Interface Tour</h2>
          <p style="margin-top:6px; color:var(--text-secondary);">Designed for high density, context-retaining recruiter actions.</p>
        </div>
        <div class="showcase-nav">
          <button class="showcase-tab-btn active" data-tab="table" onclick="selectShowcaseTab('table')">Candidate Table</button>
          <button class="showcase-tab-btn" data-tab="kanban" onclick="selectShowcaseTab('kanban')">Kanban Pipeline</button>
          <button class="showcase-tab-btn" data-tab="ai" onclick="selectShowcaseTab('ai')">AI Candidate Insights</button>
          <button class="showcase-tab-btn" data-tab="calendar" onclick="selectShowcaseTab('calendar')">Interview Calendar</button>
        </div>
        <div class="showcase-display">
          <div id="showcase-display-content" style="background:#ffffff; min-height:300px; transition:var(--t-normal);">
            <!-- Loaded by JS showcase selector -->
          </div>
        </div>
      </section>

      <!-- Value Section -->
      <section class="value-section">
        <div style="max-width:500px; margin:0 auto 32px;">
          <h2>Reduce screening time by up to 90%</h2>
          <p style="color:var(--text-secondary); margin-top:4px;">Built for recruiters looking for streamlined application funnels.</p>
        </div>
        <div class="value-grid">
          <div class="value-card">
            <h4 class="value-card-title">Save Recruiter Hours</h4>
            <p class="value-card-desc">Bypass manual CV auditing. View fit ranks instantly.</p>
          </div>
          <div class="value-card">
            <h4 class="value-card-title">Improve Candidate Quality</h4>
            <p class="value-card-desc">Align skills criteria precisely with backend keyword scoring.</p>
          </div>
          <div class="value-card">
            <h4 class="value-card-title">Speed Up Hiring</h4>
            <p class="value-card-desc">Move candidates to scheduled slots with single-click timelines.</p>
          </div>
          <div class="value-card">
            <h4 class="value-card-title">Increase Team Productivity</h4>
            <p class="value-card-desc">Collaborate on shortlisted candidate logs and recruiter notes.</p>
          </div>
        </div>
      </section>

      <!-- Customer Stories Section -->
      <section class="testimonials-section" id="customers-anchor">
        <div style="max-width:500px; margin:0 auto 36px;">
          <h2>Recruiter Success Outposts</h2>
          <p style="color:var(--text-secondary); margin-top:4px;">How growing companies use Hiring to close talent gaps.</p>
        </div>
        <div class="testimonials-grid">
          <div class="testimonial-card">
            <p class="testimonial-quote">"Hiring transformed our engineering recruitment. We went from spending 12 hours a week manually reviewing CVs to only focusing on the top 10% ranked by the AI engine."</p>
            <div class="testimonial-user">
              <div class="testimonial-avatar">RM</div>
              <div>
                <div style="font-weight:700; font-size:0.85rem; color:#0f172a;">Rohan Mehta</div>
                <div style="font-size:0.75rem; color:#64748b;">VP Engineering · TechFlo</div>
              </div>
            </div>
          </div>
          <div class="testimonial-card">
            <p class="testimonial-quote">"The B2B SaaS dashboard integration and WhatsApp outreach slots made coordination a breeze. Our time-to-hire dropped by 60%."</p>
            <div class="testimonial-user">
              <div class="testimonial-avatar">AR</div>
              <div>
                <div style="font-weight:700; font-size:0.85rem; color:#0f172a;">Ananya Roy</div>
                <div style="font-size:0.75rem; color:#64748b;">Head of HR · GrowthHQ</div>
              </div>
            </div>
          </div>
          <div class="testimonial-card">
            <p class="testimonial-quote">"Greenhouse levels of efficiency for a fraction of the setup time. The visual timeline keeps our team fully synced."</p>
            <div class="testimonial-user">
              <div class="testimonial-avatar">SN</div>
              <div>
                <div style="font-weight:700; font-size:0.85rem; color:#0f172a;">Siddharth Nair</div>
                <div style="font-size:0.75rem; color:#64748b;">Founder · SwiftPay</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Pricing Section -->
      <section class="pricing-section" id="pricing-anchor">
        <div style="max-width:500px; margin:0 auto 36px;">
          <h2>Simple, Transparent Packages</h2>
          <p style="color:var(--text-secondary); margin-top:4px;">Select the screening scale that aligns with your headcount roadmap.</p>
        </div>
        <div class="pricing-grid">
          <div class="pricing-card">
            <h3 class="pricing-card-title">Starter</h3>
            <div class="pricing-card-price">₹0 <span>/ forever</span></div>
            <p style="font-size:0.85rem; color:var(--text-secondary);">For early workspaces testing recruitment pipelines.</p>
            <ul class="pricing-features-list">
              <li>1 Live job link</li>
              <li>50 AI candidate reviews</li>
              <li>Basic search tags</li>
              <li>Light theme layouts</li>
            </ul>
            <a href="#register" class="btn btn-secondary btn-full">Create Free Outpost</a>
          </div>
          
          <div class="pricing-card premium-tier">
            <span class="popular-badge">Most Popular</span>
            <h3 class="pricing-card-title">Growth</h3>
            <div class="pricing-card-price">₹4,999 <span>/ month</span></div>
            <p style="font-size:0.85rem; color:var(--text-secondary);">For growing businesses looking to accelerate shortlists.</p>
            <ul class="pricing-features-list">
              <li>5 Live job links</li>
              <li>Unlimited candidate profiles</li>
              <li>Custom WhatsApp templates</li>
              <li>Interactive slot scheduler</li>
              <li>Theme options (Light & Dark)</li>
            </ul>
            <a href="#register" class="btn btn-primary btn-full">Select Growth</a>
          </div>

          <div class="pricing-card">
            <h3 class="pricing-card-title">Agency</h3>
            <div class="pricing-card-price">₹12,999 <span>/ month</span></div>
            <p style="font-size:0.85rem; color:var(--text-secondary);">For professional recruiting outfits managing multiple clients.</p>
            <ul class="pricing-features-list">
              <li>20 Live job links</li>
              <li>Team collaboration controls</li>
              <li>Priority AI fits rating</li>
              <li>24/7 dedicated assistance</li>
            </ul>
            <a href="#register" class="btn btn-secondary btn-full">Get Agency License</a>
          </div>
        </div>
      </section>

      <!-- FAQ Section Accordion -->
      <section class="faq-section" id="faq-anchor">
        <h2 style="text-align:center; margin-bottom:24px;">Frequently Asked Questions</h2>
        <div class="faq-container">
          <div class="faq-item" onclick="toggleFaqItem(this)">
            <div class="faq-question">How accurate is the AI screening score?</div>
            <p class="faq-answer">Our fit engine matches candidate resume text against required experience, departments, and required skills tags explicitly configured. It returns a deterministic keyword relevance index.</p>
          </div>
          <div class="faq-item" onclick="toggleFaqItem(this)">
            <div class="faq-question">Can we connect candidate databases?</div>
            <p class="faq-answer">Yes, each role has a unique apply page. Submissions route straight to candidate rows in your portal immediately.</p>
          </div>
          <div class="faq-item" onclick="toggleFaqItem(this)">
            <div class="faq-question">Is there support for bulk actions?</div>
            <p class="faq-answer">Yes. The table view includes candidate selection checkboxes, showing bulk shortlist, reject, or scheduling actions instantly.</p>
          </div>
          <div class="faq-item" onclick="toggleFaqItem(this)">
            <div class="faq-question">Do candidates need to register accounts?</div>
            <p class="faq-answer">No. Candidate experience is completely frictionless. They simply input details, paste keywords, or drop PDF resumes directly on the apply link.</p>
          </div>
        </div>
      </section>

      <!-- Final CTA -->
      <section class="final-cta">
        <h2 style="margin-bottom:12px;">Find the right candidates faster.</h2>
        <p style="color:var(--text-secondary); margin-bottom:24px; max-width:500px; margin-left:auto; margin-right:auto;">Let AI handle resume screening so your team can focus on hiring.</p>
        <div style="display:flex; justify-content:center; gap:12px;">
          <a href="#register" class="btn btn-primary btn-lg">Start Free</a>
          <a href="#login" class="btn btn-secondary btn-lg">Book Demo</a>
        </div>
      </section>

      <!-- Footer -->
      <footer class="landing-footer">
        <div class="footer-grid">
          <div class="footer-col">
            <div class="landing-nav-brand" style="margin-bottom:12px;">
              <div class="logo-mark">H</div>
              <span class="logo-name" style="color:#0f172a;">Hiring</span>
            </div>
            <p style="font-size:0.8rem; color:#64748b;">Enterprise screening outpost.</p>
          </div>
          <div class="footer-col">
            <h5>Product</h5>
            <ul>
              <li><a href="#features-anchor">Features</a></li>
              <li><a href="#pricing-anchor">Pricing</a></li>
              <li><a href="#how-it-works-anchor">Workflows</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h5>Company</h5>
            <ul>
              <li><a href="#customers-anchor">Customers</a></li>
              <li><a href="#">About Us</a></li>
              <li><a href="#">Security</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h5>Resources</h5>
            <ul>
              <li><a href="#">Recruiter Guides</a></li>
              <li><a href="#">FAQ API</a></li>
              <li><a href="#">Help Center</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h5>Compliance</h5>
            <ul>
              <li><a href="#">Privacy policy</a></li>
              <li><a href="#">Terms of service</a></li>
              <li><a href="#">GDPR compliance</a></li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          &copy; 2026 Hiring Outpost Technology. All rights reserved. Made in Stripe & Ashby layout patterns.
        </div>
      </footer>
    </div>
  `;
}

// Interactive showcase selector
window.selectShowcaseTab = function(tab) {
  document.querySelectorAll('.showcase-tab-btn').forEach(btn => btn.classList.remove('active'));
  const btn = document.querySelector(`.showcase-tab-btn[data-tab="${tab}"]`);
  if (btn) btn.classList.add('active');

  const content = document.getElementById('showcase-display-content');
  if (!content) return;

  if (tab === 'table') {
    content.innerHTML = `
      <div style="padding:24px; text-align:left;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
          <div style="font-weight:700; font-size:1rem; color:var(--text-primary);">All Candidates Pipeline Table</div>
          <span class="badge badge-blue">Active Pipeline View</span>
        </div>
        <table class="table" style="border:1.5px solid var(--border-subtle); border-radius:8px;">
          <thead>
            <tr>
              <th class="checkbox-cell"><input type="checkbox" checked disabled></th>
              <th>Candidate</th>
              <th>Role</th>
              <th>AI Fit</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="checkbox-cell"><input type="checkbox" checked disabled></td>
              <td><strong>Amit Patel</strong><br><span style="font-size:0.75rem; color:var(--text-secondary);">IIT Bombay · Senior Backend</span></td>
              <td>React Developer</td>
              <td><span class="score-ring high">94</span></td>
              <td><span class="status-badge status-shortlisted">Shortlisted</span></td>
            </tr>
            <tr>
              <td class="checkbox-cell"><input type="checkbox" checked disabled></td>
              <td><strong>Karan Singh</strong><br><span style="font-size:0.75rem; color:var(--text-secondary);">VIT Chennai · Node Lead</span></td>
              <td>Node.js Developer</td>
              <td><span class="score-ring high">88</span></td>
              <td><span class="status-badge status-shortlisted">Shortlisted</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
  } else if (tab === 'kanban') {
    content.innerHTML = `
      <div style="padding:24px; text-align:left;">
        <div style="font-weight:700; font-size:1rem; color:var(--text-primary); margin-bottom:16px;">Visual Kanban Stages</div>
        <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:16px;">
          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px;">
            <div style="font-weight:700; font-size:0.8rem; color:#475569; margin-bottom:10px;">Inbound Review (5)</div>
            <div style="background:#fff; border:1px solid #e2e8f0; padding:10px; border-radius:6px; font-size:0.82rem; font-weight:600; margin-bottom:8px;">Aditi Sharma <span class="badge badge-gray" style="float:right;">62</span></div>
            <div style="background:#fff; border:1px solid #e2e8f0; padding:10px; border-radius:6px; font-size:0.82rem; font-weight:600;">Vikram Goel <span class="badge badge-gray" style="float:right;">58</span></div>
          </div>
          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px;">
            <div style="font-weight:700; font-size:0.8rem; color:#475569; margin-bottom:10px;">Shortlisted (3)</div>
            <div style="background:#fff; border:1px solid #e2e8f0; padding:10px; border-radius:6px; font-size:0.82rem; font-weight:600; border-left:3px solid #10b981;">Amit Patel <span class="badge badge-green" style="float:right;">94</span></div>
          </div>
          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px;">
            <div style="font-weight:700; font-size:0.8rem; color:#475569; margin-bottom:10px;">Interviews Timeline (2)</div>
            <div style="background:#fff; border:1px solid #e2e8f0; padding:10px; border-radius:6px; font-size:0.82rem; font-weight:600; border-left:3px solid #7c3aed;">Karan Singh <span class="badge badge-purple" style="float:right;">88</span></div>
          </div>
        </div>
      </div>
    `;
  } else if (tab === 'ai') {
    content.innerHTML = `
      <div style="padding:24px; text-align:left;">
        <div style="font-weight:700; font-size:1rem; color:var(--text-primary); margin-bottom:12px;">🤖 Automated Profile Keyword Matching</div>
        <div style="background:#f5f3ff; border-radius:8px; padding:16px; margin-bottom:12px; border:1px solid #ddd6fe;">
          <strong style="color:#5b21b6; font-size:0.9rem;">Matching Skills Verified</strong>
          <ul style="margin-top:8px; padding-left:16px; font-size:0.85rem; color:#475569; line-height:1.6;">
            <li>Exceeds the experience requirement by 2 years</li>
            <li>Identified technical skills: React.js, TypeScript, Node.js, Redux</li>
            <li>Fills VIT Chennai graduation profile criteria</li>
          </ul>
        </div>
        <div style="background:#fef2f2; border-radius:8px; padding:16px; border:1px solid #fecaca;">
          <strong style="color:#991b1b; font-size:0.9rem;">Recruiter Warnings</strong>
          <ul style="margin-top:8px; padding-left:16px; font-size:0.85rem; color:#475569; line-height:1.6;">
            <li>Current notice period is 90 days</li>
          </ul>
        </div>
      </div>
    `;
  } else if (tab === 'calendar') {
    content.innerHTML = `
      <div style="padding:24px; text-align:left;">
        <div style="font-weight:700; font-size:1rem; color:var(--text-primary); margin-bottom:12px;">Interview Timeline Timestamps</div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px;">
          <div style="padding:16px; background:#f5f3ff; border:1px solid #ddd6fe; border-radius:8px;">
            <div style="font-weight:700; font-size:0.9rem; color:#5b21b6;">Monday, Jun 29 at 10:00 AM</div>
            <div style="font-size:0.85rem; color:#6d28d9; margin-top:4px;">👤 Candidate: Karan Singh (Node Developer)</div>
          </div>
          <div style="padding:16px; background:#ecfdf5; border:1px solid #a7f3d0; border-radius:8px;">
            <div style="font-weight:700; font-size:0.9rem; color:#065f46;">Tuesday, Jun 30 at 2:00 PM</div>
            <div style="font-size:0.85rem; color:#047857; margin-top:4px;">🟢 Slot Status: Available (Click to schedule fit)</div>
          </div>
        </div>
      </div>
    `;
  }
};

// FAQ Toggle helper
window.toggleFaqItem = function(element) {
  element.classList.toggle('open');
};

// ─── SCREEN 2: Login ───────────────────────────────────────────────────────────
function renderLogin() {
  return `
    <div class="auth-page">
      <div class="auth-container">
        <div class="auth-left">
          <div class="auth-brand">
            <div class="auth-brand-mark">H</div>
            <span class="auth-brand-name">Hiring</span>
          </div>
          <div>
            <div class="auth-tagline">Optimal screening for busy teams.</div>
            <ul class="auth-features">
              <li><div class="auth-feature-dot">⚡</div> Light-speed drawer candidate review</li>
              <li><div class="auth-feature-dot">🪄</div> Automated background ranking</li>
              <li><div class="auth-feature-dot">💬</div> Customizable WhatsApp outbound messages</li>
            </ul>
          </div>
          <div style="font-size:0.75rem; color:rgba(255,255,255,0.45);">Demo: priya@techcorp.com / password123</div>
        </div>
        <div class="auth-right">
          <div class="auth-form-title">Log in to Hiring</div>
          <div class="auth-form-sub">Enter credentials to view your pipeline</div>

          <div id="auth-error" class="alert alert-error" style="display:none;"></div>

          <form onsubmit="handleLogin(event)">
            <div class="form-group">
              <label>Work Email</label>
              <input type="email" class="input" id="login-email" placeholder="you@company.com" required value="priya@techcorp.com" autocomplete="email">
            </div>
            <div class="form-group">
              <label>Password</label>
              <input type="password" class="input" id="login-password" placeholder="Enter password" required value="password123" autocomplete="current-password">
            </div>
            <div style="text-align:right; margin-bottom:16px;">
              <a href="#forgot-password" style="font-size:0.75rem; color:var(--text-link);">Forgot password?</a>
            </div>
            <button type="submit" class="btn btn-primary btn-full btn-lg" id="login-btn">Sign In</button>
          </form>

          <div class="auth-footer-link">
            Need an account? <a href="#register">Create one free</a>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ─── SCREEN 3: Register ────────────────────────────────────────────────────────
function renderRegister() {
  return `
    <div class="auth-page">
      <div class="auth-container">
        <div class="auth-left">
          <div class="auth-brand">
            <div class="auth-brand-mark">H</div>
            <span class="auth-brand-name">Hiring</span>
          </div>
          <div>
            <div class="auth-tagline">Recruiter efficiency, redefined.</div>
            <ul class="auth-features">
              <li><div class="auth-feature-dot">✓</div> No credit card needed</li>
              <li><div class="auth-feature-dot">✓</div> Dynamic layout adjustments</li>
              <li><div class="auth-feature-dot">✓</div> Linear keyboard shortcuts</li>
            </ul>
          </div>
          <div style="font-size:0.75rem; color:rgba(255,255,255,0.45);">Set up your company in 20 seconds</div>
        </div>
        <div class="auth-right">
          <div class="auth-form-title">Create Workspace</div>
          <div class="auth-form-sub">Start ranking resumes instantly</div>

          <div id="auth-error" class="alert alert-error" style="display:none;"></div>

          <form onsubmit="handleRegister(event)">
            <div class="form-row">
              <div class="form-group">
                <label>Your Name</label>
                <input type="text" class="input" id="reg-name" placeholder="Priya Sharma" required autocomplete="name">
              </div>
              <div class="form-group">
                <label>Company Name</label>
                <input type="text" class="input" id="reg-company" placeholder="TechCorp" required>
              </div>
            </div>
            <div class="form-group">
              <label>Work Email</label>
              <input type="email" class="input" id="reg-email" placeholder="priya@company.com" required autocomplete="email">
            </div>
            <div class="form-group">
              <label>Password</label>
              <input type="password" class="input" id="reg-password" placeholder="Min. 6 chars" required minlength="6" autocomplete="new-password">
            </div>
            <button type="submit" class="btn btn-primary btn-full btn-lg" id="reg-btn">Create Free Account</button>
          </form>

          <div class="auth-footer-link">
            Already registered? <a href="#login">Login</a>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ─── SCREEN 4: Forgot Password ─────────────────────────────────────────────────
function renderForgotPassword() {
  return `
    <div class="auth-page">
      <div class="auth-container" style="max-width:440px; grid-template-columns:1fr;">
        <div class="auth-right" style="padding:32px;">
          <a href="#login" style="font-size:0.75rem; color:var(--text-secondary); margin-bottom:16px; display:inline-block;">← Back to login</a>
          <div class="auth-form-title">Reset Password</div>
          <div class="auth-form-sub">We will issue a temporary password immediately</div>

          <div id="fp-message" class="alert" style="display:none;"></div>

          <form onsubmit="handleForgotPassword(event)" id="fp-form">
            <div class="form-group">
              <label>Your Work Email</label>
              <input type="email" class="input" id="fp-email" placeholder="you@company.com" required>
            </div>
            <button type="submit" class="btn btn-primary btn-full btn-lg" id="fp-btn">Retrieve Credentials</button>
          </form>

          <div id="fp-result" style="display:none; margin-top:12px; padding:16px; background:var(--success-bg); border:1px solid var(--success); border-radius:8px;">
            <div style="font-weight:600; color:var(--success-text); font-size:0.85rem; margin-bottom:4px;">🔑 Password Reset Successful</div>
            <div style="font-size:0.8rem; color:var(--success-text);">
              Temporary Password: <strong id="fp-temp-pass" style="font-family:monospace; font-size:0.95rem; display:block; margin:4px 0; background:rgba(0,0,0,0.3); padding:4px 8px; border-radius:4px; text-align:center;"></strong>
            </div>
            <a href="#login" class="btn btn-success btn-full btn-sm" style="margin-top:12px;">Proceed to Login</a>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ─── SCREEN 5: Dashboard ───────────────────────────────────────────────────────
function renderDashboard() {
  const d = state.dashboardData;
  const stats = d ? d.stats : {};
  const recentJobs = d ? d.recentJobs : state.jobs.slice(0, 3);
  const recentCandidates = d ? d.recentCandidates : state.candidates.slice(0, 5);

  const statCards = [
    { label: 'Active Jobs',         value: stats.activeJobs || 0,        icon: '💼', cls: 'blue',   colorCls: 'has-blue',   sub: 'Open roles' },
    { label: 'Total Applicants',    value: stats.totalApplicants || 0,   icon: '👥', cls: 'green',  colorCls: 'has-green',  sub: 'Cumulative submissions' },
    { label: 'AI Shortlisted',      value: stats.aiShortlisted || 0,     icon: '⭐', cls: 'purple', colorCls: 'has-purple', sub: 'Fit score > 75%' },
    { label: 'Upcoming Interviews', value: stats.interviewsScheduled || 0,icon: '📅', cls: 'orange', colorCls: 'has-orange', sub: 'Booked slots' }
  ];

  const upcomingSlots = state.interviewSlots.filter(s => s.status === 'Booked' || s.status === 'Confirmed').slice(0, 4);

  return `
    <div>
      <div class="page-header">
        <div class="page-header-left">
          <h2>Recruitment Terminal 👋</h2>
          <p>Outpost status metrics for ${state.companySettings?.name || state.currentUser?.company || 'your workspace'}</p>
        </div>
        <a href="#create-job" class="btn btn-primary">+ Post Role</a>
      </div>

      <!-- Stats Grid -->
      <div class="stats-grid">
        ${statCards.map(s => `
          <div class="stat-card ${s.colorCls}">
            <div class="stat-icon ${s.cls}">${s.icon}</div>
            <div class="stat-body">
              <div class="stat-label">${s.label}</div>
              <div class="stat-value">${s.value}</div>
              <div class="stat-sub">${s.sub}</div>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="dashboard-grid">
        <!-- Main Column -->
        <div>
          <!-- Recent Candidates Table Redesign -->
          <div class="card" style="margin-bottom:20px;">
            <div class="card-header">
              <span class="card-title">Recent Applicants</span>
              <a href="#candidates" class="btn btn-ghost btn-sm">Browse All 👥</a>
            </div>
            ${recentCandidates.length === 0 ? `
              <div class="empty-state">
                <div class="empty-state-icon">👥</div>
                <div class="empty-state-title">Pipeline empty</div>
                <div class="empty-state-desc">Distribute apply URLs to see candidates loaded.</div>
              </div>
            ` : `
              <div class="table-wrapper" style="border:none; border-radius:0;">
                <table class="table">
                  <thead>
                    <tr>
                      <th>Candidate</th>
                      <th>Job Profile</th>
                      <th>AI Fit Score</th>
                      <th>Status</th>
                      <th>Applied</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${recentCandidates.map(c => {
                      const job = state.jobs.find(j => j.id === c.jobId);
                      const sc = c.score || (c.aiResult?.overall_score);
                      const scoreClass = getScoreClass(sc);
                      return `
                        <tr onclick="navigate('#candidates?id=${c.id}')">
                          <td>
                            <div style="display:flex; align-items:center; gap:8px;">
                              <div class="sidebar-avatar" style="width:28px; height:28px; font-size:0.7rem;">${getInitials(c.name)}</div>
                              <div>
                                <div class="candidate-name">${c.name}</div>
                                <div class="candidate-role">${c.currentDesignation || '—'}</div>
                              </div>
                            </div>
                          </td>
                          <td>${job ? job.title : '—'}</td>
                          <td>
                            ${sc ? `
                              <div style="display:flex; align-items:center; gap:6px;">
                                <div class="score-ring ${scoreClass}" style="width:26px; height:26px; font-size:0.65rem;">${sc}</div>
                                <span style="font-size:0.72rem; color:var(--text-secondary);">${c.matchLabel || c.aiResult?.match_label || ''}</span>
                              </div>
                            ` : '—'}
                          </td>
                          <td><span class="status-badge ${getStatusBadgeClass(c.status)}">${c.status}</span></td>
                          <td class="text-muted text-xs">${timeAgo(c.appliedDate)}</td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </div>

          <!-- Active Roles list -->
          <div class="card">
            <div class="card-header">
              <span class="card-title">Live Openings</span>
              <a href="#my-jobs" class="btn btn-ghost btn-sm">Manage openings</a>
            </div>
            <div class="card-body" style="padding:8px 16px;">
              ${recentJobs.length === 0 ? `
                <div class="empty-state" style="padding:16px;">
                  <div class="empty-state-title">No jobs created</div>
                  <a href="#create-job" class="btn btn-primary btn-sm" style="margin-top:6px;">Post Role</a>
                </div>
              ` : recentJobs.map(j => `
                <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 0; border-bottom:1px solid var(--border-subtle);" onclick="navigate('#job-detail?jobId=${j.id}')" style="cursor:pointer;">
                  <div>
                    <div style="font-weight:600; font-size:0.85rem; color:var(--text-primary); cursor:pointer;" onclick="navigate('#job-detail?jobId=${j.id}')">${j.title}</div>
                    <div style="font-size:0.72rem; color:var(--text-secondary);">${j.department || 'General'} · ${j.location || 'Remote'} · ${j.type}</div>
                  </div>
                  <div style="display:flex; align-items:center; gap:10px;">
                    <span style="font-size:0.75rem; color:var(--text-muted);">${j.candidateCount || 0} applications</span>
                    <span class="badge ${j.status === 'Active' ? 'badge-green' : 'badge-gray'}">${j.status}</span>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- Sidebar Panel: Calendar & Insights -->
        <div>
          <!-- Upcoming slots -->
          <div class="card" style="margin-bottom:16px;">
            <div class="card-header"><span class="card-title">Calendar Timeline</span></div>
            <div class="card-body" style="padding:12px;">
              ${upcomingSlots.length === 0 ? `
                <div style="font-size:0.75rem; color:var(--text-muted); text-align:center; padding:12px 0;">
                  No scheduled sessions. Shortlist candidates to schedule interviews.
                </div>
              ` : upcomingSlots.map(s => `
                <div style="padding:8px 10px; background:var(--bg-main); border-radius:6px; border:1px solid var(--border-subtle); margin-bottom:6px;">
                  <div style="font-size:0.75rem; font-weight:700; color:var(--text-primary);">${formatDate(s.date)} at ${s.time}</div>
                  <div style="font-size:0.72rem; color:var(--text-secondary); margin-top:2px;">👤 ${s.candidateName}</div>
                </div>
              `).join('')}
              <a href="#interviews" class="btn btn-secondary btn-full btn-sm" style="margin-top:8px;">Open Calendar</a>
            </div>
          </div>

          <!-- AI Insights Engine -->
          <div class="card">
            <div class="card-header"><span class="card-title">🤖 Fit Engine Insights</span></div>
            <div class="card-body">
              ${recentCandidates.length > 0 ? `
                <div style="font-size:0.8rem; color:var(--text-secondary); line-height:1.5; margin-bottom:8px;">
                  Active pipeline contains <strong>${recentCandidates.filter(c => (c.score || c.aiResult?.overall_score) >= 75).length}</strong> optimal fit profiles (Score > 75).
                </div>
                <div style="background:var(--success-bg); border-radius:6px; padding:10px; font-size:0.75rem; color:var(--success-text); border:1px solid var(--success);">
                  💡 Recommendations: Priorities should focus on contacting Strong Fit matches immediately. Screen matching skills via contextual outreach.
                </div>
              ` : `
                <div style="font-size:0.75rem; color:var(--text-muted); text-align:center; padding:12px 0;">
                  AI details compile automatically upon submissions.
                </div>
              `}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ─── SCREEN 6: Create / Edit Job (Split View with Live Preview) ────────────────
function renderCreateJob(query = {}) {
  const editId = query.edit;
  const editJob = editId ? state.jobs.find(j => j.id === editId) : null;
  const v = editJob || {};
  const isEdit = !!editJob;

  return `
    <div>
      <div class="page-header">
        <div class="page-header-left">
          <h2>${isEdit ? 'Edit Job Posting' : 'Post New Role'}</h2>
          <p>Fill in parameters to instantly publish application pages</p>
        </div>
        <a href="#my-jobs" class="btn btn-secondary">Cancel</a>
      </div>

      <div style="display:grid; grid-template-columns:1.1fr 0.9fr; gap:20px; align-items:start;">
        <!-- Left: Form -->
        <form onsubmit="handleJobSubmit(event, '${editId || ''}')" id="job-form">
          <div class="card" style="margin-bottom:16px;">
            <div class="card-header"><span class="card-title">Role Outline</span></div>
            <div class="card-body">
              <div class="form-group">
                <label>Job Title <span style="color:var(--danger);">*</span></label>
                <input type="text" class="input" id="job-title" placeholder="e.g. Senior Frontend Dev" required value="${v.title || ''}" oninput="updateLivePreview()">
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Department</label>
                  <input type="text" class="input" id="job-dept" placeholder="Engineering" value="${v.department || ''}" oninput="updateLivePreview()">
                </div>
                <div class="form-group">
                  <label>Location</label>
                  <input type="text" class="input" id="job-location" placeholder="Remote / Mumbai" value="${v.location || ''}" oninput="updateLivePreview()">
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Employment Type</label>
                  <select class="input" id="job-type" onchange="updateLivePreview()">
                    ${['Full-time','Part-time','Contract','Internship','Freelance'].map(t => `<option ${v.type === t ? 'selected' : ''}>${t}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label>Work Mode</label>
                  <select class="input" id="job-mode" onchange="updateLivePreview()">
                    ${['On-site','Remote','Hybrid'].map(t => `<option ${v.mode === t ? 'selected' : ''}>${t}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Min. Experience (Years)</label>
                  <input type="number" class="input" id="job-exp" placeholder="0" min="0" max="30" value="${v.minExperience || 0}" oninput="updateLivePreview()">
                </div>
                <div class="form-group">
                  <label>Application Deadline</label>
                  <input type="date" class="input" id="job-deadline" value="${v.deadline || ''}" onchange="updateLivePreview()">
                </div>
              </div>
            </div>
          </div>

          <!-- Compensation -->
          <div class="card" style="margin-bottom:16px;">
            <div class="card-header"><span class="card-title">Salary & Hide Checks</span></div>
            <div class="card-body">
              <div class="form-row">
                <div class="form-group">
                  <label>Min Salary (₹/year)</label>
                  <input type="number" class="input" id="job-sal-min" placeholder="e.g. 800000" value="${v.salaryMin || ''}" oninput="updateLivePreview()">
                </div>
                <div class="form-group">
                  <label>Max Salary (₹/year)</label>
                  <input type="number" class="input" id="job-sal-max" placeholder="e.g. 1400000" value="${v.salaryMax || ''}" oninput="updateLivePreview()">
                </div>
              </div>
              <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-weight:400;">
                <input type="checkbox" id="job-hide-salary" ${v.hideSalary ? 'checked' : ''} onchange="updateLivePreview()">
                <span style="font-size:0.8rem; color:var(--text-secondary);">Hide salary structure from applicants</span>
              </label>
            </div>
          </div>

          <!-- Skills tags input -->
          <div class="card" style="margin-bottom:16px;">
            <div class="card-header"><span class="card-title">Skills Verification Tags</span></div>
            <div class="card-body">
              <div class="form-group">
                <label>Required Skills <span style="color:var(--danger);">*</span></label>
                <div class="tags-container" id="req-skills-container" onclick="document.getElementById('req-skill-input').focus()">
                  ${(v.requiredSkills || []).map(s => `<span class="tag">${s}<span class="tag-remove" onclick="removeTag('req-skills-container','${s}'); updateLivePreview();">×</span></span>`).join('')}
                  <input type="text" class="tag-input" id="req-skill-input" placeholder="Type & Press Enter" onkeydown="handleTagInput(event,'req-skills-container','req-skill-input')">
                </div>
                <div class="input-hint">Type skill and hit Enter. These keywords trigger AI score logic.</div>
              </div>
              <div class="form-group">
                <label>Preferred Skills</label>
                <div class="tags-container" id="pref-skills-container" onclick="document.getElementById('pref-skill-input').focus()">
                  ${(v.preferredSkills || []).map(s => `<span class="tag" style="background:var(--bg-main);color:var(--text-secondary);">${s}<span class="tag-remove" onclick="removeTag('pref-skills-container','${s}'); updateLivePreview();">×</span></span>`).join('')}
                  <input type="text" class="tag-input" id="pref-skill-input" placeholder="Type & Press Enter" onkeydown="handleTagInput(event,'pref-skills-container','pref-skill-input')">
                </div>
              </div>
            </div>
          </div>

          <!-- Descriptions -->
          <div class="card" style="margin-bottom:16px;">
            <div class="card-header"><span class="card-title">Role Detail Specs</span></div>
            <div class="card-body">
              <div class="form-group">
                <label>Job Description <span style="color:var(--danger);">*</span></label>
                <textarea class="input" id="job-desc" rows="6" placeholder="Details about this role..." required oninput="updateLivePreview()">${v.description || ''}</textarea>
              </div>
              <div class="form-group">
                <label>Responsibilities (one per line)</label>
                <textarea class="input" id="job-resp" rows="4" placeholder="List core tasks..." oninput="updateLivePreview()">${(v.responsibilities || []).join('\n')}</textarea>
              </div>
              <div class="form-group">
                <label>Qualifications</label>
                <textarea class="input" id="job-quals" rows="2" placeholder="Degrees/Experience targets" oninput="updateLivePreview()">${v.qualifications || ''}</textarea>
              </div>
            </div>
          </div>

          <div style="display:flex; justify-content:flex-end; gap:10px;">
            ${isEdit ? `<button type="button" class="btn btn-danger" onclick="handleDeleteJob('${editId}')">Delete Role</button>` : ''}
            <button type="submit" class="btn btn-primary btn-lg" id="job-submit-btn">${isEdit ? '💾 Update Role' : '🚀 Publish & Go Live'}</button>
          </div>
        </form>

        <!-- Right: Live Preview Panel -->
        <div style="position:sticky; top:80px;">
          <div style="font-size:0.75rem; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:8px; display:flex; align-items:center; gap:6px;">
            <span style="display:inline-block; width:6px; height:6px; border-radius:50%; background:var(--success); animation:shimmer 1.5s infinite;"></span>
            Live Applicant Page Preview
          </div>
          <div class="card" style="border:1px dashed var(--indigo-500); background:rgba(14, 19, 31, 0.02);">
            <div class="card-body" id="live-preview-box">
              <!-- Rendered by JS live -->
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ─── SCREEN 7: My Jobs ─────────────────────────────────────────────────────────
function renderMyJobs() {
  const jobs = state.jobs;

  return `
    <div>
      <div class="page-header">
        <div class="page-header-left">
          <h2>My Jobs</h2>
          <p>${jobs.length} job${jobs.length !== 1 ? 's' : ''} active in this workspace</p>
        </div>
        <a href="#create-job" class="btn btn-primary">+ Post Role</a>
      </div>

      ${jobs.length === 0 ? `
        <div class="card">
          <div class="empty-state">
            <div class="empty-state-icon">💼</div>
            <div class="empty-state-title">Workspace is empty</div>
            <div class="empty-state-desc">Create your first role profile to distribute apply link endpoints.</div>
            <a href="#create-job" class="btn btn-primary">Post Role</a>
          </div>
        </div>
      ` : `
        <div class="jobs-grid">
          ${jobs.map(job => {
            const candidateCount = job.candidateCount || 0;
            return `
              <div class="job-card" onclick="navigate('#job-detail?jobId=${job.id}')">
                <div class="job-card-header">
                  <div>
                    <div class="job-card-title">${job.title}</div>
                    <div class="job-card-dept">${job.department || 'General'}</div>
                  </div>
                  <span class="badge ${job.status === 'Active' ? 'badge-green' : 'badge-gray'}">${job.status}</span>
                </div>

                <div class="job-card-meta">
                  <span class="job-meta-item">📍 ${job.location || 'Remote'}</span>
                  <span class="job-meta-item">💼 ${job.type}</span>
                  <span class="job-meta-item">🏢 ${job.mode}</span>
                  ${!job.hideSalary && job.salaryMin ? `<span class="job-meta-item">💰 ${formatSalary(job.salaryMin)} – ${formatSalary(job.salaryMax)}</span>` : ''}
                </div>

                <div class="job-card-skills">
                  ${(job.requiredSkills || []).slice(0, 4).map(s => `<span class="skill-tag">${s}</span>`).join('')}
                  ${job.requiredSkills?.length > 4 ? `<span class="skill-tag">+${job.requiredSkills.length - 4} more</span>` : ''}
                </div>

                <div class="job-card-footer">
                  <div style="font-size:0.75rem; color:var(--text-muted);">
                    Posted ${formatDate(job.posted)} · ${candidateCount} candidates
                  </div>
                  <div style="display:flex; gap:6px;" onclick="event.stopPropagation()">
                    <button class="btn btn-ghost btn-sm" onclick="copyJobLink('${job.id}')" title="Copy apply link">🔗 Link</button>
                    <a href="#create-job?edit=${job.id}" class="btn btn-secondary btn-sm">Edit</a>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    </div>
  `;
}

// ─── SCREEN 8: Job Detail ──────────────────────────────────────────────────────
function renderJobDetail(query) {
  const jobId = query.jobId;
  const job = state.jobs.find(j => j.id === jobId);
  if (!job) return `<div class="empty-state"><div class="empty-state-title">Role not located</div><a href="#my-jobs" class="btn btn-secondary">Back to Workspace</a></div>`;

  const candidates = state.candidates.filter(c => c.jobId === jobId);
  const applyLink = getJobApplyLink(jobId);

  return `
    <div>
      <div class="page-header">
        <div style="display:flex; align-items:center; gap:10px;">
          <a href="#my-jobs" class="btn btn-ghost btn-sm">← Back</a>
          <div>
            <h2 style="margin-bottom:2px;">${job.title}</h2>
            <p>${job.department || 'General'} · ${job.location || 'Remote'} · ${job.type}</p>
          </div>
        </div>
        <div style="display:flex; gap:8px;">
          <a href="#create-job?edit=${job.id}" class="btn btn-secondary">Edit Role Settings</a>
          <a href="#candidates?jobId=${jobId}" class="btn btn-primary">Browse Candidates (${candidates.length})</a>
        </div>
      </div>

      <div style="display:grid; grid-template-columns:1fr 300px; gap:20px; align-items:start;">
        <div>
          <!-- Custom Apply link box -->
          <div class="card" style="margin-bottom:16px; border:1px dashed var(--indigo-500); background:rgba(99, 102, 241, 0.03);">
            <div class="card-body">
              <div style="font-size:0.8rem; font-weight:700; color:var(--text-link); margin-bottom:6px;">🔗 Recruiter Outpost Apply Endpoint URL</div>
              <div class="copy-link-box">
                <span class="copy-link-url">${applyLink}</span>
                <button class="btn btn-primary btn-sm" onclick="copyJobLink('${job.id}')">Copy Link</button>
                <a href="${applyLink}" target="_blank" class="btn btn-secondary btn-sm">Open Page</a>
              </div>
              <div class="input-hint">Publish this link on job boards. Submissions route to workspace instantly.</div>
            </div>
          </div>

          <!-- Description -->
          <div class="card" style="margin-bottom:16px;">
            <div class="card-header"><span class="card-title">Role Outline Specs</span></div>
            <div class="card-body">
              <p style="white-space:pre-wrap; line-height:1.6; font-size:0.875rem; color:var(--text-secondary);">${job.description}</p>

              ${job.responsibilities?.length > 0 ? `
                <div style="margin-top:16px; border-top:1px solid var(--border-subtle); padding-top:16px;">
                  <h4 style="margin-bottom:8px;">Core Tasks & Responsibilities</h4>
                  <ul style="padding-left:16px; color:var(--text-secondary); font-size:0.85rem; line-height:1.8;">
                    ${job.responsibilities.map(r => `<li>${r}</li>`).join('')}
                  </ul>
                </div>
              ` : ''}

              ${job.qualifications ? `
                <div style="margin-top:16px; border-top:1px solid var(--border-subtle); padding-top:16px;">
                  <h4 style="margin-bottom:6px;">Qualifications Required</h4>
                  <p style="color:var(--text-secondary); line-height:1.6;">${job.qualifications}</p>
                </div>
              ` : ''}
            </div>
          </div>
        </div>

        <div>
          <!-- Job Overview metrics -->
          <div class="card" style="margin-bottom:16px;">
            <div class="card-header"><span class="card-title">Job Status Summary</span></div>
            <div class="card-body" style="padding:10px 16px;">
              ${[
                ['Location', job.location || 'Remote'],
                ['Work Mode', job.mode],
                ['Experience', `${job.minExperience}+ years`],
                ['Salary Bracket', job.hideSalary ? 'Confidential' : (job.salaryMin ? `${formatSalary(job.salaryMin)} – ${formatSalary(job.salaryMax)}` : '—')],
                ['Deadline Date', job.deadline ? formatDate(job.deadline) : '—'],
                ['Url Clicks', job.clicks || 0]
              ].map(([l, v]) => `
                <div style="display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid var(--border-subtle); font-size:0.75rem;">
                  <span style="color:var(--text-secondary);">${l}</span>
                  <span style="font-weight:600; color:var(--text-primary);">${v}</span>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Skills metrics checklist -->
          <div class="card" style="margin-bottom:16px;">
            <div class="card-header"><span class="card-title">Configured Skills Tags</span></div>
            <div class="card-body">
              <div style="font-size:0.65rem; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:6px;">Required Match</div>
              <div style="display:flex; flex-wrap:wrap; gap:4px; margin-bottom:12px;">
                ${(job.requiredSkills || []).map(s => `<span class="badge badge-blue">${s}</span>`).join('')}
              </div>
              ${job.preferredSkills?.length > 0 ? `
                <div style="font-size:0.65rem; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:6px;">Preferred Match</div>
                <div style="display:flex; flex-wrap:wrap; gap:4px;">
                  ${job.preferredSkills.map(s => `<span class="badge badge-gray">${s}</span>`).join('')}
                </div>
              ` : ''}
            </div>
          </div>

          <!-- Applicants Summary -->
          <div class="card">
            <div class="card-header"><span class="card-title">Applicants Status</span></div>
            <div class="card-body" style="padding:10px 16px;">
              ${[
                ['Total Candidates', candidates.length],
                ['New Review Queue', candidates.filter(c => c.status === 'New').length],
                ['Shortlisted Fit', candidates.filter(c => c.status === 'Shortlisted').length],
                ['Scheduled Interviews', candidates.filter(c => c.status === 'Interview Scheduled').length],
                ['Average AI score', candidates.length > 0 ? Math.round(candidates.reduce((s, c) => s + (c.aiResult?.overall_score || 0), 0) / candidates.length) + '%' : '—']
              ].map(([l, v]) => `
                <div style="display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid var(--border-subtle); font-size:0.75rem;">
                  <span style="color:var(--text-secondary);">${l}</span>
                  <span style="font-weight:700; color:var(--text-primary);">${v}</span>
                </div>
              `).join('')}
              <a href="#candidates?jobId=${job.id}" class="btn btn-primary btn-full btn-sm" style="margin-top:12px;">Browse Candidates</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ─── SCREEN 9: Candidates Table (Outpost drawer flow & filters) ────────────────
function renderCandidates(query) {
  let candidates = [...state.candidates];
  const filterJobId = query.jobId || '';
  const filterStatus = query.status || '';
  const filterSearch = query.search || '';
  const filterScore = query.score || '';

  // Filter application list
  if (filterJobId) candidates = candidates.filter(c => c.jobId === filterJobId);
  if (filterStatus) candidates = candidates.filter(c => c.status === filterStatus);
  if (filterScore) candidates = candidates.filter(c => (c.aiResult?.overall_score || 0) >= parseInt(filterScore));
  if (filterSearch) {
    const s = filterSearch.toLowerCase();
    candidates = candidates.filter(c =>
      c.name.toLowerCase().includes(s) ||
      c.email.toLowerCase().includes(s) ||
      (c.currentDesignation || '').toLowerCase().includes(s) ||
      (c.currentCompany || '').toLowerCase().includes(s) ||
      (c.location || '').toLowerCase().includes(s)
    );
  }

  // Active filters list elements
  const activeFilters = [];
  if (filterJobId) activeFilters.push({ key: 'jobId', label: `Role: ${state.jobs.find(j=>j.id===filterJobId)?.title}` });
  if (filterStatus) activeFilters.push({ key: 'status', label: `Status: ${filterStatus}` });
  if (filterScore) activeFilters.push({ key: 'score', label: `Score >= ${filterScore}` });

  // Get single candidate drawer HTML if specified
  const drawerCandidateId = query.id;
  const drawerCandidate = drawerCandidateId ? state.candidates.find(c => c.id === drawerCandidateId) : null;
  const drawerHTML = drawerCandidate ? renderCandidateDrawerHTML(drawerCandidate) : '';

  return `
    <div>
      <div class="page-header">
        <div class="page-header-left">
          <h2>Candidates Outpost</h2>
          <p>${candidates.length} candidate profile${candidates.length !== 1 ? 's' : ''} in view</p>
        </div>
        <a href="#interviews" class="btn btn-secondary">📅 Interview Outpost</a>
      </div>

      <div class="card">
        <!-- Interactive Ashby Tag Filters Bar -->
        <div class="filters-bar">
          <div class="search-filter">
            <span class="search-filter-icon">🔍</span>
            <input type="text" placeholder="Search by name, company, tags..." value="${filterSearch}"
              oninput="updateCandidateFilter('search', this.value)" id="candidate-search">
          </div>
          <div class="filter-group">
            <select class="filter-select" onchange="updateCandidateFilter('jobId', this.value)">
              <option value="">Filter Role...</option>
              ${state.jobs.map(j => `<option value="${j.id}" ${filterJobId === j.id ? 'selected' : ''}>${j.title}</option>`).join('')}
            </select>
          </div>
          <div class="filter-group">
            <select class="filter-select" onchange="updateCandidateFilter('status', this.value)">
              <option value="">Filter Status...</option>
              ${['New','Shortlisted','Contacted','Interview Scheduled','Rejected','Hired'].map(s => `<option value="${s}" ${filterStatus === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div class="filter-group">
            <select class="filter-select" onchange="updateCandidateFilter('score', this.value)">
              <option value="">Filter Score...</option>
              <option value="75" ${filterScore === '75' ? 'selected' : ''}>75+ Strong Fit</option>
              <option value="55" ${filterScore === '55' ? 'selected' : ''}>55+ Good Fit</option>
              <option value="40" ${filterScore === '40' ? 'selected' : ''}>40+ Partial Fit</option>
            </select>
          </div>
        </div>

        <!-- Render active tag filters chips if present -->
        ${activeFilters.length > 0 ? `
          <div style="padding:10px 20px; border-bottom:1px solid var(--border-subtle); display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            <span style="font-size:0.75rem; color:var(--text-muted); text-transform:uppercase; font-weight:700;">Active:</span>
            ${activeFilters.map(f => `
              <span class="tag" style="padding:3px 10px; font-size:0.8rem;">
                ${f.label}
                <span class="tag-remove" onclick="updateCandidateFilter('${f.key}', '')">×</span>
              </span>
            `).join('')}
            <button class="btn btn-ghost btn-sm" onclick="clearAllFilters()" style="padding:2px 8px; font-size:0.75rem; color:var(--indigo-500);">Clear All</button>
          </div>
        ` : ''}

        ${candidates.length === 0 ? `
          <div class="empty-state">
            <div class="empty-state-icon">👥</div>
            <div class="empty-state-title">No candidate matches</div>
            <div class="empty-state-desc">Try clearing active filters or search terms.</div>
          </div>
        ` : `
          <!-- Candidate table list -->
          <div class="table-wrapper" style="border:none; border-radius:0;">
            <table class="table">
              <thead>
                <tr>
                  <th class="checkbox-cell">
                    <input type="checkbox" id="check-all-candidates" onchange="toggleAllCandidates(this)">
                  </th>
                  <th>Candidate</th>
                  <th>Applying For</th>
                  <th>AI Score</th>
                  <th>Experience</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Applied</th>
                </tr>
              </thead>
              <tbody>
                ${candidates.map(c => {
                  const job = state.jobs.find(j => j.id === c.jobId);
                  const score = c.aiResult?.overall_score;
                  const scoreClass = getScoreClass(score);
                  const isChecked = state.selectedCandidateIds.includes(c.id) ? 'checked' : '';
                  return `
                    <tr onclick="handleCandidateRowClick(event, '${c.id}')">
                      <td class="checkbox-cell" onclick="event.stopPropagation()">
                        <input type="checkbox" class="candidate-row-check" value="${c.id}" ${isChecked} onchange="handleCandidateRowCheck(this, '${c.id}')">
                      </td>
                      <td>
                        <div style="display:flex; align-items:center; gap:8px;">
                          <div class="sidebar-avatar" style="width:28px; height:28px; font-size:0.75rem;">${getInitials(c.name)}</div>
                          <div>
                            <div class="candidate-name">${c.name}</div>
                            <div class="candidate-role">${c.currentDesignation || c.currentCompany || '—'}</div>
                          </div>
                        </div>
                      </td>
                      <td>${job ? job.title : '—'}</td>
                      <td>
                        ${score ? `
                          <div style="display:flex; align-items:center; gap:6px;">
                            <div class="score-ring ${scoreClass}" style="width:26px; height:26px; font-size:0.65rem;">${score}</div>
                            <span style="font-size:0.78rem; color:var(--text-secondary);">${c.aiResult.match_label}</span>
                          </div>
                        ` : '—'}
                      </td>
                      <td>${c.experienceYears || 0} yrs</td>
                      <td>${c.location || '—'}</td>
                      <td><span class="status-badge ${getStatusBadgeClass(c.status)}">${c.status}</span></td>
                      <td class="text-muted text-xs">${timeAgo(c.appliedDate)}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>

      <!-- Ashby-style Bulk Actions Floating Bottom Bar -->
      <div id="bulk-actions-bar" style="position:fixed; bottom:20px; left:50%; transform:translateX(-50%) translateY(100px); display:flex; align-items:center; gap:12px; background:var(--bg-card); border:1.5px solid var(--border-focus); border-radius:12px; padding:12px 20px; box-shadow:var(--shadow-lg); transition:var(--border-subtle); z-index:350;">
        <span style="font-size:0.85rem; font-weight:700; color:var(--text-primary);" id="bulk-selected-label"></span>
        <button class="btn btn-success btn-sm" onclick="handleBulkStatus('Shortlisted')">⭐ Shortlist</button>
        <button class="btn btn-danger btn-sm" onclick="handleBulkStatus('Rejected')">✕ Reject</button>
        <button class="btn btn-secondary btn-sm" onclick="clearBulkSelections()">Clear</button>
      </div>

      <!-- Outpost candidate drawer shell -->
      ${drawerHTML}
    </div>
  `;
}

// Drawer rendering layout logic
function renderCandidateDrawerHTML(c) {
  const job = state.jobs.find(j => j.id === c.jobId);
  const ai = c.aiResult || {};
  const score = ai.overall_score || 0;
  const scoreClass = getScoreClass(score);
  const ext = ai.extracted_info || {};

  return `
    <div class="drawer-backdrop open" id="drawer-backdrop" onclick="closeDrawer()"></div>
    <div class="drawer open" id="candidate-drawer">
      <div class="drawer-header">
        <div class="drawer-title-area">
          <div class="sidebar-avatar" style="width:28px; height:28px; font-size:0.75rem;">${getInitials(c.name)}</div>
          <div>
            <h3 style="margin:0; line-height:1.2;">${c.name}</h3>
            <span class="status-badge ${getStatusBadgeClass(c.status)}" style="margin-top:2px;">${c.status}</span>
          </div>
        </div>
        <button class="drawer-close" onclick="closeDrawer()">×</button>
      </div>

      <!-- Horizontal Tabs -->
      <div style="padding:0 20px; background:var(--bg-main);">
        <div class="drawer-tabs">
          <span class="drawer-tab ${state.activeDrawerTab==='overview'?'active':''}" onclick="switchDrawerTab('overview')">Profile Specs</span>
          <span class="drawer-tab ${state.activeDrawerTab==='resume'?'active':''}" onclick="switchDrawerTab('resume')">Resume View</span>
          <span class="drawer-tab ${state.activeDrawerTab==='whatsapp'?'active':''}" onclick="switchDrawerTab('whatsapp')">WhatsApp Outbound</span>
          <span class="drawer-tab ${state.activeDrawerTab==='notes'?'active':''}" onclick="switchDrawerTab('notes')">Notes & Actions</span>
        </div>
      </div>

      <div class="drawer-body">
        <!-- Tab 1: Profile Specs / Overview -->
        <div class="tab-pane ${state.activeDrawerTab==='overview'?'active':''}">
          <!-- Scoring summary card -->
          <div class="card" style="margin-bottom:16px;">
            <div class="card-body" style="display:flex; align-items:center; gap:16px;">
              <div class="score-ring ${scoreClass}" style="width:52px; height:52px; font-size:1.25rem; border-width:3px; flex-shrink:0;">${score}</div>
              <div>
                <h4 style="font-weight:700; color:var(--text-primary);">AI Match Rating: ${ai.match_label}</h4>
                <p style="font-size:0.85rem; line-height:1.45; margin-top:2px;">Fits: ${ai.summary || 'Summary outline unavailable.'}</p>
              </div>
            </div>
          </div>

          <!-- Display Candidate-Declared Skills (Prominently from candidate apply input) -->
          ${c.skills ? `
            <div class="card" style="margin-bottom:16px;">
              <div class="card-header"><span class="card-title">Candidate Declared Skills</span></div>
              <div class="card-body" style="padding:12px 16px; display:flex; flex-wrap:wrap; gap:6px;">
                ${c.skills.split(',').map(s => s.trim()).filter(Boolean).map(s => `<span class="badge badge-blue">${s}</span>`).join('')}
              </div>
            </div>
          ` : ''}

          <!-- Score Breakdown progress bars -->
          <div class="card" style="margin-bottom:16px;">
            <div class="card-header"><span class="card-title">Score Matrix</span></div>
            <div class="card-body" style="padding:12px 16px;">
              ${ai.score_breakdown ? Object.entries(ai.score_breakdown).map(([k, v]) => `
                <div class="breakdown-item" style="margin-bottom:10px;">
                  <div class="breakdown-label" style="font-size:0.78rem; display:flex; justify-content:space-between; margin-bottom:2px;">
                    <span>${k.charAt(0).toUpperCase() + k.slice(1)}</span>
                    <span style="font-weight:700;">${v}%</span>
                  </div>
                  <div class="score-bar-wrap">
                    <div class="score-bar ${getScoreClass(v)}" style="width:${v}%;"></div>
                  </div>
                </div>
              `).join('') : '<p class="text-muted">Breakdown unavailable.</p>'}
            </div>
          </div>

          <!-- Positives & Flags -->
          <div style="display:grid; grid-template-columns:1fr; gap:16px; margin-bottom:16px;">
            <div class="card">
              <div class="card-header"><span class="card-title" style="color:var(--success-text);">✓ Strengths</span></div>
              <div class="card-body" style="padding:12px;">
                ${(ai.standout_positives || []).map(p => `
                  <div style="font-size:0.8rem; color:var(--text-secondary); margin-bottom:4px; display:flex; gap:4px;">
                    <span style="color:var(--success);">✓</span> ${p}
                  </div>
                `).join('') || '<p style="font-size:0.8rem; color:var(--text-muted);">None noted.</p>'}
              </div>
            </div>
            <div class="card">
              <div class="card-header"><span class="card-title" style="color:var(--danger-text);">⚠ Flags</span></div>
              <div class="card-body" style="padding:12px;">
                ${(ai.red_flags || []).map(p => `
                  <div style="font-size:0.8rem; color:var(--text-secondary); margin-bottom:4px; display:flex; gap:4px;">
                    <span style="color:var(--danger);">⚠</span> ${p}
                  </div>
                `).join('') || '<p style="font-size:0.8rem; color:var(--text-muted);">No compliance flags.</p>'}
              </div>
            </div>
          </div>

          <!-- Extracted Specs -->
          <div class="card">
            <div class="card-header"><span class="card-title">Extracted Details</span></div>
            <div class="card-body" style="padding:12px 16px;">
              ${[
                ['Detected Education', ext.education || '—'],
                ['Declared Experience', ext.experience || '—'],
                ['Previous Workplace', (ext.previous_companies || []).join(', ') || '—'],
                ['Compensation Expectation', c.expectedSalary ? formatSalary(c.expectedSalary) : '—'],
                ['Notice period availability', c.noticePeriod || '—']
              ].map(([l, v]) => `
                <div style="padding:8px 0; border-bottom:1px solid var(--border-subtle); display:flex; justify-content:space-between; font-size:0.8rem;">
                  <span style="color:var(--text-secondary);">${l}</span>
                  <span style="font-weight:600; color:var(--text-primary);">${v}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- Tab 2: Resume file view -->
        <div class="tab-pane ${state.activeDrawerTab==='resume'?'active':''}">
          ${c.resumePath ? `
            <div style="margin-bottom:12px; display:flex; gap:6px;">
              <a href="/${c.resumePath}" target="_blank" class="btn btn-secondary btn-sm">Open File View</a>
              <a href="/${c.resumePath}" download class="btn btn-ghost btn-sm">Download Resume</a>
            </div>
            <!-- Dynamic Iframe PDF display -->
            <div style="width:100%; height:450px; background:var(--bg-main); border:1px solid var(--border-subtle); border-radius:8px; overflow:hidden;">
              <iframe src="/${c.resumePath}" style="width:100%; height:100%; border:none;"></iframe>
            </div>
          ` : `
            <div style="padding:24px; text-align:center; color:var(--text-muted); font-size:0.88rem;">
              No resume PDF uploaded. Candidate text input below:
            </div>
          `}
          
          ${c.resumeText ? `
            <div style="margin-top:12px;">
              <div style="font-size:0.75rem; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:6px;">Resume Text Content</div>
              <div style="background:var(--bg-main); border:1px solid var(--border-subtle); border-radius:6px; padding:12px; font-size:0.8rem; font-family:monospace; white-space:pre-wrap; max-height:260px; overflow-y:auto; color:var(--text-secondary);">${c.resumeText}</div>
            </div>
          ` : ''}
        </div>

        <!-- Tab 3: WhatsApp Custom Outbound messages -->
        <div class="tab-pane ${state.activeDrawerTab==='whatsapp'?'active':''}">
          <div class="card" style="margin-bottom:12px;">
            <div class="card-body">
              <div class="form-group">
                <label>Recruiter Outbound template customization</label>
                <textarea class="input" id="custom-whatsapp-textarea" rows="8" oninput="compileLiveWhatsAppMessage('${c.id}')"></textarea>
              </div>
            </div>
          </div>

          <div style="font-size:0.75rem; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:6px;">Live WhatsApp Message Preview</div>
          <div class="whatsapp-box" id="whatsapp-live-preview" style="margin-bottom:12px;"></div>
          
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <button class="btn btn-whatsapp" onclick="dispatchCustomWhatsApp('${c.id}')">💬 Launch Outbound on WhatsApp</button>
            <span style="font-size:0.75rem; color:var(--text-muted);">Opens window manually</span>
          </div>
        </div>

        <!-- Tab 4: Profile notes and status actions -->
        <div class="tab-pane ${state.activeDrawerTab==='notes'?'active':''}">
          <div class="card" style="margin-bottom:16px;">
            <div class="card-header"><span class="card-title">Workflow Actions</span></div>
            <div class="card-body" style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
              <button class="btn btn-success" onclick="handleDrawerStatusChange('${c.id}', 'Shortlisted')">⭐ Shortlist</button>
              <button class="btn btn-danger" onclick="handleDrawerStatusChange('${c.id}', 'Rejected')">✕ Reject</button>
              <button class="btn btn-secondary" onclick="openScheduleModal('${c.id}')">📅 Schedule Session</button>
              <button class="btn btn-primary" onclick="handleDrawerStatusChange('${c.id}', 'Hired')">🎉 Mark as Hired</button>
            </div>
          </div>

          <div class="card">
            <div class="card-header"><span class="card-title">Recruiter Outpost Notes</span></div>
            <div class="card-body">
              <textarea class="input" id="drawer-candidate-notes" rows="6" placeholder="Add recruiter logs here...">${c.notes || ''}</textarea>
              <button class="btn btn-primary btn-sm btn-full" style="margin-top:10px;" onclick="saveNotesFromDrawer('${c.id}')">Save Logs</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ─── Candidates Screen event actions ──────────────────────────────────────────
window.handleCandidateRowClick = function(e, candidateId) {
  // If user clicked inside the checkbox or buttons, do not open drawer
  if (e.target.closest('.checkbox-cell') || e.target.closest('button')) return;
  
  // Set candidate ID and state query without reloading page
  const { path, query } = getRoute();
  query.id = candidateId;
  const qs = Object.entries(query).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  window.location.hash = `${path}?${qs}`;
};

window.handleCandidateRowCheck = function(checkbox, candidateId) {
  if (checkbox.checked) {
    if (!state.selectedCandidateIds.includes(candidateId)) {
      state.selectedCandidateIds.push(candidateId);
    }
  } else {
    state.selectedCandidateIds = state.selectedCandidateIds.filter(id => id !== candidateId);
  }
  updateBulkActionBar();
};

window.toggleAllCandidates = function(masterCheckbox) {
  const rows = document.querySelectorAll('.candidate-row-check');
  state.selectedCandidateIds = [];
  rows.forEach(r => {
    r.checked = masterCheckbox.checked;
    if (masterCheckbox.checked) {
      state.selectedCandidateIds.push(r.value);
    }
  });
  updateBulkActionBar();
};

function updateBulkActionBar() {
  const bar = document.getElementById('bulk-actions-bar');
  const label = document.getElementById('bulk-selected-label');
  if (!bar || !label) return;

  const count = state.selectedCandidateIds.length;
  if (count > 0) {
    label.textContent = `${count} selected`;
    bar.style.transform = 'translateX(-50%) translateY(0)';
  } else {
    bar.style.transform = 'translateX(-50%) translateY(100px)';
  }
}

window.clearBulkSelections = function() {
  state.selectedCandidateIds = [];
  const master = document.getElementById('check-all-candidates');
  if (master) master.checked = false;
  document.querySelectorAll('.candidate-row-check').forEach(r => r.checked = false);
  updateBulkActionBar();
};

window.handleBulkStatus = async function(status) {
  if (state.selectedCandidateIds.length === 0) return;
  
  const count = state.selectedCandidateIds.length;
  showToast(`Updating status of ${count} candidates to ${status}...`, 'default');
  
  try {
    await Promise.all(state.selectedCandidateIds.map(id => 
      api('PUT', `/api/candidates/${id}/status`, { status })
    ));
    showToast(`Successfully updated ${count} candidates!`, 'success');
    clearBulkSelections();
    renderApp(true); // force reload state
  } catch(e) {
    showToast(e.message, 'error');
  }
};

// ─── Drawer Specific Action Handlers ──────────────────────────────────────────
window.switchDrawerTab = function(tabName) {
  state.activeDrawerTab = tabName;
  // Re-render only drawer content
  const { query } = getRoute();
  const c = state.candidates.find(cand => cand.id === query.id);
  if (!c) return;
  
  // Re-render the drawer HTML viewport
  const container = document.getElementById('app');
  if (!container) return;
  
  // Find current drawer HTML parent and replace
  const drawerHTML = renderCandidateDrawerHTML(c);
  const existingBackdrop = document.getElementById('drawer-backdrop');
  const existingDrawer = document.getElementById('candidate-drawer');
  if (existingBackdrop) existingBackdrop.remove();
  if (existingDrawer) existingDrawer.remove();
  
  // Append new drawer markup
  container.insertAdjacentHTML('beforeend', drawerHTML);
  
  if (tabName === 'whatsapp') {
    initializeWhatsAppDrawerText(c);
  }
};

window.handleDrawerStatusChange = async function(candidateId, status) {
  try {
    await api('PUT', `/api/candidates/${candidateId}/status`, { status });
    const cand = state.candidates.find(c => c.id === candidateId);
    if (cand) cand.status = status;
    showToast(`Candidate marked as "${status}"`, 'success');
    
    const statusEl = document.querySelector('.drawer-header .status-badge');
    if (statusEl) {
      statusEl.textContent = status;
      statusEl.className = `status-badge ${getStatusBadgeClass(status)}`;
    }
    
    renderApp(false);
  } catch(e) {
    showToast(e.message, 'error');
  }
};

window.saveNotesFromDrawer = async function(candidateId) {
  const notes = document.getElementById('drawer-candidate-notes')?.value || '';
  try {
    await api('PUT', `/api/candidates/${candidateId}/notes`, { notes });
    const cand = state.candidates.find(c => c.id === candidateId);
    if (cand) cand.notes = notes;
    showToast('Notes saved successfully', 'success');
  } catch(e) {
    showToast(e.message, 'error');
  }
};

function initializeWhatsAppDrawerText(candidate) {
  const job = state.jobs.find(j => j.id === candidate.jobId);
  const user = state.currentUser;
  const co = state.companySettings;
  const slots = state.interviewSlots.filter(s => s.status === 'Available').slice(0, 3);

  const slotsText = slots.length > 0
    ? slots.map(s => `📅 ${formatDate(s.date)} at ${s.time}`).join('\n')
    : `📅 Monday at 10:00 AM\n📅 Tuesday at 2:00 PM\n📅 Wednesday at 11:00 AM`;

  const message = `Hi ${candidate.name}! 👋\n\nI'm ${user?.name || 'the recruiter'} from *${co?.name || user?.company}*.\n\nWe reviewed your application for *${job?.title || 'the position'}* and we're impressed with your profile!\n\nWe'd love to invite you for an interview. Here are some available slots:\n\n${slotsText}\n\nPlease reply with your preferred slot and we'll confirm it shortly. 😊\n\nLooking forward to connecting!`;
  
  const textarea = document.getElementById('custom-whatsapp-textarea');
  if (textarea) {
    textarea.value = message;
  }
  compileLiveWhatsAppMessage(candidate.id);
}

window.compileLiveWhatsAppMessage = function(candidateId) {
  const textarea = document.getElementById('custom-whatsapp-textarea');
  const preview = document.getElementById('whatsapp-live-preview');
  if (!textarea || !preview) return;

  preview.textContent = textarea.value;
};

window.dispatchCustomWhatsApp = function(candidateId) {
  const candidate = state.candidates.find(c => c.id === candidateId);
  const textarea = document.getElementById('custom-whatsapp-textarea');
  if (!candidate || !textarea) return;

  const phone = candidate.phone?.replace(/\D/g, '') || '';
  const intlPhone = phone.startsWith('91') ? phone : `91${phone}`;
  const message = textarea.value;

  const waLink = `https://wa.me/${intlPhone}?text=${encodeURIComponent(message)}`;
  window.open(waLink, '_blank');
};

// Clear search filters
window.clearAllFilters = function() {
  const { path } = getRoute();
  window.location.hash = path;
};

// ─── SCREEN 11: Interviews ─────────────────────────────────────────────────────
function renderInterviews() {
  const slots = state.interviewSlots;
  const available = slots.filter(s => s.status === 'Available');
  const booked = slots.filter(s => s.status === 'Booked' || s.status === 'Confirmed');

  return `
    <div>
      <div class="page-header">
        <div class="page-header-left">
          <h2>Interview Outpost</h2>
          <p>${slots.length} time slot${slots.length !== 1 ? 's' : ''} total · ${booked.length} booked · ${available.length} available</p>
        </div>
        <button class="btn btn-primary" onclick="openAddSlotModal()">+ Add Session Slot</button>
      </div>

      ${booked.length > 0 ? `
        <div style="margin-bottom:24px;">
          <h3 style="margin-bottom:12px;">Scheduled Timeline</h3>
          <div class="slots-grid">
            ${booked.map(slot => {
              const cand = state.candidates.find(c => c.id === slot.candidateId);
              const job = state.jobs.find(j => j.id === slot.jobId);
              return `
                <div class="slot-card slot-booked">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:6px;">
                    <div>
                      <div class="slot-date">${formatDate(slot.date)}</div>
                      <div class="slot-time">🕐 ${slot.time} · ${slot.duration}</div>
                    </div>
                    <span class="badge badge-purple">${slot.status}</span>
                  </div>
                  ${slot.candidateName ? `<div class="slot-candidate">👤 ${slot.candidateName}</div>` : ''}
                  ${job ? `<div style="font-size:0.75rem; color:var(--text-secondary); margin-top:2px;">For: ${job.title}</div>` : ''}
                  <div style="display:flex; gap:6px; margin-top:10px;">
                    ${cand ? `<a href="#candidates?id=${cand.id}" class="btn btn-ghost btn-sm">View drawer</a>` : ''}
                    <button class="btn btn-secondary btn-sm" onclick="unassignSlot('${slot.id}')">Unassign</button>
                    <button class="btn btn-ghost btn-sm" onclick="deleteSlot('${slot.id}')">🗑</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      <div>
        <h3 style="margin-bottom:12px;">Available Slots</h3>
        ${available.length === 0 ? `
          <div class="card">
            <div class="empty-state">
              <div class="empty-state-icon">📅</div>
              <div class="empty-state-title">No free slots</div>
              <div class="empty-state-desc">Create interview slots so recruiters can drag/assign shortlisted candidates.</div>
              <button class="btn btn-primary btn-sm" onclick="openAddSlotModal()">Add Slot</button>
            </div>
          </div>
        ` : `
          <div class="slots-grid">
            ${available.map(slot => `
              <div class="slot-card slot-available">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:6px;">
                  <div>
                    <div class="slot-date">${formatDate(slot.date)}</div>
                    <div class="slot-time">🕐 ${slot.time}</div>
                    <div class="slot-duration">${slot.duration}</div>
                  </div>
                  <span class="badge badge-green">Free</span>
                </div>
                <div style="display:flex; gap:6px; margin-top:10px;">
                  <button class="btn btn-primary btn-sm" onclick="openAssignModal('${slot.id}')">Assign Candidate</button>
                  <button class="btn btn-ghost btn-sm" onclick="deleteSlot('${slot.id}')">🗑</button>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    </div>

    <!-- Add Slot Modal -->
    <div class="modal-backdrop" id="add-slot-modal">
      <div class="modal">
        <div class="modal-header">
          <div class="modal-title">Add Interview Slot</div>
          <button class="modal-close" onclick="closeModal('add-slot-modal')">×</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>Date <span style="color:var(--danger);">*</span></label>
            <input type="date" class="input" id="slot-date" min="${new Date().toISOString().split('T')[0]}">
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Time <span style="color:var(--danger);">*</span></label>
              <input type="time" class="input" id="slot-time">
            </div>
            <div class="form-group">
              <label>Duration</label>
              <select class="input" id="slot-duration">
                <option>30 min</option>
                <option>45 min</option>
                <option selected>60 min</option>
                <option>90 min</option>
              </select>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="closeModal('add-slot-modal')">Cancel</button>
          <button class="btn btn-primary" onclick="handleAddSlot()">Add Slot</button>
        </div>
      </div>
    </div>

    <!-- Assign Slot Modal -->
    <div class="modal-backdrop" id="assign-slot-modal">
      <div class="modal">
        <div class="modal-header">
          <div class="modal-title">Assign Candidate to Slot</div>
          <button class="modal-close" onclick="closeModal('assign-slot-modal')">×</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>Select Candidate</label>
            <select class="input" id="assign-candidate-select">
              <option value="">— Select shortlisted candidate —</option>
              ${state.candidates.filter(c => ['New','Shortlisted','Contacted'].includes(c.status)).map(c => {
                const job = state.jobs.find(j => j.id === c.jobId);
                return `<option value="${c.id}" data-job="${c.jobId}" data-name="${c.name}">${c.name} — ${job ? job.title : 'Role Unknown'}</option>`;
              }).join('')}
            </select>
          </div>
          <input type="hidden" id="assign-slot-id">
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="closeModal('assign-slot-modal')">Cancel</button>
          <button class="btn btn-primary" onclick="handleAssignSlot()">Assign & Schedule</button>
        </div>
      </div>
    </div>
  `;
}

// ─── SCREEN 12: Settings ───────────────────────────────────────────────────────
function renderSettings() {
  const s = state.companySettings || {};
  const u = state.currentUser || {};

  return `
    <div>
      <div class="page-header">
        <div class="page-header-left">
          <h2>Outpost Settings</h2>
          <p>Configure company profile and defaults</p>
        </div>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:20px; align-items:start;">
        <!-- Company profile Settings -->
        <div class="card">
          <div class="card-header"><span class="card-title">Company Outpost Profile</span></div>
          <div class="card-body">
            <form onsubmit="handleSettingsSave(event)">
              <div class="form-group">
                <label>Company Name</label>
                <input type="text" class="input" id="set-company-name" value="${s.name || u.company || ''}">
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Industry</label>
                  <select class="input" id="set-industry">
                    ${['Engineering / Software','Human Resources','Sales & Marketing','Finance','Healthcare','Manufacturing','Retail','Education','Other'].map(i => `<option ${s.industry === i ? 'selected' : ''}>${i}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label>Company Size</label>
                  <select class="input" id="set-size">
                    ${['1-10','11-50','51-200','201-500','500+'].map(i => `<option ${s.size === i ? 'selected' : ''}>${i}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>City Location</label>
                  <input type="text" class="input" id="set-city" value="${s.city || ''}" placeholder="Mumbai">
                </div>
                <div class="form-group">
                  <label>Brand Accent Color</label>
                  <input type="color" class="input" id="set-color" value="${s.brandColor || '#4f46e5'}" style="height:38px; padding:4px;">
                </div>
              </div>
              <div class="form-group">
                <label>Website URL</label>
                <input type="url" class="input" id="set-website" value="${s.website || ''}" placeholder="https://yourcompany.com">
              </div>
              <div class="form-group">
                <label>Tagline</label>
                <input type="text" class="input" id="set-tagline" value="${s.tagline || ''}" placeholder="Outpost build details">
              </div>
              <div class="form-group">
                <label>Overview Outline</label>
                <textarea class="input" id="set-desc" rows="3" placeholder="Brief outline...">${s.description || ''}</textarea>
              </div>
              <button type="submit" class="btn btn-primary btn-full">Save Changes</button>
            </form>
          </div>
        </div>

        <!-- Account details settings -->
        <div>
          <div class="card" style="margin-bottom:16px;">
            <div class="card-header"><span class="card-title">Session Profile</span></div>
            <div class="card-body">
              <div style="padding:12px; background:var(--bg-main); border-radius:6px; border:1px solid var(--border-subtle); margin-bottom:12px;">
                <div style="font-weight:700; font-size:0.85rem;">${u.name || '—'}</div>
                <div style="font-size:0.75rem; color:var(--text-secondary); margin-top:2px;">${u.email || '—'}</div>
                <div style="font-size:0.72rem; color:var(--text-muted); margin-top:2px;">Company: ${u.company || '—'}</div>
              </div>
              <div class="alert alert-info">
                ℹ Outpost credentials can be altered via password recovery reset flows.
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header"><span class="card-title">Workspace Terminal Zones</span></div>
            <div class="card-body">
              <button class="btn btn-danger btn-full" onclick="handleLogout()">Logout of Workspace</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ─── SCREEN 13: Public Apply Page (With candidate skills input) ───────────────
async function renderApplyPage(query) {
  const jobId = query.jobId;
  if (!jobId) return `<div class="apply-page"><div class="apply-container"><div class="card"><div class="empty-state"><div class="empty-state-title">Url parameters missing</div></div></div></div></div>`;

  try {
    const data = await fetch(`/api/jobs/public/${jobId}`).then(r => r.json());
    if (data.error) throw new Error(data.error);

    const job = data;
    const co = data.companySettings || {};
    const brandColor = co.brandColor || '#4f46e5';

    return `
      <div class="apply-page">
        <div class="apply-container">
          <div class="apply-company-header">
            <div class="apply-company-logo" style="background:${brandColor}; box-shadow:0 0 10px ${brandColor}20;">${getInitials(co.name || job.title)}</div>
            <div>
              <div class="apply-company-name">${co.name || 'Workspace'}</div>
              <div class="apply-company-via">Posted via Outpost Hiring Platform · ${co.city || 'Remote'}</div>
            </div>
          </div>

          <div class="card" style="margin-bottom:16px;">
            <div class="card-body">
              <div class="apply-job-title">${job.title}</div>
              <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:12px;">
                <span class="badge badge-blue">${job.type}</span>
                <span class="badge badge-gray">${job.mode}</span>
                ${job.location ? `<span class="badge badge-gray">📍 ${job.location}</span>` : ''}
                ${job.minExperience ? `<span class="badge badge-gray">⏱ ${job.minExperience}+ yrs exp</span>` : ''}
                ${!job.hideSalary && job.salaryMin ? `<span class="badge badge-green">💰 ${formatSalary(job.salaryMin)} – ${formatSalary(job.salaryMax)}</span>` : ''}
              </div>
              <p style="color:var(--text-secondary); line-height:1.6; font-size:0.88rem; white-space:pre-wrap; border-top:1px solid var(--border-subtle); padding-top:12px; margin-top:12px;">${job.description}</p>
              ${job.requiredSkills?.length > 0 ? `
                <div style="margin-top:12px;">
                  <div style="font-size:0.65rem; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:4px;">Skills Required</div>
                  <div style="display:flex; flex-wrap:wrap; gap:4px;">
                    ${job.requiredSkills.map(s => `<span class="skill-tag">${s}</span>`).join('')}
                  </div>
                </div>
              ` : ''}
            </div>
          </div>

          <div class="apply-form-card">
            <h3 style="margin-bottom:4px;">Submit application specs</h3>
            <p style="margin-bottom:16px; color:var(--text-secondary); font-size:0.85rem;">LIGHTWEIGHT AI screens files dynamically to score match fit</p>

            <div id="apply-error" class="alert alert-error" style="display:none;"></div>
            <div id="apply-success" style="display:none; padding:24px; text-align:center;">
              <div style="font-size:2.5rem; margin-bottom:10px;">🎉</div>
              <h3>Outpost Registered Application</h3>
              <p style="color:var(--text-secondary); font-size:0.85rem; margin-top:4px;">Submission complete. The workspace has cataloged your profile.</p>
            </div>

            <form onsubmit="handleApplicationSubmit(event, '${jobId}')" id="apply-form" enctype="multipart/form-data">
              <div style="font-size:0.8rem; font-weight:700; color:var(--text-muted); text-transform:uppercase; border-bottom:1px solid var(--border-subtle); padding-bottom:4px; margin-bottom:12px;">Candidate Spec Sheet</div>

              <div class="form-row">
                <div class="form-group">
                  <label>Full Name *</label>
                  <input type="text" class="input" name="name" placeholder="Rahul Sharma" required>
                </div>
                <div class="form-group">
                  <label>Phone Number *</label>
                  <input type="tel" class="input" name="phone" placeholder="+91 98765 43210" required>
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Email Address *</label>
                  <input type="email" class="input" name="email" placeholder="rahul@example.com" required>
                </div>
                <div class="form-group">
                  <label>Location</label>
                  <input type="text" class="input" name="location" placeholder="Mumbai">
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label>Current Workplace</label>
                  <input type="text" class="input" name="currentCompany" placeholder="Figma">
                </div>
                <div class="form-group">
                  <label>Current Role Designations</label>
                  <input type="text" class="input" name="currentDesignation" placeholder="UI Developer">
                </div>
              </div>
              <div class="form-row-3">
                <div class="form-group">
                  <label>Experience Years</label>
                  <select class="input" name="experienceYears">
                    <option value="0">Fresher (0-1)</option>
                    <option value="1">1-2 yrs</option>
                    <option value="2">2-3 yrs</option>
                    <option value="4">4-6 yrs</option>
                    <option value="7">7-10 yrs</option>
                    <option value="11">10+ yrs</option>
                  </select>
                </div>
                <div class="form-group">
                  <label>Salary (₹/yr)</label>
                  <input type="number" class="input" name="currentSalary" placeholder="e.g. 700000">
                </div>
                <div class="form-group">
                  <label>Expected (₹/yr)</label>
                  <input type="number" class="input" name="expectedSalary" placeholder="e.g. 1000000">
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Notice Period</label>
                  <select class="input" name="noticePeriod">
                    <option>Immediately Available</option>
                    <option>15 days</option>
                    <option>30 days</option>
                    <option>45 days</option>
                    <option>60 days</option>
                    <option>90 days</option>
                  </select>
                </div>
                <div class="form-group">
                  <label>LinkedIn URL</label>
                  <input type="url" class="input" name="linkedinUrl" placeholder="https://linkedin.com/in/yourname">
                </div>
              </div>

              <!-- Skills & Keywords Input Form Field (as requested) -->
              <div class="form-group">
                <label>Skills & Keywords <span class="label-optional">(comma-separated)</span></label>
                <input type="text" class="input" name="skills" placeholder="e.g. React.js, TypeScript, Node.js">
                <div class="input-hint">List your core technical and professional skills to optimize AI keyword indexing.</div>
              </div>

              <div style="font-size:0.8rem; font-weight:700; color:var(--text-muted); text-transform:uppercase; border-bottom:1px solid var(--border-subtle); padding-bottom:4px; margin:16px 0 12px;">Resume File</div>

              <div class="form-group">
                <label>Drag & drop resume PDF (Max 5MB)</label>
                <div class="file-upload-zone" id="file-zone">
                  <input type="file" name="resume" id="resume-file" accept=".pdf,.doc,.docx" onchange="handleFileSelect(this)">
                  <div class="file-upload-icon">📄</div>
                  <div class="file-upload-title">Drop resume file here or click browser</div>
                  <div class="file-upload-sub">Only PDF format compiled correctly by AI</div>
                </div>
                <div id="file-selected-info" style="display:none;" class="file-selected">
                  <span>📄</span>
                  <span class="file-selected-name" id="file-selected-name"></span>
                  <span style="margin-left:auto; font-size:0.75rem; color:var(--success-text);">✓ File attached</span>
                </div>
              </div>

              <div class="form-group" style="margin-bottom:0;">
                <label>Or paste raw resume text</label>
                <textarea class="input" name="resumeText" rows="4" placeholder="Paste details here..."></textarea>
              </div>

              <button type="submit" class="btn btn-primary btn-full btn-xl" style="margin-top:20px;" id="apply-btn">Submit Candidate Outpost Profile</button>
            </form>
          </div>
        </div>
      </div>
    `;
  } catch (err) {
    return `<div class="apply-page"><div class="apply-container"><div class="card"><div class="empty-state"><div class="empty-state-title">Role URL outdated</div></div></div></div></div>`;
  }
}

// ─── Actions & Event dispatch handlers ───────────────────────────────────────

window.handleLogin = async function(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  const btn = document.getElementById('login-btn');
  const err = document.getElementById('auth-error');
  btn.disabled = true; btn.textContent = 'Authenticating...';
  err.style.display = 'none';
  try {
    const data = await api('POST', '/api/auth/login', { email, password });
    setToken(data.token);
    navigate('#dashboard');
  } catch (error) {
    err.textContent = error.message;
    err.style.display = 'flex';
    btn.disabled = false; btn.textContent = 'Sign In';
  }
};

window.handleRegister = async function(e) {
  e.preventDefault();
  const name = document.getElementById('reg-name').value;
  const email = document.getElementById('reg-email').value;
  const password = document.getElementById('reg-password').value;
  const company = document.getElementById('reg-company').value;
  const btn = document.getElementById('reg-btn');
  const err = document.getElementById('auth-error');
  btn.disabled = true; btn.textContent = 'Bootstrapping...';
  err.style.display = 'none';
  try {
    const data = await api('POST', '/api/auth/signup', { name, email, password, company });
    setToken(data.token);
    navigate('#dashboard');
  } catch (error) {
    err.textContent = error.message;
    err.style.display = 'flex';
    btn.disabled = false; btn.textContent = 'Create Account';
  }
};

window.handleForgotPassword = async function(e) {
  e.preventDefault();
  const email = document.getElementById('fp-email').value;
  const btn = document.getElementById('fp-btn');
  const msg = document.getElementById('fp-message');
  btn.disabled = true; btn.textContent = 'Processing...';
  try {
    const data = await api('POST', '/api/auth/forgot-password', { email });
    document.getElementById('fp-form').style.display = 'none';
    document.getElementById('fp-temp-pass').textContent = data.tempPassword;
    document.getElementById('fp-result').style.display = 'block';
  } catch (error) {
    msg.textContent = error.message;
    msg.className = 'alert alert-error';
    msg.style.display = 'flex';
    btn.disabled = false; btn.textContent = 'Retrieve Credentials';
  }
};

window.handleLogout = async function() {
  try { await api('POST', '/api/auth/logout'); } catch (_) {}
  clearToken();
  state.currentUser = null;
  navigate('#landing');
};

window.handleJobSubmit = async function(e, editId) {
  e.preventDefault();
  const btn = document.getElementById('job-submit-btn');
  btn.disabled = true; btn.textContent = 'Syncing...';

  const getTagsFromContainer = (containerId) => {
    return Array.from(document.querySelectorAll(`#${containerId} .tag`)).map(el => el.textContent.replace('×','').trim());
  };

  const payload = {
    title: document.getElementById('job-title').value,
    department: document.getElementById('job-dept').value,
    location: document.getElementById('job-location').value,
    type: document.getElementById('job-type').value,
    mode: document.getElementById('job-mode').value,
    minExperience: document.getElementById('job-exp').value,
    salaryMin: document.getElementById('job-sal-min').value,
    salaryMax: document.getElementById('job-sal-max').value,
    hideSalary: document.getElementById('job-hide-salary').checked,
    requiredSkills: getTagsFromContainer('req-skills-container'),
    preferredSkills: getTagsFromContainer('pref-skills-container'),
    description: document.getElementById('job-desc').value,
    responsibilities: document.getElementById('job-resp').value.split('\n').filter(Boolean),
    qualifications: document.getElementById('job-quals').value,
    deadline: document.getElementById('job-deadline').value
  };

  try {
    if (editId) {
      await api('PUT', `/api/jobs/${editId}`, payload);
      showToast('Role settings updated successfully!', 'success');
    } else {
      const newJob = await api('POST', '/api/jobs', payload);
      showToast('Role went live. Distribute Apply link URL!', 'success');
      navigate(`#job-detail?jobId=${newJob.id}`);
      return;
    }
    navigate('#my-jobs');
  } catch (err) {
    showToast(err.message, 'error');
    btn.disabled = false; btn.textContent = editId ? '💾 Update Role' : '🚀 Publish & Go Live';
  }
};

window.handleDeleteJob = async function(jobId) {
  if (!confirm('Permanently delete this role? All applicants will be lost.')) return;
  try {
    await api('DELETE', `/api/jobs/${jobId}`);
    showToast('Role delete complete', 'default');
    navigate('#my-jobs');
  } catch (err) {
    showToast(err.message, 'error');
  }
};

window.handleStatusChange = async function(candidateId, status) {
  try {
    await api('PUT', `/api/candidates/${candidateId}/status`, { status });
    const cand = state.candidates.find(c => c.id === candidateId);
    if (cand) cand.status = status;
    showToast(`Status updated: ${status}`, 'success');
    renderApp(false);
  } catch (err) {
    showToast(err.message, 'error');
  }
};

window.quickStatusChange = async function(candidateId, status) {
  try {
    await api('PUT', `/api/candidates/${candidateId}/status`, { status });
    const cand = state.candidates.find(c => c.id === candidateId);
    if (cand) cand.status = status;
    showToast(`Quick marked: ${status}`, 'success');
    renderApp(false);
  } catch (err) {
    showToast(err.message, 'error');
  }
};

window.saveNotes = async function(candidateId) {
  const notes = document.getElementById('candidate-notes')?.value || '';
  try {
    await api('PUT', `/api/candidates/${candidateId}/notes`, { notes });
    const cand = state.candidates.find(c => c.id === candidateId);
    if (cand) cand.notes = notes;
    showToast('Recruiter log notes saved', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
};

window.handleSettingsSave = async function(e) {
  e.preventDefault();
  const payload = {
    name: document.getElementById('set-company-name').value,
    industry: document.getElementById('set-industry').value,
    size: document.getElementById('set-size').value,
    city: document.getElementById('set-city').value,
    brandColor: document.getElementById('set-color').value,
    website: document.getElementById('set-website').value,
    tagline: document.getElementById('set-tagline').value,
    description: document.getElementById('set-desc').value
  };
  try {
    const updated = await api('PUT', '/api/settings', payload);
    state.companySettings = updated;
    showToast('Workspace settings saved!', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
};

window.handleApplicationSubmit = async function(e, jobId) {
  e.preventDefault();
  const form = document.getElementById('apply-form');
  const btn = document.getElementById('apply-btn');
  const errEl = document.getElementById('apply-error');
  btn.disabled = true; btn.textContent = 'Submitting Spec...';
  errEl.style.display = 'none';

  try {
    const formData = new FormData(form);
    formData.set('jobId', jobId);

    const res = await fetch('/api/candidates', { method: 'POST', body: formData });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Submission failed');

    document.getElementById('apply-form').style.display = 'none';
    document.getElementById('apply-success').style.display = 'block';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) {
    errEl.textContent = err.message;
    errEl.style.display = 'flex';
    btn.disabled = false; btn.textContent = 'Submit Candidate Outpost Profile';
  }
};

// Tag Input Handles
window.handleTagInput = function(e, containerId, inputId) {
  if (e.key === 'Enter' || e.key === ',') {
    e.preventDefault();
    const input = document.getElementById(inputId);
    const val = input.value.trim().replace(/,$/, '');
    if (!val) return;
    addTag(containerId, val);
    input.value = '';
    updateLivePreview();
  }
};

window.addTag = function(containerId, value) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const existing = Array.from(container.querySelectorAll('.tag')).map(t => t.textContent.replace('×','').trim());
  if (existing.includes(value)) return;
  const inputEl = container.querySelector('.tag-input');
  const tag = document.createElement('span');
  tag.className = 'tag';
  tag.innerHTML = `${value}<span class="tag-remove" onclick="removeTagEl(this); updateLivePreview();">×</span>`;
  container.insertBefore(tag, inputEl);
};

window.removeTag = function(containerId, value) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const tags = container.querySelectorAll('.tag');
  tags.forEach(t => { if (t.textContent.replace('×','').trim() === value) t.remove(); });
};

window.removeTagEl = function(el) { 
  el.parentElement.remove(); 
};

// Copy apply link
window.copyJobLink = function(jobId) {
  copyToClipboard(getJobApplyLink(jobId), 'Apply link copied!');
};

// File Selection zones
window.handleFileSelect = function(input) {
  const file = input.files[0];
  if (!file) return;
  document.getElementById('file-selected-name').textContent = file.name;
  document.getElementById('file-selected-info').style.display = 'flex';
  document.getElementById('file-zone').style.borderColor = 'var(--success)';
};

// Filters update
window.updateCandidateFilter = function(key, value) {
  const { path, query } = getRoute();
  query[key] = value;
  const qs = Object.entries(query).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  window.location.hash = `${path}${qs ? '?' + qs : ''}`;
};

// Search handling
window.handleGlobalSearch = function(val) {
  const { path } = getRoute();
  if (path === '#candidates') {
    updateCandidateFilter('search', val);
  } else {
    navigate(`#candidates?search=${encodeURIComponent(val)}`);
  }
};

// Candidate Schedule Modal
window.openScheduleModal = function(candidateId) {
  const candidate = state.candidates.find(c => c.id === candidateId);
  if (!candidate) return;
  const availableSlots = state.interviewSlots.filter(s => s.status === 'Available');
  const job = state.jobs.find(j => j.id === candidate.jobId);

  // Set default body content inside modal dynamically
  let backdrop = document.getElementById('schedule-modal');
  if (!backdrop) {
    const markup = `
      <div class="modal-backdrop" id="schedule-modal">
        <div class="modal">
          <div class="modal-header">
            <div class="modal-title">Schedule Interview Session</div>
            <button class="modal-close" onclick="closeModal('schedule-modal')">×</button>
          </div>
          <div class="modal-body" id="schedule-modal-body"></div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', markup);
    backdrop = document.getElementById('schedule-modal');
  }

  document.getElementById('schedule-modal-body').innerHTML = `
    <div style="margin-bottom:12px; padding:10px; background:var(--bg-main); border-radius:6px; border:1px solid var(--border-subtle);">
      <div style="font-weight:700; font-size:0.85rem;">Booking for: ${candidate.name}</div>
      <div style="font-size:0.75rem; color:var(--text-secondary);">${job?.title || 'Unknown Opening'}</div>
    </div>
    ${availableSlots.length === 0 ? `
      <div class="alert alert-warning">No Available interview slots. Please <a href="#interviews">Create Time Slots</a> first.</div>
    ` : `
      <div class="form-group">
        <label>Select Session Time Slot</label>
        <select class="input" id="modal-slot-select">
          <option value="">— Choose slot —</option>
          ${availableSlots.map(s => `<option value="${s.id}">${formatDate(s.date)} at ${s.time} (${s.duration})</option>`).join('')}
        </select>
      </div>
      <button class="btn btn-primary btn-full" onclick="scheduleFromModal('${candidateId}', '${candidate.jobId}', '${candidate.name}')">Book Appointment</button>
    `}
  `;
  openModal('schedule-modal');
};

window.scheduleFromModal = async function(candidateId, jobId, candidateName) {
  const slotId = document.getElementById('modal-slot-select')?.value;
  if (!slotId) { showToast('Select session slot', 'warning'); return; }
  try {
    await api('PUT', `/api/slots/${slotId}`, { candidateId, candidateName, jobId });
    showToast(`Interview session booked for ${candidateName}!`, 'success');
    closeAllModals();
    
    // update memory
    const cand = state.candidates.find(c => c.id === candidateId);
    if (cand) cand.status = 'Interview Scheduled';
    const slot = state.interviewSlots.find(s => s.id === slotId);
    if (slot) {
      slot.status = 'Booked';
      slot.candidateId = candidateId;
      slot.candidateName = candidateName;
      slot.jobId = jobId;
    }
    
    // Redraw table
    renderApp(false);
  } catch (err) {
    showToast(err.message, 'error');
  }
};

// Scheduler slot allocations
window.openAddSlotModal = function() { openModal('add-slot-modal'); };

window.openAssignModal = function(slotId) {
  document.getElementById('assign-slot-id').value = slotId;
  openModal('assign-slot-modal');
};

window.handleAddSlot = async function() {
  const date = document.getElementById('slot-date').value;
  const timeRaw = document.getElementById('slot-time').value;
  const duration = document.getElementById('slot-duration').value;
  if (!date || !timeRaw) { showToast('Fill slots inputs', 'warning'); return; }

  // Parse standard time
  const [h, m] = timeRaw.split(':');
  const hour = parseInt(h);
  const time = `${hour > 12 ? hour - 12 : hour || 12}:${m} ${hour >= 12 ? 'PM' : 'AM'}`;

  try {
    const slot = await api('POST', '/api/slots', { date, time, duration });
    state.interviewSlots.push(slot);
    showToast('Session slot registered!', 'success');
    closeAllModals();
    renderApp(false);
  } catch (err) {
    showToast(err.message, 'error');
  }
};

window.handleAssignSlot = async function() {
  const select = document.getElementById('assign-candidate-select');
  const slotId = document.getElementById('assign-slot-id').value;
  const candidateId = select.value;
  const candidateName = select.options[select.selectedIndex]?.dataset.name || '';
  const jobId = select.options[select.selectedIndex]?.dataset.job || '';
  if (!candidateId) { showToast('Select a candidate', 'warning'); return; }
  try {
    await api('PUT', `/api/slots/${slotId}`, { candidateId, candidateName, jobId });
    const slot = state.interviewSlots.find(s => s.id === slotId);
    if (slot) { slot.status = 'Booked'; slot.candidateId = candidateId; slot.candidateName = candidateName; }
    const cand = state.candidates.find(c => c.id === candidateId);
    if (cand) cand.status = 'Interview Scheduled';
    showToast(`${candidateName} scheduled!`, 'success');
    closeAllModals();
    renderApp(false);
  } catch (err) {
    showToast(err.message, 'error');
  }
};

window.unassignSlot = async function(slotId) {
  try {
    await api('PUT', `/api/slots/${slotId}`, { candidateId: '', candidateName: '', jobId: '' });
    const slot = state.interviewSlots.find(s => s.id === slotId);
    if (slot) { slot.status = 'Available'; slot.candidateId = ''; slot.candidateName = ''; slot.jobId = ''; }
    showToast('Unassignment complete', 'default');
    renderApp(false);
  } catch (err) {
    showToast(err.message, 'error');
  }
};

window.deleteSlot = async function(slotId) {
  if (!confirm('Remove interview slot?')) return;
  try {
    await api('DELETE', `/api/slots/${slotId}`);
    state.interviewSlots = state.interviewSlots.filter(s => s.id !== slotId);
    showToast('Session slot removed', 'default');
    renderApp(false);
  } catch (err) {
    showToast(err.message, 'error');
  }
};

// Modals backdrop clicks closing
document.addEventListener('click', function(e) {
  if (e.target.classList.contains('modal-backdrop')) {
    e.target.classList.remove('open');
  }
});

// ─── Main Router and lifecycle hooks ──────────────────────────────────────────
window.renderApp = async function(isReload = true) {
  const { path, query } = getRoute();
  const container = document.getElementById('app');
  if (!container) return;

  const publicRoutes = ['#landing', '#login', '#register', '#forgot-password', '#apply', '#thank-you'];
  const isPublic = publicRoutes.includes(path);

  // Auth checks
  const token = getToken();
  if (!isPublic && !token) {
    navigate('#login');
    return;
  }

  // Already authenticated, forward away from landing page or signup
  if (token && ['#login', '#register', '#landing'].includes(path)) {
    navigate('#dashboard');
    return;
  }

  // Handle default theme mode option setup (Default is light mode, option inside app)
  if (path === '#landing') {
    document.body.classList.remove('dark');
  } else {
    const prefTheme = localStorage.getItem('hiring_theme') || 'light';
    if (prefTheme === 'dark') {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
  }

  // If loading a new state, show Skeletons instantly
  if (isReload && !isPublic && token) {
    container.innerHTML = renderShell(renderSkeletons(path), path, getPageTitle(path));
    try {
      await loadState();
    } catch(e) {
      clearToken();
      navigate('#login');
      return;
    }
  }

  let html = '';
  switch (path) {
    case '#landing':
      html = renderLanding();
      break;
    case '#login':
      html = renderLogin();
      break;
    case '#register':
    case '#signup':
      html = renderRegister();
      break;
    case '#forgot-password':
      html = renderForgotPassword();
      break;
    case '#dashboard':
      html = renderShell(renderDashboard(), path, getPageTitle(path));
      break;
    case '#create-job':
      html = renderShell(renderCreateJob(query), path, query.edit ? 'Edit Role Specs' : 'Post New Role');
      break;
    case '#my-jobs':
      html = renderShell(renderMyJobs(), path, getPageTitle(path));
      break;
    case '#job-detail':
      html = renderShell(renderJobDetail(query), path, getPageTitle(path));
      break;
    case '#candidates':
      html = renderShell(renderCandidates(query), path, getPageTitle(path));
      break;
    case '#interviews':
      html = renderShell(renderInterviews(), path, getPageTitle(path));
      break;
    case '#settings':
      html = renderShell(renderSettings(), path, getPageTitle(path));
      break;
    case '#apply':
      html = await renderApplyPage(query);
      break;
    default:
      html = renderLanding();
  }

  container.innerHTML = html;
  
  // Post-render lifecycle setups
  afterRender(path, query);
};

// Post-Render lifecycle actions (live update triggers, layout checks, etc.)
function afterRender(path, query) {
  // If rendering job creation, initialize previews instantly
  if (path === '#create-job') {
    updateLivePreview();
  }
  
  // If drawer query param ?id= exists on candidates page, open drawer
  if (path === '#candidates' && query.id) {
    openDrawer();
  }

  // Update active status search chips in bulk actions
  if (path === '#candidates') {
    updateBulkActionBar();
  }

  // Set default showcase display contents if on landing page
  if (path === '#landing') {
    selectShowcaseTab(state.activeShowcaseTab);
  }
}

// Window Event Listeners
window.addEventListener('hashchange', () => renderApp(true));
window.addEventListener('load', () => renderApp(true));
