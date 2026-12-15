/* =========================================================================
   WEATHER PREDICTION SYSTEM - VANILLA JAVASCRIPT
   Handles:
   1. Dedicated Partner Page Routing (Partner 1, 2, 3) & Smooth Navigation
   2. Editable Model Metrics (Table, Cards, Modal, and HTML5 Canvas Chart)
   3. Interactive UI Controls (Modal, Mobile Menu, Copy Email, Form, Toast)
   ========================================================================= */

/**
 * MODEL_METRICS CONFIGURATION
 * -------------------------------------------------------------------------
 * Replace `null` with your actual experimental results once ready.
 * Example:
 *   mae: 1.45, mse: 3.12, rmse: 1.77, r2: 0.91
 * Leaving values as `null` keeps all placeholders active without inventing data.
 */
const MODEL_METRICS = {
  linear: {
    name: 'Linear Regression',
    shortName: 'Linear Reg.',
    description:
      'Models a linear relationship between input weather features (humidity, wind speed, precipitation, cloud cover, pressure) and target temperature.',
    hyperparameters: 'fit_intercept=True, positive=False (Best 5-Fold CV RMSE: 0.8111 °C)',
    mae: 1.9532,
    mse: 27.4502,
    rmse: 5.2393,
    r2: 0.4937,
    reportUrl:
      'https://docs.google.com/document/d/1GQZ09SPJvc487nSh-A0_GLTup9O1ikX9/edit?usp=sharing&ouid=105901043169027661975&rtpof=true&sd=true'
  },
  knn: {
    name: 'KNN Regression',
    shortName: 'KNN Reg.',
    description:
      'Non-parametric instance-based learning algorithm that predicts temperature from the average of the K nearest weather observations.',
    hyperparameters:
      'K values: [3, 5, 7, 9, 11, 15, 20] • 84 candidates × 5 TimeSeriesSplit folds (420 fits)',
    mae: 1.526,
    mse: 3.9419,
    rmse: 1.9854,
    r2: 0.929,
    reportUrl: 'results/knn-results.html'
  },
  decision_tree: {
    name: 'Decision Tree Regression',
    shortName: 'Decision Tree',
    description:
      'Splits meteorological features into hierarchical decision rules to capture non-linear temperature patterns.',
    hyperparameters:
      'max_depth=15, min_samples_leaf=5, min_samples_split=5 (Best CV RMSE: 0.3974)',
    mae: 1.3831,
    mse: 10.1834,
    rmse: 3.1911,
    r2: 0.8122,
    reportUrl: 'results/decision-tree-results.html'
  },
  random_forest: {
    name: 'Random Forest Regression',
    shortName: 'Random Forest',
    description:
      'Ensemble of multiple decision trees trained on bootstrapped samples to reduce variance and improve temperature prediction accuracy.',
    hyperparameters:
      'n_estimators=300, max_depth=15, min_samples_split=2, min_samples_leaf=2 (Best CV RMSE: 0.2437808)',
    mae: 1.306366,
    mse: 10.09997,
    rmse: 3.178045,
    r2: 0.813707,
    reportUrl: 'results/random-forest-results.html'
  }
};

const METRIC_LABELS = {
  mae: 'Mean Absolute Error (MAE)',
  mse: 'Mean Squared Error (MSE)',
  rmse: 'Root Mean Squared Error (RMSE)',
  r2: 'R² Score'
};

