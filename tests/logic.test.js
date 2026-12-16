const test = require('node:test');
const assert = require('node:assert/strict');

const Store = require('../js/store.js');
const Stats = require('../js/stats.js');
const Ideas = require('../js/ideas.js');

test('createDefaultState, addFight, updateFight, deleteFight y updateCouple', () => {
  const now = new Date(2026, 2, 15, 20, 30, 0);
  const initial = Store.createDefaultState();

  assert.equal(initial.version, 1);
  assert.deepEqual(initial.fights, []);
  assert.equal(initial.couple.partnerA, 'Persona 1');
  assert.equal(initial.couple.partnerB, 'Persona 2');

  const added = Store.addFight(
    initial,
    {
      title: '  Discusión sobre horarios  ',
      category: 'Tiempo juntos',
      intensity: 'media',
      resolved: false
    },
    now
  );

  assert.equal(added.state.fights.length, 1);
  assert.equal(added.entry.title, 'Discusión sobre horarios');
  assert.equal(added.entry.category, 'Tiempo juntos');
  assert.equal(added.entry.intensity, 'media');
  assert.equal(added.entry.date, '2026-03-15T20:30');

  const updated = Store.updateFight(added.state, added.entry.id, {
    resolved: true,
    peacemaker: 'both',
    resolutionNote: 'Acordamos avisar con tiempo'
  });

  assert.equal(updated.entry.resolved, true);
  assert.equal(updated.entry.peacemaker, 'both');
  assert.equal(updated.entry.resolutionNote, 'Acordamos avisar con tiempo');
  assert.equal(updated.entry.id, added.entry.id);

  const coupleUpdated = Store.updateCouple(updated.state, {
    partnerA: '  Sofía ',
    partnerB: ' Mateo  ',
    startDate: '2024-06-10'
  });
  assert.equal(coupleUpdated.couple.partnerA, 'Sofía');
  assert.equal(coupleUpdated.couple.partnerB, 'Mateo');
  assert.equal(coupleUpdated.couple.startDate, '2024-06-10');

  // Empty names fall back safely
  const emptyNames = Store.updateCouple(coupleUpdated, {
    partnerA: '   ',
    partnerB: '',
    startDate: 'invalid-date'
  });
  assert.equal(emptyNames.couple.partnerA, 'Persona 1');
  assert.equal(emptyNames.couple.partnerB, 'Persona 2');
  assert.equal(emptyNames.couple.startDate, '');

  const deleted = Store.deleteFight(coupleUpdated, added.entry.id);
  assert.equal(deleted.removed.id, added.entry.id);
  assert.equal(deleted.state.fights.length, 0);
});

test('sanitizeState maneja JSON corrupto o parcial sin lanzar errores', () => {
  assert.deepEqual(Store.sanitizeState(null), Store.createDefaultState());
  assert.deepEqual(Store.sanitizeState('invalido'), Store.createDefaultState());
  assert.deepEqual(Store.sanitizeState([1, 2, 3]), Store.createDefaultState());

  const partial = Store.sanitizeState({
    couple: {
      partnerA: 'Ana',
      partnerB: 123,
      startDate: '2025-02-30' // invalid calendar date
    },
    fights: [
      null,
      'corrupto',
      { title: 'Sin fecha válida' },
      {
        id: 'ok-1',
        date: '2026-01-10T18:45',
        title: '  Cena tarde  ',
        category: 'CategoríaInventada',
        intensity: 'extrema',
        resolved: 1,
        peacemaker: 'otro',
        resolutionNote: '  Todo bien  '
      },
      {
        id: 'ok-1', // duplicate ID should be deduplicated
        date: '2026-01-11',
        title: 'Otra'
      }
    ]
  });

  assert.equal(partial.couple.partnerA, 'Ana');
  assert.equal(partial.couple.partnerB, 'Persona 2');
  assert.equal(partial.couple.startDate, '');
  assert.equal(partial.fights.length, 2);

  assert.equal(partial.fights[0].id, 'ok-1');
  assert.equal(partial.fights[0].category, 'Otro');
  assert.equal(partial.fights[0].intensity, 'leve');
  assert.equal(partial.fights[0].resolved, true);
  assert.equal(partial.fights[0].peacemaker, '');
  assert.equal(partial.fights[0].resolutionNote, 'Todo bien');

  assert.notEqual(partial.fights[1].id, 'ok-1');
  assert.equal(partial.fights[1].date, '2026-01-11T12:00');
});

