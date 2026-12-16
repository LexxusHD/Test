(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.TreguaStore = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const STORAGE_KEY = 'tregua_couple_tracker_v1';

  const CATEGORIES = [
    'Comunicación',
    'Tareas del hogar',
    'Dinero',
    'Tiempo juntos',
    'Celos',
    'Familia',
    'Tontería',
    'Otro'
  ];

  const INTENSITIES = ['leve', 'media', 'fuerte'];
  const PEACEMAKERS = ['a', 'b', 'both', ''];

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function toLocalDateInputValue(date) {
    const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function toLocalDateTimeInputValue(date) {
    const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  function isValidDateParts(year, month, day) {
    if (month < 1 || month > 12 || day < 1 || day > 31) return false;
    const probe = new Date(year, month - 1, day, 12, 0, 0, 0);
    return (
      probe.getFullYear() === year &&
      probe.getMonth() === month - 1 &&
      probe.getDate() === day
    );
  }

  function normalizeDateOnly(value) {
    if (typeof value !== 'string') return '';
    const trimmed = value.trim();
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (!match) return '';
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    return isValidDateParts(year, month, day) ? trimmed : '';
  }

  function normalizeDateTime(value, fallbackDate) {
    if (typeof value === 'string') {
      const trimmed = value.trim();
      const dtMatch = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(trimmed);
      if (dtMatch) {
        const year = Number(dtMatch[1]);
        const month = Number(dtMatch[2]);
        const day = Number(dtMatch[3]);
        const hours = Number(dtMatch[4]);
        const minutes = Number(dtMatch[5]);
        if (
          isValidDateParts(year, month, day) &&
          hours >= 0 &&
          hours <= 23 &&
          minutes >= 0 &&
          minutes <= 59
        ) {
          return `${dtMatch[1]}-${dtMatch[2]}-${dtMatch[3]}T${dtMatch[4]}:${dtMatch[5]}`;
        }
      }

      const dMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
      if (dMatch) {
        const year = Number(dMatch[1]);
        const month = Number(dMatch[2]);
        const day = Number(dMatch[3]);
        if (isValidDateParts(year, month, day)) {
          return `${trimmed}T12:00`;
        }
      }
    }

    return fallbackDate ? toLocalDateTimeInputValue(fallbackDate) : '';
  }

  function createDefaultState() {
    return {
      version: 1,
      couple: {
        partnerA: 'Persona 1',
        partnerB: 'Persona 2',
        startDate: ''
      },
      fights: [],
      completedIdeas: []
    };
  }

  function generateId() {
    return `fight_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function createFightEntry(input, now = new Date()) {
    const src = input && typeof input === 'object' ? input : {};
    const safeNow = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();

    const id = typeof src.id === 'string' && src.id.trim() ? src.id.trim() : generateId();
    const date = normalizeDateTime(src.date, safeNow);
    const title = typeof src.title === 'string' ? src.title.trim().slice(0, 200) : '';
    const category = CATEGORIES.includes(src.category) ? src.category : 'Otro';
    const intensity = INTENSITIES.includes(src.intensity) ? src.intensity : 'leve';
    const resolved = Boolean(src.resolved);
    const peacemaker = PEACEMAKERS.includes(src.peacemaker) ? src.peacemaker : '';
    const resolutionNote =
      typeof src.resolutionNote === 'string' ? src.resolutionNote.trim().slice(0, 600) : '';
    const createdAt =
      typeof src.createdAt === 'number' && Number.isFinite(src.createdAt) && src.createdAt > 0
        ? src.createdAt
        : safeNow.getTime();

    return {
      id,
      date,
      title,
      category,
      intensity,
      resolved,
      peacemaker,
      resolutionNote,
      createdAt
    };
  }

  function sanitizeCouple(rawCouple) {
    const defaults = createDefaultState().couple;
    if (!rawCouple || typeof rawCouple !== 'object' || Array.isArray(rawCouple)) {
      return defaults;
    }

    const partnerA =
      typeof rawCouple.partnerA === 'string' && rawCouple.partnerA.trim()
        ? rawCouple.partnerA.trim().slice(0, 40)
        : defaults.partnerA;
    const partnerB =
      typeof rawCouple.partnerB === 'string' && rawCouple.partnerB.trim()
        ? rawCouple.partnerB.trim().slice(0, 40)
        : defaults.partnerB;
    const startDate = normalizeDateOnly(rawCouple.startDate);

    return { partnerA, partnerB, startDate };
  }

  function sanitizeState(raw) {
    const base = createDefaultState();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return base;
    }

    const couple = sanitizeCouple(raw.couple);
    const fights = [];
    const seenIds = new Set();

    if (Array.isArray(raw.fights)) {
      for (let i = 0; i < raw.fights.length; i += 1) {
        const item = raw.fights[i];
        if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
        if (!normalizeDateTime(item.date, null)) continue;

        const normalized = createFightEntry(item);
        if (seenIds.has(normalized.id)) {
          normalized.id = `${normalized.id}_${i}`;
        }
        seenIds.add(normalized.id);
        fights.push(normalized);
      }
    }

    const completedIdeas = [];
    const seenIdeaIds = new Set();
    if (Array.isArray(raw.completedIdeas)) {
      for (let i = 0; i < raw.completedIdeas.length; i += 1) {
        const rawId = raw.completedIdeas[i];
        if (typeof rawId !== 'string') continue;
        const cleanId = rawId.trim().slice(0, 80);
        if (!cleanId || seenIdeaIds.has(cleanId)) continue;
        seenIdeaIds.add(cleanId);
        completedIdeas.push(cleanId);
      }
    }

    return {
      version: 1,
      couple,
      fights,
      completedIdeas
    };
  }

  function getDefaultStorage() {
    try {
      return typeof localStorage !== 'undefined' ? localStorage : null;
    } catch (_err) {
      return null;
    }
  }

  function loadState(storage) {
    const store = storage === undefined ? getDefaultStorage() : storage;
    if (!store || typeof store.getItem !== 'function') {
      return createDefaultState();
    }

    try {
      const raw = store.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      return sanitizeState(parsed);
    } catch (_err) {
      return createDefaultState();
    }
  }

  function saveState(state, storage) {
    const store = storage === undefined ? getDefaultStorage() : storage;
    if (!store || typeof store.setItem !== 'function') {
      return false;
    }

    try {
      const sanitized = sanitizeState(state);
      store.setItem(STORAGE_KEY, JSON.stringify(sanitized));
      return true;
    } catch (_err) {
      return false;
    }
  }

  function addFight(state, input, now = new Date()) {
    const current = sanitizeState(state);
    const entry = createFightEntry(input, now);
    const nextState = {
      ...current,
      fights: [entry, ...current.fights]
    };
    return { state: nextState, entry };
  }

  function updateFight(state, id, patch) {
    const current = sanitizeState(state);
    const index = current.fights.findIndex((f) => f.id === id);
    if (index === -1) {
      return { state: current, entry: null };
    }

    const existing = current.fights[index];
    const merged = {
      ...existing,
      ...(patch && typeof patch === 'object' ? patch : {}),
      id: existing.id,
      createdAt: existing.createdAt
    };

    const updated = createFightEntry(merged, new Date(existing.createdAt));
    const nextFights = current.fights.slice();
    nextFights[index] = updated;

    return {
      state: {
        ...current,
        fights: nextFights
      },
      entry: updated
    };
  }

  function deleteFight(state, id) {
    const current = sanitizeState(state);
    const index = current.fights.findIndex((f) => f.id === id);
    if (index === -1) {
      return { state: current, removed: null };
    }

    const removed = current.fights[index];
    const nextFights = current.fights.filter((f) => f.id !== id);

    return {
      state: {
        ...current,
        fights: nextFights
      },
      removed
    };
  }

  function updateCouple(state, couplePatch) {
    const current = sanitizeState(state);
    const merged = {
      ...current.couple,
      ...(couplePatch && typeof couplePatch === 'object' ? couplePatch : {})
    };
    return {
      ...current,
      couple: sanitizeCouple(merged)
    };
  }

  function toggleCompletedIdea(state, ideaId) {
    const current = sanitizeState(state);
    const cleanId = typeof ideaId === 'string' ? ideaId.trim().slice(0, 80) : '';
    if (!cleanId) {
      return { state: current, completed: false };
    }

    const exists = current.completedIdeas.includes(cleanId);
    const nextCompletedIdeas = exists
      ? current.completedIdeas.filter((id) => id !== cleanId)
      : [...current.completedIdeas, cleanId];

    return {
      state: {
        ...current,
        completedIdeas: nextCompletedIdeas
      },
      completed: !exists
    };
  }

  function createDemoState(now = new Date()) {
    const ref = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();

    function localPast(daysAgo, hour, minute) {
      const d = new Date(
        ref.getFullYear(),
        ref.getMonth(),
        ref.getDate() - daysAgo,
        hour,
        minute,
        0,
        0
      );
      return d;
    }

    const anniversary = new Date(ref.getFullYear(), ref.getMonth() - 18, ref.getDate());

    const samples = [
      {
        id: 'demo_fight_1',
        daysAgo: 3,
        hour: 21,
        minute: 15,
        title: 'Malentendido por planes del fin de semana sin avisar',
        category: 'Comunicación',
        intensity: 'media',
        resolved: false,
        peacemaker: '',
        resolutionNote: ''
      },
      {
        id: 'demo_fight_2',
        daysAgo: 16,
        hour: 19,
        minute: 40,
        title: 'Discusión por los platos acumulados en la cocina',
        category: 'Tareas del hogar',
        intensity: 'leve',
        resolved: true,
        peacemaker: 'both',
        resolutionNote: 'Acordamos turnarnos cada noche después de cenar.'
      },
      {
        id: 'demo_fight_3',
        daysAgo: 34,
        hour: 13,
        minute: 10,
        title: 'Desacuerdo con un gasto imprevisto de la tarjeta',
        category: 'Dinero',
        intensity: 'fuerte',
        resolved: true,
        peacemaker: 'a',
        resolutionNote: 'Revisamos juntos el presupuesto mensual y pusimos un límite para avisarnos.'
      },
      {
        id: 'demo_fight_4',
        daysAgo: 58,
        hour: 22,
        minute: 5,
        title: 'Reclamo por usar el celular durante la cena',
        category: 'Tiempo juntos',
        intensity: 'leve',
        resolved: true,
        peacemaker: 'b',
        resolutionNote: 'Dejamos los teléfonos en modo silencio al sentarnos a comer.'
      },
      {
        id: 'demo_fight_5',
        daysAgo: 83,
        hour: 17,
        minute: 30,
        title: 'Tensión por comentario en reunión familiar del domingo',
        category: 'Familia',
        intensity: 'media',
        resolved: true,
        peacemaker: 'both',
        resolutionNote: 'Hablamos con calma de nuestros límites y nos apoyamos mutuamente.'
      },
      {
        id: 'demo_fight_6',
        daysAgo: 112,
        hour: 20,
        minute: 50,
        title: 'Berrinche rápido por elegir qué película ver',
        category: 'Tontería',
        intensity: 'leve',
        resolved: true,
        peacemaker: 'a',
        resolutionNote: 'Terminamos riéndonos y lanzando una moneda al aire.'
      }
    ];

    const fights = samples.map((item) => {
      const dt = localPast(item.daysAgo, item.hour, item.minute);
      return createFightEntry(
        {
          id: item.id,
          date: toLocalDateTimeInputValue(dt),
          title: item.title,
          category: item.category,
          intensity: item.intensity,
          resolved: item.resolved,
          peacemaker: item.peacemaker,
          resolutionNote: item.resolutionNote,
          createdAt: dt.getTime()
        },
        dt
      );
    });

    return {
      version: 1,
      couple: {
        partnerA: 'Sofía',
        partnerB: 'Mateo',
        startDate: toLocalDateInputValue(anniversary)
      },
      fights,
      completedIdeas: ['calm-pausa-20', 'fun-paseo-sin-pantalla']
    };
  }

  return {
    STORAGE_KEY,
    CATEGORIES,
    INTENSITIES,
    toLocalDateInputValue,
    toLocalDateTimeInputValue,
    createDefaultState,
    generateId,
    createFightEntry,
    sanitizeState,
    loadState,
    saveState,
    addFight,
    updateFight,
    deleteFight,
    updateCouple,
    toggleCompletedIdea,
    createDemoState
  };
});