document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const mainView = document.getElementById('main-view');
  const partnerViews = {
    'partner-1': document.getElementById('partner-1-view'),
    'partner-2': document.getElementById('partner-2-view'),
    'partner-3': document.getElementById('partner-3-view'),
    'partner-4': document.getElementById('partner-4-view')
  };
  const navPartnerButtons = document.querySelectorAll('.nav-partner-btn');
  const navToggle = document.getElementById('nav-toggle');
  const navLinks = document.getElementById('nav-links');
  const toastEl = document.getElementById('toast');

  // Modal Elements
  const modelModal = document.getElementById('model-modal');
  const modalTitle = document.getElementById('modal-model-title');
  const modalBody = document.getElementById('modal-model-body');
  const modalCloseBtn = document.getElementById('modal-close-btn');

  // Chart Elements
  const chartCanvas = document.getElementById('model-comparison-chart');
  const chartTabs = document.querySelectorAll('.chart-tab');
  const chartStatusText = document.getElementById('chart-status-text');
  let activeChartMetric = 'mae';
  let toastTimer = null;

  /* -----------------------------------------------------------------------
     1. TOAST NOTIFICATION HELPER
     ----------------------------------------------------------------------- */
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 3200);
  }

  /* -----------------------------------------------------------------------
     2. PAGE ROUTING (Main Project Page <-> Dedicated Partner 1, 2, 3 Pages)
     ----------------------------------------------------------------------- */
  function showPage(pageKey, updateHash = true) {
    const isPartnerPage = Object.prototype.hasOwnProperty.call(partnerViews, pageKey);

    // Toggle main view
    if (isPartnerPage) {
      mainView.classList.remove('active');
      mainView.setAttribute('aria-hidden', 'true');
    } else {
      mainView.classList.add('active');
      mainView.setAttribute('aria-hidden', 'false');
    }

    // Toggle partner views
    Object.entries(partnerViews).forEach(([key, section]) => {
      const active = key === pageKey;
      section.classList.toggle('active', active);
      section.setAttribute('aria-hidden', String(!active));
    });

    // Update top navbar Partner button highlights
    navPartnerButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.target === pageKey);
    });

    // Update URL hash for browser Back/Forward support
    if (updateHash) {
      const targetHash = isPartnerPage ? `#${pageKey}` : '#home';
      if (window.location.hash !== targetHash) {
        history.pushState(null, '', targetHash);
      }
    }

    // Close mobile menu & scroll smoothly to top
    navLinks.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function navigateToMainSection(sectionId) {
    if (!mainView.classList.contains('active')) {
      showPage('home', false);
    }
    const target = document.getElementById(sectionId);
    if (target) {
      setTimeout(() => {
        target.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    }
    navLinks.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
  }

  // Partner button click listeners (Navbar, Partners section, & Partner switcher)
  document.querySelectorAll('.nav-partner-btn, .open-partner-btn, .switch-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.target;
      if (target) showPage(target);
    });
  });

  // Back to Home buttons & Brand Logo
  document.querySelectorAll('.back-home-btn, #nav-home-link, .footer-home-link').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      showPage('home');
    });
  });

  // Contact & Footer section links
  document.getElementById('nav-contact-link')?.addEventListener('click', (e) => {
    e.preventDefault();
    navigateToMainSection('contact');
  });

  document.querySelectorAll('.footer-section-link').forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        navigateToMainSection(href.slice(1));
      }
    });
  });

  // Handle browser Back/Forward buttons or direct hash links
  function handleHashRoute() {
    const hash = window.location.hash.replace('#', '');
    if (Object.prototype.hasOwnProperty.call(partnerViews, hash)) {
      showPage(hash, false);
    } else if (hash && hash !== 'home') {
      showPage('home', false);
      const section = document.getElementById(hash);
      if (section) section.scrollIntoView({ behavior: 'smooth' });
    } else {
      showPage('home', false);
    }
  }

  window.addEventListener('hashchange', handleHashRoute);
  if (window.location.hash) {
    handleHashRoute();
  }

  // Mobile Menu Toggle
  navToggle?.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });

  /* -----------------------------------------------------------------------
     3. SYNC MODEL METRICS (Cards & Comparison Table)
     ----------------------------------------------------------------------- */
  function formatMetric(val, fallback = 'Placeholder') {
    return typeof val === 'number' && !Number.isNaN(val) ? val.toFixed(4).replace(/\.?0+$/, '') : fallback;
  }

  function syncMetricsUI() {
    Object.entries(MODEL_METRICS).forEach(([key, model]) => {
      // Update Model Card mini metrics
      const cardMetrics = document.querySelector(`[data-model-card="${key}"]`);
      if (cardMetrics) {
        cardMetrics.innerHTML = `
          <span>MAE: <strong>${formatMetric(model.mae, 'Pending')}</strong></span>
          <span>RMSE: <strong>${formatMetric(model.rmse, 'Pending')}</strong></span>
          <span>R²: <strong>${formatMetric(model.r2, 'Pending')}</strong></span>
        `;
      }

      // Update Comparison Table row
      const row = document.querySelector(`[data-model-row="${key}"]`);
      if (row) {
        ['mae', 'mse', 'rmse', 'r2'].forEach((metric) => {
          const cell = row.querySelector(`[data-metric="${metric}"]`);
          if (cell) {
            cell.textContent = formatMetric(model[metric], 'Placeholder');
          }
        });
      }
    });
  }

  /* -----------------------------------------------------------------------
     4. MODEL RESULTS MODAL
     ----------------------------------------------------------------------- */
  function openModelModal(modelKey) {
    const model = MODEL_METRICS[modelKey];
    if (!model || !modelModal) return;

    modalTitle.textContent = `${model.name} — Results`;
    modalBody.innerHTML = `
      <p style="color: var(--text-muted); margin-bottom: 12px;">${model.description}</p>
      <p style="font-size: 0.9rem; margin-bottom: 14px;">
        <strong>Hyperparameters:</strong> ${model.hyperparameters}
      </p>
      <div class="modal-metrics-grid">
        <div class="stat-box">
          <span class="stat-label">MAE</span>
          <span class="stat-value">${formatMetric(model.mae, 'Pending')}</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">MSE</span>
          <span class="stat-value">${formatMetric(model.mse, 'Pending')}</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">RMSE</span>
          <span class="stat-value">${formatMetric(model.rmse, 'Pending')}</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">R² Score</span>
          <span class="stat-value">${formatMetric(model.r2, 'Pending')}</span>
        </div>
      </div>
      ${
        model.reportUrl
          ? `<div style="margin-top: 14px;">
               <a href="${model.reportUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
                 Open Full Detailed Report →
               </a>
             </div>`
          : `<p style="font-size: 0.84rem; color: var(--text-light);">
               Tip: Update <code>MODEL_METRICS.${modelKey}</code> in <code>script.js</code> to display your actual experimental results here.
             </p>`
      }
    `;

    modelModal.hidden = false;
  }

  function closeModelModal() {
    if (modelModal) modelModal.hidden = true;
  }

  document.querySelectorAll('.view-results-btn').forEach((btn) => {
    btn.addEventListener('click', () => openModelModal(btn.dataset.model));
  });

  modalCloseBtn?.addEventListener('click', closeModelModal);
  modelModal?.addEventListener('click', (e) => {
    if (e.target === modelModal) closeModelModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modelModal && !modelModal.hidden) {
      closeModelModal();
    }
  });

  /* -----------------------------------------------------------------------
     5. VANILLA JS HTML5 CANVAS COMPARISON CHART
     ----------------------------------------------------------------------- */
  function drawComparisonChart(metricKey) {
    if (!chartCanvas) return;
    const ctx = chartCanvas.getContext('2d');
    const width = chartCanvas.width;
    const height = chartCanvas.height;

    ctx.clearRect(0, 0, width, height);

    const models = Object.values(MODEL_METRICS);
    const values = models.map((m) => m[metricKey]);
    const hasNumericData = values.some((v) => typeof v === 'number' && !Number.isNaN(v));

    const pad = { top: 44, right: 28, bottom: 52, left: 60 };
    const chartW = width - pad.left - pad.right;
    const chartH = height - pad.top - pad.bottom;

    // Chart Title
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 14px Segoe UI, Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Model Comparison: ${METRIC_LABELS[metricKey]}`, pad.left, 24);

    // Grid lines
    const maxVal = hasNumericData
      ? Math.max(...values.filter((v) => typeof v === 'number'), metricKey === 'r2' ? 1 : 0.1) * 1.15
      : 1;

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#64748b';
    ctx.font = '11px Segoe UI, Arial, sans-serif';
    ctx.textAlign = 'right';

    for (let i = 0; i <= 4; i++) {
      const y = pad.top + chartH - (chartH * i) / 4;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(width - pad.right, y);
      ctx.stroke();

      const labelText = hasNumericData ? ((maxVal * i) / 4).toFixed(2) : '--';
      ctx.fillText(labelText, pad.left - 10, y + 4);
    }

    // Axes
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + chartH);
    ctx.lineTo(width - pad.right, pad.top + chartH);
    ctx.stroke();

    // Bars
    const slotW = chartW / models.length;
    const barW = Math.min(72, slotW * 0.52);
    const barColors = ['#0b74b8', '#0284c7', '#2563eb', '#0f766e'];

    models.forEach((model, idx) => {
      const x = pad.left + slotW * idx + (slotW - barW) / 2;
      const val = model[metricKey];

      if (typeof val === 'number' && !Number.isNaN(val)) {
        const barH = Math.max(4, (val / maxVal) * chartH);
        const y = pad.top + chartH - barH;

        ctx.fillStyle = barColors[idx % barColors.length];
        ctx.fillRect(x, y, barW, barH);

        // Value label above bar
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 12px Segoe UI, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(formatMetric(val), x + barW / 2, y - 8);
      } else {
        // Dashed Placeholder Bar (No invented data)
        const placeholderH = chartH * 0.55;
        const y = pad.top + chartH - placeholderH;

        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = '#94a3b8';
        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(x, y, barW, placeholderH);
        ctx.strokeRect(x, y, barW, placeholderH);
        ctx.restore();

        ctx.fillStyle = '#64748b';
        ctx.font = '600 11px Segoe UI, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Pending', x + barW / 2, y + placeholderH / 2 + 4);
      }

      // X-axis Model Label
      ctx.fillStyle = '#334155';
      ctx.font = '600 12px Segoe UI, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(model.shortName, x + barW / 2, pad.top + chartH + 22);
    });

    if (chartStatusText) {
      chartStatusText.innerHTML = hasNumericData
        ? `Showing actual <strong>${METRIC_LABELS[metricKey]}</strong> values from <code>script.js</code>.`
        : 'Status: Awaiting actual model results in <code>script.js</code> (no synthetic values shown).';
    }
  }

  chartTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      chartTabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      activeChartMetric = tab.dataset.chartMetric;
      drawComparisonChart(activeChartMetric);
    });
  });

  /* -----------------------------------------------------------------------
     6. PLACEHOLDER LINKS, COPY EMAIL & CONTACT FORM
     ----------------------------------------------------------------------- */
  document.querySelectorAll('[data-placeholder="true"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href') || '';
      if (href.startsWith('#')) {
        e.preventDefault();
        showToast('Placeholder link: replace this href in index.html with your actual URL.');
      }
    });
  });

  document.getElementById('copy-email-btn')?.addEventListener('click', () => {
    const email = document.getElementById('project-email')?.textContent?.trim();
    if (!email) return;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(email).then(() => {
        showToast(`Copied email: ${email}`);
      });
    } else {
      showToast(`Email: ${email}`);
    }
  });

  document.getElementById('contact-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('contact-name').value.trim();
    showToast(`Thank you, ${name || 'visitor'}! Your message has been recorded locally.`);
    e.target.reset();
  });

  // Initialize UI
  syncMetricsUI();
  drawComparisonChart(activeChartMetric);
});