test('loadState y saveState funcionan con almacenamiento simulado y manejan errores', () => {
  const mem = new Map();
  const mockStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v))
  };

  let state = Store.createDefaultState();
  state = Store.addFight(state, { title: 'Prueba', date: '2026-02-01T10:00' }).state;
  assert.equal(Store.saveState(state, mockStorage), true);

  const loaded = Store.loadState(mockStorage);
  assert.equal(loaded.fights.length, 1);
  assert.equal(loaded.fights[0].title, 'Prueba');

  // Corrupted JSON in storage falls back cleanly
  mem.set(Store.STORAGE_KEY, '{not-json');
  assert.deepEqual(Store.loadState(mockStorage), Store.createDefaultState());
});

test('toLocalDateTimeInputValue y parseLocalDateTime preservan la fecha local sin desfase UTC', () => {
  const localLateNight = new Date(2026, 4, 9, 23, 55, 0);
  const formatted = Store.toLocalDateTimeInputValue(localLateNight);
  assert.equal(formatted, '2026-05-09T23:55');

  const parsed = Stats.parseLocalDateTime(formatted);
  assert.ok(parsed instanceof Date);
  assert.equal(parsed.getFullYear(), 2026);
  assert.equal(parsed.getMonth(), 4);
  assert.equal(parsed.getDate(), 9);
  assert.equal(parsed.getHours(), 23);
  assert.equal(parsed.getMinutes(), 55);

  const dateOnly = Stats.parseLocalDateTime('2026-01-01');
  assert.equal(dateOnly.getFullYear(), 2026);
  assert.equal(dateOnly.getMonth(), 0);
  assert.equal(dateOnly.getDate(), 1);
  assert.equal(Stats.parseLocalDateTime('2026-02-30'), null);
});

test('computeMetrics calcula días en paz, racha récord, conteo mensual y porcentaje resuelto', () => {
  const now = new Date(2026, 2, 15, 14, 0, 0); // 15 mar 2026

  // 0 fights without startDate
  const empty = Store.createDefaultState();
  const emptyMetrics = Stats.computeMetrics(empty, now);
  assert.equal(emptyMetrics.totalFights, 0);
  assert.equal(emptyMetrics.currentPeaceDays, null);
  assert.equal(emptyMetrics.bestPeaceStreakDays, null);
  assert.equal(emptyMetrics.resolvedPercent, 100);

  // 0 fights with startDate
  const withStart = Store.updateCouple(empty, { startDate: '2026-03-05' });
  const startMetrics = Stats.computeMetrics(withStart, now);
  assert.equal(startMetrics.currentPeaceDays, 10);
  assert.equal(startMetrics.bestPeaceStreakDays, 10);

  // Multiple fights including same day & month/year boundary
  const stateWithFights = {
    version: 1,
    couple: { partnerA: 'A', partnerB: 'B', startDate: '2025-12-01' },
    fights: [
      { id: '1', date: '2025-12-20T10:00', resolved: true },
      { id: '2', date: '2026-02-10T09:00', resolved: true },
      { id: '3', date: '2026-02-10T21:00', resolved: false },
      { id: '4', date: '2026-03-05T12:00', resolved: true }
    ]
  };

  const m = Stats.computeMetrics(stateWithFights, now);
  assert.equal(m.totalFights, 4);
  assert.equal(m.fightsThisMonth, 1);
  assert.equal(m.fightsLastMonth, 2);
  assert.equal(m.resolvedCount, 3);
  assert.equal(m.pendingCount, 1);
  assert.equal(m.resolvedPercent, 75);
  // Latest fight: 2026-03-05 -> 2026-03-15 = 10 days
  assert.equal(m.currentPeaceDays, 10);
  // Gap between 2025-12-20 and 2026-02-10 is 52 days (record)
  assert.equal(m.bestPeaceStreakDays, 52);
});

