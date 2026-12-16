(function () {
  'use strict';

  const Store = window.TreguaStore;
  const Stats = window.TreguaStats;
  const Ideas = window.TreguaIdeas;

  if (!Store || !Stats) return;

  let appState = Store.loadState();
  let lastRenderedTotal = appState.fights.length;
  let activeTab = 'bitacora';
  let filters = {
    query: '',
    category: 'all',
    status: 'all'
  };
  let ideaFilters = {
    mode: 'all',
    place: 'all',
    query: ''
  };
  let currentSpotlight = null;
  let currentQuickPair = null;
  let calmTimer = {
    minutes: 10,
    remainingSeconds: 600,
    intervalId: null
  };
  let toastTimer = null;

  // DOM References
  const el = {
    btnEditCouple: document.getElementById('btn-edit-couple'),
    tabBitacora: document.getElementById('tab-bitacora'),
    tabPatrones: document.getElementById('tab-patrones'),
    tabIdeas: document.getElementById('tab-ideas'),
    panelBitacora: document.getElementById('panel-bitacora'),
    panelPatrones: document.getElementById('panel-patrones'),
    panelIdeas: document.getElementById('panel-ideas'),
    btnOpenSettings: document.getElementById('btn-open-settings'),

    quickIdeasBanner: document.getElementById('quick-ideas-banner'),
    quickIdeasKicker: document.getElementById('quick-ideas-kicker'),
    quickIdeasReason: document.getElementById('quick-ideas-reason'),
    quickCalmTitle: document.getElementById('quick-calm-title'),
    quickCalmTip: document.getElementById('quick-calm-tip'),
    quickFunTitle: document.getElementById('quick-fun-title'),
    quickFunTip: document.getElementById('quick-fun-tip'),
    btnQuickIdeasShuffle: document.getElementById('btn-quick-ideas-shuffle'),
    btnGoIdeas: document.getElementById('btn-go-ideas'),

    coupleSubtitle: document.getElementById('couple-subtitle'),
    totalFightsCount: document.getElementById('total-fights-count'),
    totalFightsLabel: document.getElementById('total-fights-label'),
    btnLogFight: document.getElementById('btn-log-fight'),
    btnQuickAdd: document.getElementById('btn-quick-add'),

    peaceStreakValue: document.getElementById('peace-streak-value'),
    peaceRecordText: document.getElementById('peace-record-text'),
    monthFightsValue: document.getElementById('month-fights-value'),
    monthTrendText: document.getElementById('month-trend-text'),
    resolvedRatioValue: document.getElementById('resolved-ratio-value'),
    resolvedSubtext: document.getElementById('resolved-subtext'),

    filterSearch: document.getElementById('filter-search'),
    filterCategory: document.getElementById('filter-category'),
    statusPills: document.querySelectorAll('.status-pill'),
    listMeta: document.getElementById('list-meta'),
    fightsList: document.getElementById('fights-list'),
    emptyState: document.getElementById('empty-state'),
    emptyStateTitle: document.getElementById('empty-state-title'),
    emptyStateText: document.getElementById('empty-state-text'),
    btnLoadDemo: document.getElementById('btn-load-demo'),
    btnClearFilters: document.getElementById('btn-clear-filters'),

    patternsEmpty: document.getElementById('patterns-empty'),
    patternsContent: document.getElementById('patterns-content'),
    btnLoadDemoPatterns: document.getElementById('btn-load-demo-patterns'),
    monthlyChart: document.getElementById('monthly-chart'),
    categoriesChart: document.getElementById('categories-chart'),
    intensityBreakdown: document.getElementById('intensity-breakdown'),
    peacemakerBreakdown: document.getElementById('peacemaker-breakdown'),

    ideaSpotlight: document.getElementById('idea-spotlight'),
    spotlightKicker: document.getElementById('spotlight-kicker'),
    spotlightReason: document.getElementById('spotlight-reason'),
    spotlightTitle: document.getElementById('spotlight-title'),
    spotlightSummary: document.getElementById('spotlight-summary'),
    spotlightTip: document.getElementById('spotlight-tip'),
    spotlightMeta: document.getElementById('spotlight-meta'),
    btnShuffleIdea: document.getElementById('btn-shuffle-idea'),
    btnSpotlightDone: document.getElementById('btn-spotlight-done'),

    calmTimerStatus: document.getElementById('calm-timer-status'),
    calmTimerClock: document.getElementById('calm-timer-clock'),
    timerPresets: document.querySelectorAll('.timer-preset'),
    btnTimerToggle: document.getElementById('btn-timer-toggle'),
    btnTimerReset: document.getElementById('btn-timer-reset'),

    ideasMeta: document.getElementById('ideas-meta'),
    modePills: document.querySelectorAll('.mode-pill'),
    ideasSearch: document.getElementById('ideas-search'),
    ideasPlace: document.getElementById('ideas-place'),
    ideasGrid: document.getElementById('ideas-grid'),
    ideasEmpty: document.getElementById('ideas-empty'),
    btnClearIdeaFilters: document.getElementById('btn-clear-idea-filters'),

    modalFight: document.getElementById('modal-fight'),
    fightModalTitle: document.getElementById('fight-modal-title'),
    btnCloseFightModal: document.getElementById('btn-close-fight-modal'),
    fightForm: document.getElementById('fight-form'),
    fightId: document.getElementById('fight-id'),
    fightTitle: document.getElementById('fight-title'),
    fightDate: document.getElementById('fight-date'),
    fightCategoryGroup: document.getElementById('fight-category-group'),
    fightIntensityGroup: document.getElementById('fight-intensity-group'),
    fightResolved: document.getElementById('fight-resolved'),
    reconciliationFields: document.getElementById('reconciliation-fields'),
    fightPeacemaker: document.getElementById('fight-peacemaker'),
    fightResolutionNote: document.getElementById('fight-resolution-note'),
    btnCancelFight: document.getElementById('btn-cancel-fight'),

    modalSettings: document.getElementById('modal-settings'),
    btnCloseSettingsModal: document.getElementById('btn-close-settings-modal'),
    coupleForm: document.getElementById('couple-form'),
    inputPartnerA: document.getElementById('input-partner-a'),
    inputPartnerB: document.getElementById('input-partner-b'),
    inputStartDate: document.getElementById('input-start-date'),
    btnExportJson: document.getElementById('btn-export-json'),
    btnImportJson: document.getElementById('btn-import-json'),
    inputImportFile: document.getElementById('input-import-file'),
    btnDemoFromSettings: document.getElementById('btn-demo-from-settings'),
    btnResetAll: document.getElementById('btn-reset-all'),
    resetConfirmBox: document.getElementById('reset-confirm-box'),
    btnConfirmReset: document.getElementById('btn-confirm-reset'),
    btnCancelReset: document.getElementById('btn-cancel-reset'),

    toastRegion: document.getElementById('toast-region')
  };

  function createEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) {
      node.textContent = String(text);
    }
    return node;
  }

  function formatDaysEs(days) {
    if (days === null || days === undefined) return 'Sin registros';
    if (days === 0) return 'Hoy';
    if (days === 1) return '1 día';
    return `${days} días`;
  }

  function formatFightDateTime(dateStr) {
    const d = Stats.parseLocalDateTime(dateStr);
    if (!d) return dateStr || '';
    try {
      return new Intl.DateTimeFormat('es', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }).format(d);
    } catch (_err) {
      return dateStr;
    }
  }

  function getPeacemakerText(code) {
    const { partnerA, partnerB } = appState.couple;
    if (code === 'both') return 'Ambos dieron el primer paso';
    if (code === 'a') return `Primer paso: ${partnerA}`;
    if (code === 'b') return `Primer paso: ${partnerB}`;
    return 'Reconciliados';
  }

  function persistState() {
    Store.saveState(appState);
  }

  function showToast(message, actions = [], durationMs = 5500) {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    el.toastRegion.replaceChildren();

    const toast = createEl('div', 'toast');
    const msgEl = createEl('span', 'toast-message', message);
    toast.appendChild(msgEl);

    if (Array.isArray(actions) && actions.length > 0) {
      const actionsWrap = createEl('div', 'toast-actions');
      actions.forEach((act) => {
        const btn = createEl(
          'button',
          act.accent ? 'toast-btn toast-btn-accent' : 'toast-btn',
          act.label
        );
        btn.type = 'button';
        btn.addEventListener('click', () => {
          dismissToast();
          if (typeof act.onClick === 'function') act.onClick();
        });
        actionsWrap.appendChild(btn);
      });
      toast.appendChild(actionsWrap);
    }

    el.toastRegion.appendChild(toast);

    toastTimer = setTimeout(() => {
      dismissToast();
    }, durationMs);
  }

  function dismissToast() {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    el.toastRegion.replaceChildren();
  }

  function populateStaticControls() {
    // Filter category select
    Store.CATEGORIES.forEach((cat) => {
      const opt = createEl('option', '', cat);
      opt.value = cat;
      el.filterCategory.appendChild(opt);
    });

    // Modal category radio chips
    Store.CATEGORIES.forEach((cat, idx) => {
      const label = createEl('label', 'chip-radio');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'category';
      input.value = cat;
      if (idx === 0) input.checked = true;
      const span = createEl('span', '', cat);
      label.appendChild(input);
      label.appendChild(span);
      el.fightCategoryGroup.appendChild(label);
    });
  }

  function syncCoupleLabels() {
    const { partnerA, partnerB } = appState.couple;
    el.btnEditCouple.textContent = `${partnerA} & ${partnerB}`;
    el.coupleSubtitle.textContent = `${partnerA} y ${partnerB}`;

    const optA = el.fightPeacemaker.querySelector('option[value="a"]');
    const optB = el.fightPeacemaker.querySelector('option[value="b"]');
    if (optA) optA.textContent = partnerA;
    if (optB) optB.textContent = partnerB;
  }

  function bumpTotalCounter() {
    el.totalFightsCount.classList.remove('is-bumping');
    void el.totalFightsCount.offsetWidth;
    el.totalFightsCount.classList.add('is-bumping');
  }

  function renderHero() {
    const metrics = Stats.computeMetrics(appState, new Date());

    el.totalFightsCount.textContent = String(metrics.totalFights);
    el.totalFightsLabel.textContent =
      metrics.totalFights === 1 ? 'pelea registrada' : 'peleas registradas';

    if (metrics.totalFights !== lastRenderedTotal) {
      bumpTotalCounter();
      lastRenderedTotal = metrics.totalFights;
    }

    // Peace streak
    if (metrics.currentPeaceDays === null) {
      el.peaceStreakValue.textContent = 'Sin registros';
      el.peaceRecordText.textContent = 'Agrega una fecha de inicio o registra la primera pelea';
    } else {
      el.peaceStreakValue.textContent = formatDaysEs(metrics.currentPeaceDays);
      el.peaceRecordText.textContent = `Mejor racha: ${formatDaysEs(metrics.bestPeaceStreakDays)}`;
    }

    // Month metric
    el.monthFightsValue.textContent = String(metrics.fightsThisMonth);
    const diff = metrics.fightsThisMonth - metrics.fightsLastMonth;
    if (metrics.fightsLastMonth === 0 && metrics.fightsThisMonth === 0) {
      el.monthTrendText.textContent = 'Sin peleas el mes pasado';
    } else if (diff < 0) {
      const absDiff = Math.abs(diff);
      el.monthTrendText.textContent = `${absDiff} menos que el mes pasado`;
    } else if (diff > 0) {
      el.monthTrendText.textContent = `${diff} más que el mes pasado`;
    } else {
      el.monthTrendText.textContent = 'Igual que el mes pasado';
    }

    // Resolved metric
    if (metrics.totalFights === 0) {
      el.resolvedRatioValue.textContent = '—';
      el.resolvedSubtext.textContent = 'Sin registros aún';
    } else {
      el.resolvedRatioValue.textContent = `${metrics.resolvedPercent}%`;
      const word = metrics.totalFights === 1 ? 'resuelta' : 'resueltas';
      el.resolvedSubtext.textContent = `${metrics.resolvedCount} de ${metrics.totalFights} ${word}`;
    }
  }

  function buildFightCard(fight) {
    const card = createEl('article', fight.resolved ? 'fight-card is-resolved' : 'fight-card');
    card.dataset.id = fight.id;

    // Top row: badges + date
    const top = createEl('div', 'fight-card-top');
    const badges = createEl('div', 'fight-badges');

    const intensityTag = createEl(
      'span',
      `tag tag-intensity-${fight.intensity}`,
      Stats.INTENSITY_LABELS[fight.intensity] || 'Leve'
    );
    const categoryTag = createEl('span', 'tag tag-category', fight.category);
    const statusTag = createEl(
      'span',
      fight.resolved ? 'tag tag-resolved' : 'tag tag-pending',
      fight.resolved ? 'Reconciliados' : 'Pendiente'
    );

    badges.appendChild(intensityTag);
    badges.appendChild(categoryTag);
    badges.appendChild(statusTag);

    const dateEl = createEl('time', 'fight-date', formatFightDateTime(fight.date));
    dateEl.dateTime = fight.date;

    top.appendChild(badges);
    top.appendChild(dateEl);
    card.appendChild(top);

    // Title
    const hasTitle = Boolean(fight.title && fight.title.trim());
    const titleEl = createEl(
      'h3',
      hasTitle ? 'fight-title' : 'fight-title is-quick',
      hasTitle ? fight.title : 'Pelea rápida sin detalle'
    );
    card.appendChild(titleEl);

    // Resolution note if resolved and has note/peacemaker
    if (fight.resolved && (fight.resolutionNote || fight.peacemaker)) {
      const resBlock = createEl('div', 'fight-resolution-block');
      const resMeta = createEl('span', 'fight-resolution-meta', getPeacemakerText(fight.peacemaker));
      resBlock.appendChild(resMeta);
      if (fight.resolutionNote) {
        const noteText = createEl('span', '', fight.resolutionNote);
        resBlock.appendChild(noteText);
      }
      card.appendChild(resBlock);
    }

    // Actions row
    const actionsRow = createEl('div', 'fight-card-actions');
    const leftGroup = createEl('div', 'card-action-group');
    const toggleBtn = createEl(
      'button',
      fight.resolved ? 'card-btn' : 'card-btn card-btn-peace',
      fight.resolved ? 'Marcar pendiente' : 'Marcar reconciliados'
    );
    toggleBtn.type = 'button';
    toggleBtn.dataset.action = 'toggle-resolved';
    leftGroup.appendChild(toggleBtn);

    const rightGroup = createEl('div', 'card-action-group');
    const editBtn = createEl('button', 'card-btn', 'Editar');
    editBtn.type = 'button';
    editBtn.dataset.action = 'edit';

    const deleteBtn = createEl('button', 'card-btn card-btn-danger', 'Eliminar');
    deleteBtn.type = 'button';
    deleteBtn.dataset.action = 'delete';

    rightGroup.appendChild(editBtn);
    rightGroup.appendChild(deleteBtn);

    actionsRow.appendChild(leftGroup);
    actionsRow.appendChild(rightGroup);
    card.appendChild(actionsRow);

    return card;
  }

  function renderBitacora() {
    const total = appState.fights.length;
    const hasActiveFilter =
      filters.query.trim() !== '' || filters.category !== 'all' || filters.status !== 'all';

    const visibleFights = Stats.filterFights(appState.fights, filters);

    if (total === 0) {
      el.listMeta.textContent = '0 registros';
    } else if (hasActiveFilter) {
      el.listMeta.textContent = `Mostrando ${visibleFights.length} de ${total}`;
    } else {
      el.listMeta.textContent = total === 1 ? '1 registro' : `${total} registros`;
    }

    el.fightsList.replaceChildren();

    if (visibleFights.length === 0) {
      el.emptyState.hidden = false;
      if (total === 0) {
        el.emptyStateTitle.textContent = 'Todo tranquilo por aquí';
        el.emptyStateText.textContent =
          'Todavía no hay peleas registradas. Cuando ocurra un desacuerdo, anótalo para identificar qué se repite y cómo suelen hacer las paces.';
        el.btnLoadDemo.hidden = false;
        el.btnClearFilters.hidden = true;
      } else {
        el.emptyStateTitle.textContent = 'Sin coincidencias';
        el.emptyStateText.textContent =
          'No encontramos peleas que coincidan con los filtros actuales.';
        el.btnLoadDemo.hidden = true;
        el.btnClearFilters.hidden = false;
      }
      return;
    }

    el.emptyState.hidden = true;
    const frag = document.createDocumentFragment();
    visibleFights.forEach((fight) => {
      frag.appendChild(buildFightCard(fight));
    });
    el.fightsList.appendChild(frag);
  }

  function renderBreakdownRows(container, items, fillClassFn, emptyText) {
    container.replaceChildren();

    if (!items || items.length === 0) {
      const emptyMsg = createEl('p', 'insight-subtitle', emptyText);
      container.appendChild(emptyMsg);
      return;
    }

    items.forEach((item) => {
      const row = createEl('div', 'breakdown-row');

      const meta = createEl('div', 'breakdown-meta');
      const name = createEl('span', 'breakdown-name', item.label || item.category);
      const unit = item.count === 1 ? 'vez' : 'veces';
      const stat = createEl('span', 'breakdown-stat', `${item.count} ${unit} (${item.percent}%)`);
      meta.appendChild(name);
      meta.appendChild(stat);

      const track = createEl('div', 'progress-track');
      const fill = createEl('div', `progress-fill ${fillClassFn ? fillClassFn(item) : ''}`.trim());
      fill.style.width = `${Math.max(0, Math.min(100, item.percent))}%`;
      track.appendChild(fill);

      row.appendChild(meta);
      row.appendChild(track);
      container.appendChild(row);
    });
  }

  function renderPatrones() {
    if (appState.fights.length === 0) {
      el.patternsEmpty.hidden = false;
      el.patternsContent.hidden = true;
      return;
    }

    el.patternsEmpty.hidden = true;
    el.patternsContent.hidden = false;

    // 1. Monthly 6-month chart
    const monthly = Stats.computeMonthlySeries(appState.fights, 6, new Date());
    const maxMonthCount = Math.max(1, ...monthly.map((m) => m.count));

    el.monthlyChart.replaceChildren();
    monthly.forEach((m) => {
      const col = createEl('div', 'month-col');
      col.title = `${m.fullLabel}: ${m.count}`;

      const countEl = createEl('span', 'month-count', String(m.count));
      const track = createEl('div', 'month-bar-track');
      const bar = createEl('div', m.count === 0 ? 'month-bar is-zero' : 'month-bar');
      const pct = m.count === 0 ? 4 : Math.max(10, Math.round((m.count / maxMonthCount) * 100));
      bar.style.height = `${pct}%`;
      track.appendChild(bar);

      const labelEl = createEl('span', 'month-label', m.label);

      col.appendChild(countEl);
      col.appendChild(track);
      col.appendChild(labelEl);
      el.monthlyChart.appendChild(col);
    });

    // 2. Category breakdown
    const categories = Stats.computeCategoryBreakdown(appState.fights);
    renderBreakdownRows(el.categoriesChart, categories, () => '', 'Sin categorías todavía.');

    // 3. Intensity breakdown
    const intensities = Stats.computeIntensityBreakdown(appState.fights);
    renderBreakdownRows(
      el.intensityBreakdown,
      intensities,
      (item) => `is-${item.key}`,
      'Sin datos de intensidad.'
    );

    // 4. Peacemaker breakdown
    const peacemaker = Stats.computePeacemakerBreakdown(appState.fights, appState.couple);
    if (peacemaker.totalResolved === 0) {
      renderBreakdownRows(
        el.peacemakerBreakdown,
        [],
        null,
        'Todavía no hay peleas marcadas como reconciliadas.'
      );
    } else {
      renderBreakdownRows(
        el.peacemakerBreakdown,
        peacemaker.items,
        () => 'is-peace',
        ''
      );
    }
  }

  function renderSpotlight() {
    if (!Ideas || !el.ideaSpotlight) return;

    if (!currentSpotlight || !currentSpotlight.idea) {
      currentSpotlight = Ideas.getContextualSuggestion(appState);
    }

    const { idea, reason, tone } = currentSpotlight;
    if (!idea) return;

    const isDone = Array.isArray(appState.completedIdeas) && appState.completedIdeas.includes(idea.id);
    const isFun = tone === 'fun' || idea.mode === 'fun';

    el.ideaSpotlight.classList.toggle('is-fun', isFun);
    el.spotlightKicker.textContent = isFun
      ? 'Sugerencia · Pasar un buen rato'
      : 'Sugerencia · Calmar la situación';
    el.spotlightReason.textContent = reason || '';
    el.spotlightTitle.textContent = idea.title;
    el.spotlightSummary.textContent = idea.summary;
    el.spotlightTip.textContent = `Cómo hacerlo: ${idea.tip}`;

    el.spotlightMeta.replaceChildren(
      createEl('span', 'idea-meta-tag', idea.duration),
      createEl('span', 'idea-meta-tag', idea.place)
    );

    el.btnSpotlightDone.dataset.ideaId = idea.id;
    el.btnSpotlightDone.textContent = isDone ? '✓ Ya la hicimos' : 'Marcar como hecha';
    el.btnSpotlightDone.classList.toggle('is-done', isDone);
  }

  function renderIdeas() {
    if (!Ideas || !el.ideasGrid) return;

    renderSpotlight();

    const allIdeas = Ideas.getAllIdeas();
    const completedSet = new Set(appState.completedIdeas || []);
    const filtered = Ideas.filterIdeas(allIdeas, ideaFilters);

    const doneCount = allIdeas.filter((i) => completedSet.has(i.id)).length;
    el.ideasMeta.textContent =
      filtered.length === allIdeas.length
        ? `${doneCount} de ${allIdeas.length} probadas`
        : `Mostrando ${filtered.length} · ${doneCount} probadas`;

    el.ideasGrid.replaceChildren();

    if (filtered.length === 0) {
      el.ideasEmpty.hidden = false;
      return;
    }

    el.ideasEmpty.hidden = true;
    const frag = document.createDocumentFragment();

    filtered.forEach((idea) => {
      const isDone = completedSet.has(idea.id);
      const isCalm = idea.mode === 'calm';

      const card = createEl('article', isDone ? 'idea-card is-done' : 'idea-card');
      card.dataset.ideaId = idea.id;

      const header = createEl('div', 'idea-card-header');
      header.appendChild(
        createEl(
          'span',
          isCalm ? 'idea-badge idea-badge-calm' : 'idea-badge idea-badge-fun',
          isCalm ? 'Calmar la situación' : 'Pasar un buen rato'
        )
      );
      header.appendChild(createEl('span', 'idea-duration', idea.duration));
      card.appendChild(header);

      card.appendChild(createEl('h3', 'idea-card-title', idea.title));
      card.appendChild(createEl('p', 'idea-card-summary', idea.summary));

      const tip = createEl('p', 'idea-card-tip');
      tip.appendChild(createEl('strong', '', 'Consejo: '));
      tip.appendChild(document.createTextNode(idea.tip));
      card.appendChild(tip);

      const footer = createEl('div', 'idea-card-footer');
      footer.appendChild(createEl('span', 'idea-meta-tag', idea.place));

      const doneBtn = createEl(
        'button',
        isDone ? 'btn-idea-done is-done' : 'btn-idea-done',
        isDone ? '✓ Ya la hicimos' : 'Marcar hecha'
      );
      doneBtn.type = 'button';
      doneBtn.dataset.action = 'toggle-idea';
      doneBtn.dataset.ideaId = idea.id;
      footer.appendChild(doneBtn);

      card.appendChild(footer);
      frag.appendChild(card);
    });

    el.ideasGrid.appendChild(frag);
  }

  function renderCalmTimer() {
    if (!Ideas || !el.calmTimerClock) return;
    el.calmTimerClock.textContent = Ideas.formatCountdown(calmTimer.remainingSeconds);
    const isRunning = calmTimer.intervalId !== null;
    if (isRunning) {
      el.btnTimerToggle.textContent = 'Pausar';
    } else if (calmTimer.remainingSeconds > 0 && calmTimer.remainingSeconds < calmTimer.minutes * 60) {
      el.btnTimerToggle.textContent = 'Reanudar';
    } else {
      el.btnTimerToggle.textContent = 'Iniciar pausa';
    }

    el.timerPresets.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.minutes) === calmTimer.minutes));
    });
  }

  function stopCalmTimerInterval() {
    if (calmTimer.intervalId !== null) {
      clearInterval(calmTimer.intervalId);
      calmTimer.intervalId = null;
    }
  }

  function setCalmTimerMinutes(minutes) {
    stopCalmTimerInterval();
    calmTimer.minutes = minutes;
    calmTimer.remainingSeconds = minutes * 60;
    if (el.calmTimerStatus) {
      el.calmTimerStatus.textContent =
        'Si el ambiente está tenso, acuerden unos minutos de calma antes de seguir hablando.';
    }
    renderCalmTimer();
  }

  function toggleCalmTimer() {
    if (calmTimer.intervalId !== null) {
      stopCalmTimerInterval();
      if (el.calmTimerStatus) {
        el.calmTimerStatus.textContent = 'Pausa detenida. Pueden reanudarla cuando quieran.';
      }
      renderCalmTimer();
      return;
    }

    if (calmTimer.remainingSeconds <= 0) {
      calmTimer.remainingSeconds = calmTimer.minutes * 60;
    }

    if (el.calmTimerStatus) {
      el.calmTimerStatus.textContent =
        'Respiren profundo, tomen agua y dense espacio. Al terminar, retomen con calma.';
    }

    calmTimer.intervalId = setInterval(() => {
      calmTimer.remainingSeconds = Math.max(0, calmTimer.remainingSeconds - 1);
      if (calmTimer.remainingSeconds === 0) {
        stopCalmTimerInterval();
        if (el.calmTimerStatus) {
          el.calmTimerStatus.textContent =
            'Tiempo de pausa completado. ¿Listos para conversar con más calma?';
        }
        showToast('Pausa terminada. Buen momento para retomar con calma.');
      }
      renderCalmTimer();
    }, 1000);

    renderCalmTimer();
  }

  function toggleIdeaCompleted(ideaId) {
    if (!ideaId) return;
    const res = Store.toggleCompletedIdea(appState, ideaId);
    appState = res.state;
    persistState();
    renderIdeas();
    showToast(
      res.completed ? 'Actividad marcada como hecha' : 'Actividad quitada de realizadas'
    );
  }

  function syncModePills() {
    el.modePills.forEach((pill) => {
      pill.setAttribute('aria-pressed', String(pill.dataset.mode === ideaFilters.mode));
    });
  }

  function clearIdeaFilters() {
    ideaFilters = { mode: 'all', place: 'all', query: '' };
    if (el.ideasSearch) el.ideasSearch.value = '';
    if (el.ideasPlace) el.ideasPlace.value = 'all';
    syncModePills();
    renderIdeas();
  }

  function shuffleSpotlightIdea() {
    if (!Ideas) return;
    const prevId = currentSpotlight && currentSpotlight.idea ? currentSpotlight.idea.id : '';
    const mode = ideaFilters.mode !== 'all' ? ideaFilters.mode : 'all';
    const picked = Ideas.pickRandomIdea(mode, prevId);
    if (!picked) return;
    currentSpotlight = {
      idea: picked,
      tone: picked.mode,
      reason:
        picked.mode === 'calm'
          ? 'Idea al azar para bajar la tensión y escucharse mejor.'
          : 'Idea al azar para desconectar de la rutina y disfrutar juntos.'
    };
    renderSpotlight();
  }

  function renderQuickIdeasBanner() {
    if (!Ideas || !el.quickIdeasBanner) return;

    if (!currentQuickPair) {
      currentQuickPair = Ideas.getQuickPairSuggestions(appState);
    }

    const { calmIdea, funIdea, hasPending, reason } = currentQuickPair;
    if (!calmIdea || !funIdea) return;

    el.quickIdeasBanner.classList.toggle('is-alert', Boolean(hasPending));
    el.quickIdeasKicker.textContent = hasPending
      ? 'Recomendación tras la pelea'
      : 'Ideas para cuidar su relación';
    el.quickIdeasReason.textContent = reason;
    el.quickCalmTitle.textContent = `${calmIdea.title} (${calmIdea.duration})`;
    el.quickCalmTip.textContent = calmIdea.tip;
    el.quickFunTitle.textContent = `${funIdea.title} (${funIdea.duration})`;
    el.quickFunTip.textContent = funIdea.summary;
  }

  function shuffleQuickIdeasBanner() {
    if (!Ideas) return;
    const prevCalmId = currentQuickPair && currentQuickPair.calmIdea ? currentQuickPair.calmIdea.id : '';
    const prevFunId = currentQuickPair && currentQuickPair.funIdea ? currentQuickPair.funIdea.id : '';
    const base = Ideas.getQuickPairSuggestions(appState, prevCalmId, prevFunId);
    const nextCalm = Ideas.pickRandomIdea('calm', prevCalmId) || base.calmIdea;
    const nextFun = Ideas.pickRandomIdea('fun', prevFunId) || base.funIdea;
    currentQuickPair = {
      ...base,
      calmIdea: nextCalm,
      funIdea: nextFun
    };
    renderQuickIdeasBanner();
  }

  function renderAll() {
    syncCoupleLabels();
    renderHero();
    renderBitacora();
    renderPatrones();
    currentSpotlight = null;
    currentQuickPair = null;
    renderQuickIdeasBanner();
    renderIdeas();
    renderCalmTimer();
  }

  function switchTab(tabName) {
    activeTab = tabName;
    const isBitacora = tabName === 'bitacora';
    const isPatrones = tabName === 'patrones';
    const isIdeas = tabName === 'ideas';

    el.tabBitacora.setAttribute('aria-selected', String(isBitacora));
    el.tabPatrones.setAttribute('aria-selected', String(isPatrones));
    if (el.tabIdeas) {
      el.tabIdeas.setAttribute('aria-selected', String(isIdeas));
    }

    el.panelBitacora.hidden = !isBitacora;
    el.panelPatrones.hidden = !isPatrones;
    if (el.panelIdeas) {
      el.panelIdeas.hidden = !isIdeas;
    }

    if (isPatrones) {
      renderPatrones();
    } else if (isIdeas) {
      renderIdeas();
      renderCalmTimer();
    }
  }

  function updateReconciliationFieldsVisibility() {
    el.reconciliationFields.hidden = !el.fightResolved.checked;
  }

  function setRadioValue(groupEl, name, value) {
    const inputs = groupEl.querySelectorAll(`input[name="${name}"]`);
    let matched = false;
    inputs.forEach((input) => {
      if (input.value === value) {
        input.checked = true;
        matched = true;
      } else {
        input.checked = false;
      }
    });
    if (!matched && inputs.length > 0) {
      inputs[0].checked = true;
    }
  }

  function getRadioValue(groupEl, name, fallback) {
    const checked = groupEl.querySelector(`input[name="${name}"]:checked`);
    return checked ? checked.value : fallback;
  }

  function openFightModal(fightToEdit = null) {
    syncCoupleLabels();
    if (fightToEdit) {
      el.fightModalTitle.textContent = 'Editar pelea';
      el.fightId.value = fightToEdit.id;
      el.fightTitle.value = fightToEdit.title || '';
      el.fightDate.value = fightToEdit.date || Store.toLocalDateTimeInputValue(new Date());
      setRadioValue(el.fightCategoryGroup, 'category', fightToEdit.category || 'Otro');
      setRadioValue(el.fightIntensityGroup, 'intensity', fightToEdit.intensity || 'leve');
      el.fightResolved.checked = Boolean(fightToEdit.resolved);
      el.fightPeacemaker.value = fightToEdit.peacemaker || '';
      el.fightResolutionNote.value = fightToEdit.resolutionNote || '';
    } else {
      el.fightModalTitle.textContent = 'Registrar pelea';
      el.fightId.value = '';
      el.fightTitle.value = '';
      el.fightDate.value = Store.toLocalDateTimeInputValue(new Date());
      setRadioValue(el.fightCategoryGroup, 'category', 'Comunicación');
      setRadioValue(el.fightIntensityGroup, 'intensity', 'leve');
      el.fightResolved.checked = false;
      el.fightPeacemaker.value = '';
      el.fightResolutionNote.value = '';
    }

    updateReconciliationFieldsVisibility();
    el.modalFight.showModal();
    el.fightTitle.focus();
  }

  function openSettingsModal() {
    el.inputPartnerA.value = appState.couple.partnerA || '';
    el.inputPartnerB.value = appState.couple.partnerB || '';
    el.inputStartDate.value = appState.couple.startDate || '';
    el.resetConfirmBox.hidden = true;
    el.modalSettings.showModal();
  }

  function handleQuickAdd() {
    const now = new Date();
    const res = Store.addFight(
      appState,
      {
        date: Store.toLocalDateTimeInputValue(now),
        title: '',
        category: 'Otro',
        intensity: 'leve',
        resolved: false
      },
      now
    );
    appState = res.state;
    persistState();
    renderAll();

    const newTotal = appState.fights.length;
    const createdId = res.entry.id;

    showToast(`Pelea #${newTotal} registrada`, [
      {
        label: 'Ver ideas',
        accent: true,
        onClick: () => {
          switchTab('ideas');
        }
      },
      {
        label: 'Detalles',
        onClick: () => {
          const target = appState.fights.find((f) => f.id === createdId);
          if (target) openFightModal(target);
        }
      },
      {
        label: 'Deshacer',
        onClick: () => {
          const delRes = Store.deleteFight(appState, createdId);
          appState = delRes.state;
          persistState();
          renderAll();
        }
      }
    ]);
  }

  function handleFightFormSubmit(event) {
    event.preventDefault();

    const editId = el.fightId.value.trim();
    const resolved = el.fightResolved.checked;
    const payload = {
      title: el.fightTitle.value,
      date: el.fightDate.value || Store.toLocalDateTimeInputValue(new Date()),
      category: getRadioValue(el.fightCategoryGroup, 'category', 'Otro'),
      intensity: getRadioValue(el.fightIntensityGroup, 'intensity', 'leve'),
      resolved,
      peacemaker: resolved ? el.fightPeacemaker.value : '',
      resolutionNote: resolved ? el.fightResolutionNote.value : ''
    };

    if (editId) {
      const res = Store.updateFight(appState, editId, payload);
      appState = res.state;
      persistState();
      el.modalFight.close();
      renderAll();
      showToast('Registro actualizado');
    } else {
      const res = Store.addFight(appState, payload, new Date());
      appState = res.state;
      persistState();
      el.modalFight.close();
      renderAll();
      showToast('Pelea registrada · Actualizamos las recomendaciones', [
        {
          label: 'Ver ideas',
          accent: true,
          onClick: () => {
            switchTab('ideas');
          }
        }
      ]);
    }
  }

  function handleListAction(event) {
    const btn = event.target.closest('button[data-action]');
    if (!btn) return;
    const card = btn.closest('.fight-card');
    if (!card) return;
    const id = card.dataset.id;
    const action = btn.dataset.action;

    const existing = appState.fights.find((f) => f.id === id);
    if (!existing) return;

    if (action === 'edit') {
      openFightModal(existing);
      return;
    }

    if (action === 'toggle-resolved') {
      const nextResolved = !existing.resolved;
      const res = Store.updateFight(appState, id, { resolved: nextResolved });
      appState = res.state;
      persistState();
      renderAll();

      if (nextResolved) {
        showToast('¡Reconciliación registrada!', [
          {
            label: 'Agregar nota',
            accent: true,
            onClick: () => {
              const target = appState.fights.find((f) => f.id === id);
              if (target) openFightModal(target);
            }
          }
        ]);
      } else {
        showToast('Marcada como pendiente');
      }
      return;
    }

    if (action === 'delete') {
      const res = Store.deleteFight(appState, id);
      if (!res.removed) return;
      const removedEntry = res.removed;
      appState = res.state;
      persistState();
      renderAll();

      showToast(
        'Registro eliminado',
        [
          {
            label: 'Deshacer',
            accent: true,
            onClick: () => {
              const restored = Store.addFight(appState, removedEntry, new Date(removedEntry.createdAt));
              appState = restored.state;
              persistState();
              renderAll();
            }
          }
        ],
        6000
      );
    }
  }

  function handleLoadDemo() {
    appState = Store.createDemoState(new Date());
    persistState();
    filters = { query: '', category: 'all', status: 'all' };
    el.filterSearch.value = '';
    el.filterCategory.value = 'all';
    syncStatusPills();
    if (el.modalSettings.open) el.modalSettings.close();
    renderAll();
    showToast('Datos de ejemplo cargados');
  }

  function syncStatusPills() {
    el.statusPills.forEach((pill) => {
      pill.setAttribute('aria-pressed', String(pill.dataset.status === filters.status));
    });
  }

  function clearFilters() {
    filters = { query: '', category: 'all', status: 'all' };
    el.filterSearch.value = '';
    el.filterCategory.value = 'all';
    syncStatusPills();
    renderBitacora();
  }

  function handleExportJson() {
    const filename = `tregua-respaldo-${Store.toLocalDateInputValue(new Date())}.json`;
    const json = JSON.stringify(appState, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Respaldo descargado en formato JSON');
  }

  function handleImportFile(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          showToast('El archivo no tiene un formato de respaldo válido');
          return;
        }
        const hasKnownKeys =
          Object.prototype.hasOwnProperty.call(parsed, 'fights') ||
          Object.prototype.hasOwnProperty.call(parsed, 'couple');
        if (!hasKnownKeys) {
          showToast('El archivo JSON no corresponde a una bitácora de Tregua');
          return;
        }

        appState = Store.sanitizeState(parsed);
        persistState();
        el.modalSettings.close();
        renderAll();
        showToast(`Respaldo importado (${appState.fights.length} registros)`);
      } catch (_err) {
        showToast('No se pudo leer el archivo JSON');
      }
    };
    reader.onerror = () => {
      showToast('Error al leer el archivo seleccionado');
    };
    reader.readAsText(file);
  }

  function attachDialogBackdropClose(dialogEl) {
    dialogEl.addEventListener('click', (event) => {
      if (event.target === dialogEl) {
        dialogEl.close();
      }
    });
  }

  function bindEvents() {
    el.tabBitacora.addEventListener('click', () => switchTab('bitacora'));
    el.tabPatrones.addEventListener('click', () => switchTab('patrones'));
    if (el.tabIdeas) {
      el.tabIdeas.addEventListener('click', () => switchTab('ideas'));
    }
    if (el.btnQuickIdeasShuffle) {
      el.btnQuickIdeasShuffle.addEventListener('click', shuffleQuickIdeasBanner);
    }
    if (el.btnGoIdeas) {
      el.btnGoIdeas.addEventListener('click', () => switchTab('ideas'));
    }

    // Ideas & calm timer events
    if (el.btnShuffleIdea) {
      el.btnShuffleIdea.addEventListener('click', shuffleSpotlightIdea);
    }
    if (el.btnSpotlightDone) {
      el.btnSpotlightDone.addEventListener('click', () => {
        toggleIdeaCompleted(el.btnSpotlightDone.dataset.ideaId);
      });
    }
    if (el.ideasGrid) {
      el.ideasGrid.addEventListener('click', (event) => {
        const btn = event.target.closest('button[data-action="toggle-idea"]');
        if (!btn) return;
        toggleIdeaCompleted(btn.dataset.ideaId);
      });
    }
    el.modePills.forEach((pill) => {
      pill.addEventListener('click', () => {
        ideaFilters.mode = pill.dataset.mode;
        syncModePills();
        renderIdeas();
      });
    });
    if (el.ideasSearch) {
      el.ideasSearch.addEventListener('input', (e) => {
        ideaFilters.query = e.target.value;
        renderIdeas();
      });
    }
    if (el.ideasPlace) {
      el.ideasPlace.addEventListener('change', (e) => {
        ideaFilters.place = e.target.value;
        renderIdeas();
      });
    }
    if (el.btnClearIdeaFilters) {
      el.btnClearIdeaFilters.addEventListener('click', clearIdeaFilters);
    }
    el.timerPresets.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mins = Number(btn.dataset.minutes);
        if (mins > 0) setCalmTimerMinutes(mins);
      });
    });
    if (el.btnTimerToggle) {
      el.btnTimerToggle.addEventListener('click', toggleCalmTimer);
    }
    if (el.btnTimerReset) {
      el.btnTimerReset.addEventListener('click', () => setCalmTimerMinutes(calmTimer.minutes));
    }

    el.btnEditCouple.addEventListener('click', openSettingsModal);
    el.btnOpenSettings.addEventListener('click', openSettingsModal);

    el.btnLogFight.addEventListener('click', () => openFightModal(null));
    el.btnQuickAdd.addEventListener('click', handleQuickAdd);

    el.fightResolved.addEventListener('change', updateReconciliationFieldsVisibility);
    el.fightForm.addEventListener('submit', handleFightFormSubmit);
    el.btnCancelFight.addEventListener('click', () => el.modalFight.close());
    el.btnCloseFightModal.addEventListener('click', () => el.modalFight.close());

    el.fightsList.addEventListener('click', handleListAction);

    el.filterSearch.addEventListener('input', (e) => {
      filters.query = e.target.value;
      renderBitacora();
    });

    el.filterCategory.addEventListener('change', (e) => {
      filters.category = e.target.value;
      renderBitacora();
    });

    el.statusPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        filters.status = pill.dataset.status;
        syncStatusPills();
        renderBitacora();
      });
    });

    el.btnClearFilters.addEventListener('click', clearFilters);
    el.btnLoadDemo.addEventListener('click', handleLoadDemo);
    el.btnLoadDemoPatterns.addEventListener('click', handleLoadDemo);

    // Settings dialog events
    el.btnCloseSettingsModal.addEventListener('click', () => el.modalSettings.close());
    el.coupleForm.addEventListener('submit', (event) => {
      event.preventDefault();
      appState = Store.updateCouple(appState, {
        partnerA: el.inputPartnerA.value,
        partnerB: el.inputPartnerB.value,
        startDate: el.inputStartDate.value
      });
      persistState();
      el.modalSettings.close();
      renderAll();
      showToast('Datos de la pareja guardados');
    });

    el.btnExportJson.addEventListener('click', handleExportJson);
    el.btnImportJson.addEventListener('click', () => el.inputImportFile.click());
    el.inputImportFile.addEventListener('change', handleImportFile);
    el.btnDemoFromSettings.addEventListener('click', handleLoadDemo);

    el.btnResetAll.addEventListener('click', () => {
      el.resetConfirmBox.hidden = false;
    });
    el.btnCancelReset.addEventListener('click', () => {
      el.resetConfirmBox.hidden = true;
    });
    el.btnConfirmReset.addEventListener('click', () => {
      appState = Store.createDefaultState();
      persistState();
      clearFilters();
      el.resetConfirmBox.hidden = true;
      el.modalSettings.close();
      renderAll();
      showToast('Bitácora reiniciada');
    });

    attachDialogBackdropClose(el.modalFight);
    attachDialogBackdropClose(el.modalSettings);
  }

  populateStaticControls();
  bindEvents();
  renderAll();
})();