test('computeMonthlySeries cubre 6 meses cruzando cambio de año', () => {
  const now = new Date(2026, 1, 20, 12, 0, 0); // Feb 2026 -> Sep 2025 .. Feb 2026
  const fights = [
    { id: '1', date: '2025-08-15T10:00' }, // fuera de rango
    { id: '2', date: '2025-09-01T10:00' },
    { id: '3', date: '2025-12-24T22:00' },
    { id: '4', date: '2026-01-05T08:00' },
    { id: '5', date: '2026-01-20T19:00' },
    { id: '6', date: '2026-02-14T20:00' }
  ];

  const series = Stats.computeMonthlySeries(fights, 6, now);
  assert.equal(series.length, 6);
  assert.deepEqual(
    series.map((s) => `${s.key}:${s.label}:${s.count}`),
    [
      '2025-09:Sep:1',
      '2025-10:Oct:0',
      '2025-11:Nov:0',
      '2025-12:Dic:1',
      '2026-01:Ene:2',
      '2026-02:Feb:1'
    ]
  );
});

test('computeCategoryBreakdown, computeIntensityBreakdown y computePeacemakerBreakdown', () => {
  const couple = { partnerA: 'Lucía', partnerB: 'Diego', startDate: '' };
  const fights = [
    { id: '1', category: 'Dinero', intensity: 'fuerte', resolved: true, peacemaker: 'a' },
    { id: '2', category: 'Dinero', intensity: 'media', resolved: true, peacemaker: 'both' },
    { id: '3', category: 'Comunicación', intensity: 'leve', resolved: true, peacemaker: 'b' },
    { id: '4', category: 'Celos', intensity: 'leve', resolved: false, peacemaker: '' }
  ];

  const cats = Stats.computeCategoryBreakdown(fights);
  assert.equal(cats.length, 3);
  assert.deepEqual(cats[0], { category: 'Dinero', count: 2, percent: 50 });
  assert.equal(cats[1].category, 'Celos');
  assert.equal(cats[2].category, 'Comunicación');

  const intensities = Stats.computeIntensityBreakdown(fights);
  assert.deepEqual(
    intensities.map((i) => ({ key: i.key, count: i.count, percent: i.percent })),
    [
      { key: 'leve', count: 2, percent: 50 },
      { key: 'media', count: 1, percent: 25 },
      { key: 'fuerte', count: 1, percent: 25 }
    ]
  );

  const peacemakers = Stats.computePeacemakerBreakdown(fights, couple);
  assert.equal(peacemakers.totalResolved, 3);
  assert.deepEqual(
    peacemakers.items.map((p) => `${p.label}:${p.count}`),
    ['Ambos:1', 'Lucía:1', 'Diego:1', 'Sin especificar:1'.replace(':1', ':0')]
  );
});

test('filterFights filtra sin tildes, por categoría, estado y ordena de más reciente a más antigua', () => {
  const fights = [
    {
      id: 'old',
      date: '2026-01-10T10:00',
      title: 'Tema menor',
      category: 'Otro',
      resolved: true,
      resolutionNote: 'Todo bien',
      createdAt: 100
    },
    {
      id: 'mid',
      date: '2026-02-05T15:30',
      title: 'Falta de comunicación al viajar',
      category: 'Comunicación',
      resolved: false,
      resolutionNote: '',
      createdAt: 200
    },
    {
      id: 'new',
      date: '2026-03-01T20:00',
      title: 'Platos en el fregadero',
      category: 'Tareas del hogar',
      resolved: true,
      resolutionNote: 'Conversación rápida y acuerdo',
      createdAt: 300
    }
  ];

  // Unaccented search matches accented title and resolutionNote
  const searchRes = Stats.filterFights(fights, { query: 'comunicacion' });
  assert.deepEqual(
    searchRes.map((f) => f.id),
    ['mid']
  );

  const noteSearch = Stats.filterFights(fights, { query: 'conversacion' });
  assert.deepEqual(
    noteSearch.map((f) => f.id),
    ['new']
  );

  // Category filter
  const catRes = Stats.filterFights(fights, { category: 'Tareas del hogar' });
  assert.deepEqual(
    catRes.map((f) => f.id),
    ['new']
  );

  // Status filter + descending date sort
  const resolvedRes = Stats.filterFights(fights, { status: 'resolved' });
  assert.deepEqual(
    resolvedRes.map((f) => f.id),
    ['new', 'old']
  );

  const pendingRes = Stats.filterFights(fights, { status: 'pending' });
  assert.deepEqual(
    pendingRes.map((f) => f.id),
    ['mid']
  );
});

test('createDemoState genera datos de ejemplo válidos y consistentes', () => {
  const now = new Date(2026, 11, 15, 19, 30, 0);
  const demo = Store.createDemoState(now);

  assert.equal(demo.couple.partnerA, 'Sofía');
  assert.equal(demo.couple.partnerB, 'Mateo');
  assert.ok(demo.couple.startDate);
  assert.ok(demo.fights.length >= 6);

  const metrics = Stats.computeMetrics(demo, now);
  assert.equal(metrics.totalFights, demo.fights.length);
  assert.ok(metrics.resolvedCount >= 1);
  assert.ok(metrics.pendingCount >= 1);
  assert.ok(metrics.currentPeaceDays >= 0);
});

test('TreguaIdeas filtra por modo, lugar y búsqueda sin tildes, y da sugerencia contextual', () => {
  const all = Ideas.getAllIdeas();
  assert.ok(all.length >= 16);

  const calmOnly = Ideas.filterIdeas(all, { mode: 'calm' });
  const funOnly = Ideas.filterIdeas(all, { mode: 'fun' });
  assert.ok(calmOnly.length >= 6);
  assert.ok(funOnly.length >= 6);
  assert.ok(calmOnly.every((i) => i.mode === 'calm'));
  assert.ok(funOnly.every((i) => i.mode === 'fun'));

  const outdoor = Ideas.filterIdeas(all, { place: 'Afuera' });
  assert.ok(outdoor.length >= 3);
  assert.ok(outdoor.every((i) => i.place === 'Afuera'));

  // Accent-insensitive search
  const search = Ideas.filterIdeas(all, { query: 'musica' });
  assert.ok(search.length >= 1);

  // Contextual suggestion prioritizes calm when there is a pending fight
  const pendingState = {
    fights: [
      { id: 'f1', date: '2026-03-10T20:00', category: 'Comunicación', resolved: false }
    ]
  };
  const calmSuggestion = Ideas.getContextualSuggestion(pendingState);
  assert.equal(calmSuggestion.tone, 'calm');
  assert.equal(calmSuggestion.idea.mode, 'calm');

  // Contextual suggestion prioritizes fun when all fights are resolved
  const resolvedState = {
    fights: [
      { id: 'f1', date: '2026-03-10T20:00', category: 'Comunicación', resolved: true }
    ]
  };
  const funSuggestion = Ideas.getContextualSuggestion(resolvedState);
  assert.equal(funSuggestion.tone, 'fun');
  assert.equal(funSuggestion.idea.mode, 'fun');

  // Random pick avoids excluded ID when possible
  const randomPicked = Ideas.pickRandomIdea('calm', calmOnly[0].id, () => 0);
  assert.notEqual(randomPicked.id, calmOnly[0].id);

  // Quick pair returns both a calm recommendation and a fun activity
  const quickPending = Ideas.getQuickPairSuggestions(pendingState);
  assert.equal(quickPending.hasPending, true);
  assert.equal(quickPending.calmIdea.mode, 'calm');
  assert.equal(quickPending.funIdea.mode, 'fun');

  const quickCalm = Ideas.getQuickPairSuggestions(resolvedState);
  assert.equal(quickCalm.hasPending, false);
  assert.equal(quickCalm.calmIdea.mode, 'calm');
  assert.equal(quickCalm.funIdea.mode, 'fun');

  // Countdown formatting
  assert.equal(Ideas.formatCountdown(600), '10:00');
  assert.equal(Ideas.formatCountdown(65), '01:05');
  assert.equal(Ideas.formatCountdown(-5), '00:00');
});

test('Store.toggleCompletedIdea marca, desmarca y sanitiza actividades realizadas', () => {
  let state = Store.createDefaultState();
  assert.deepEqual(state.completedIdeas, []);

  const first = Store.toggleCompletedIdea(state, 'calm-pausa-20');
  assert.equal(first.completed, true);
  assert.deepEqual(first.state.completedIdeas, ['calm-pausa-20']);

  const second = Store.toggleCompletedIdea(first.state, 'calm-pausa-20');
  assert.equal(second.completed, false);
  assert.deepEqual(second.state.completedIdeas, []);

  const sanitized = Store.sanitizeState({
    completedIdeas: ['fun-noche-juegos', '', 123, 'fun-noche-juegos', '  calm-abrazo-20  ']
  });
  assert.deepEqual(sanitized.completedIdeas, ['fun-noche-juegos', 'calm-abrazo-20']);
});

