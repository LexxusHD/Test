(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.TreguaIdeas = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const MODES = {
    calm: 'Calmar la situación',
    fun: 'Pasar un buen rato'
  };

  const PLACES = ['En casa', 'Afuera', 'Cualquier lugar'];

  const IDEAS = [
    // --- Calmar la situación ---
    {
      id: 'calm-pausa-20',
      mode: 'calm',
      title: 'Pausa pactada de 20 minutos',
      duration: '20 min',
      place: 'Cualquier lugar',
      relatedCategories: ['Comunicación', 'Celos', 'Familia', 'Otro'],
      summary:
        'Cuando el pulso sube, discutir suele empeorar las cosas. Acuerden separarse un momento para bajar la tensión y volver a hablar más tranquilos.',
      tip: 'Antes de pausar digan: "Quiero resolver esto contigo, tomemos 20 minutos y volvemos". Usa el temporizador de arriba.'
    },
    {
      id: 'calm-turno-escucha',
      mode: 'calm',
      title: 'Regla de los 3 minutos por turno',
      duration: '10 min',
      place: 'En casa',
      relatedCategories: ['Comunicación', 'Dinero', 'Tareas del hogar'],
      summary:
        'Una persona habla durante 3 minutos sin interrupciones mientras la otra solo escucha y resume lo que entendió; luego cambian de rol.',
      tip: 'Hablen desde "yo sentí..." en lugar de "tú siempre..." para evitar poner al otro a la defensiva.'
    },
    {
      id: 'calm-caminata-lado',
      mode: 'calm',
      title: 'Caminar uno al lado del otro',
      duration: '15–20 min',
      place: 'Afuera',
      relatedCategories: ['Comunicación', 'Tiempo juntos', 'Celos'],
      summary:
        'Salir a caminar mirando hacia adelante reduce la presión de mirarse frente a frente y ayuda a destrabar conversaciones difíciles.',
      tip: 'Empiecen los primeros 5 minutos en silencio respirando aire fresco antes de retomar el tema.'
    },
    {
      id: 'calm-abrazo-20',
      mode: 'calm',
      title: 'Abrazo silencioso de 20 segundos',
      duration: '5 min',
      place: 'Cualquier lugar',
      relatedCategories: ['Tontería', 'Tiempo juntos', 'Celos'],
      summary:
        'Un abrazo sostenido sin hablar ayuda a regular el sistema nervioso y recuerda que siguen estando en el mismo equipo.',
      tip: 'No hace falta que ya estén de acuerdo en todo; basta con acordar una tregua física breve.'
    },
    {
      id: 'calm-escribir-nota',
      mode: 'calm',
      title: 'Escribir en papel lo que sienten',
      duration: '10 min',
      place: 'En casa',
      relatedCategories: ['Comunicación', 'Familia', 'Dinero'],
      summary:
        'Cuando las palabras salen impulsivas, anotar en 3 líneas qué te dolió y qué necesitas ordena las ideas y baja el tono.',
      tip: 'Intercambien las notas y léanlas en silencio antes de responder.'
    },
    {
      id: 'calm-cambio-escenario',
      mode: 'calm',
      title: 'Cambiar de habitación y tomar algo tibio',
      duration: '10 min',
      place: 'En casa',
      relatedCategories: ['Tareas del hogar', 'Tontería', 'Otro'],
      summary:
        'Preparar un té, café o vaso de agua y sentarse en otro lugar rompe la inercia del momento tenso y reinicia el ambiente.',
      tip: 'Ofrecer una bebida al otro funciona como un pequeño gesto de cuidado sin necesidad de grandes discursos.'
    },
    {
      id: 'calm-que-necesito',
      mode: 'calm',
      title: 'Definir un acuerdo concreto y pequeño',
      duration: '15 min',
      place: 'Cualquier lugar',
      relatedCategories: ['Tareas del hogar', 'Dinero', 'Tiempo juntos'],
      summary:
        'En lugar de repasar quién tuvo la culpa, enfóquense en una sola cosa práctica que ambos puedan probar esta semana.',
      tip: 'Anótenlo luego en la nota de reconciliación de la bitácora para no olvidarlo.'
    },
    {
      id: 'calm-humor-suave',
      mode: 'calm',
      title: 'Ponerle nombre a la discusión',
      duration: '5 min',
      place: 'Cualquier lugar',
      relatedCategories: ['Tontería', 'Comunicación', 'Otro'],
      summary:
        'En peleas menores, bautizar el malentendido con un título gracioso o neutro ayuda a ver el problema como algo externo a ustedes.',
      tip: 'Pregúntense: "¿Esto nos va a importar dentro de dos semanas?".'
    },

    // --- Pasar un buen rato ---
    {
      id: 'fun-cocinar-receta',
      mode: 'fun',
      title: 'Cocinar juntos una receta nueva',
      duration: '45–60 min',
      place: 'En casa',
      relatedCategories: ['Tareas del hogar', 'Tiempo juntos'],
      summary:
        'Elegir un plato sencillo que nunca hayan preparado, repartirse pasos y poner música convierte una rutina en una cita.',
      tip: 'Pueden dividir roles: uno corta y prepara ingredientes, el otro cocina y elige la música.'
    },
    {
      id: 'fun-paseo-sin-pantalla',
      mode: 'fun',
      title: 'Paseo sin celulares',
      duration: '30–45 min',
      place: 'Afuera',
      relatedCategories: ['Tiempo juntos', 'Comunicación'],
      summary:
        'Salir a caminar por un parque o barrio cercano dejando los teléfonos en silencio devuelve la atención plena al otro.',
      tip: 'Hagan una parada improvisada por un helado, café o panadería local.'
    },
    {
      id: 'fun-noche-juegos',
      mode: 'fun',
      title: 'Noche de juegos de mesa o cartas',
      duration: '45 min',
      place: 'En casa',
      relatedCategories: ['Tontería', 'Tiempo juntos'],
      summary:
        'Competir en algo ligero y reírse juntos recarga la complicidad sin necesidad de gastar dinero ni salir de casa.',
      tip: 'El que pierda prepara el desayuno o elige la película del fin de semana.'
    },
    {
      id: 'fun-preguntas-curiosas',
      mode: 'fun',
      title: 'Charla de 5 preguntas curiosas',
      duration: '20 min',
      place: 'Cualquier lugar',
      relatedCategories: ['Comunicación', 'Celos', 'Familia'],
      summary:
        'Salir de los temas logísticos del día a día haciéndose preguntas sobre recuerdos favoritos, sueños o cosas pendientes por probar.',
      tip: 'Ejemplo: "¿Cuál fue un momento reciente en el que te sentiste muy apoyado/a por mí?".'
    },
    {
      id: 'fun-playlist-historia',
      mode: 'fun',
      title: 'Armar una playlist de ustedes dos',
      duration: '30 min',
      place: 'En casa',
      relatedCategories: ['Tiempo juntos', 'Otro'],
      summary:
        'Turnarse para agregar canciones que les recuerden etapas bonitas, viajes o chistes internos y escucharlas mientras conversan.',
      tip: 'Cada quien agrega 5 canciones explicando por qué eligió cada una.'
    },
    {
      id: 'fun-picnic-casa',
      mode: 'fun',
      title: 'Picnic improvisado en la sala o balcón',
      duration: '40 min',
      place: 'En casa',
      relatedCategories: ['Dinero', 'Tiempo juntos'],
      summary:
        'Cambiar la mesa habitual por una manta, snacks sencillos y luz cálida transforma una noche normal en un plan distinto y económico.',
      tip: 'Eviten hablar de pendientes del trabajo o cuentas durante ese rato.'
    },
    {
      id: 'fun-cita-turistas',
      mode: 'fun',
      title: 'Ser turistas en su propia ciudad',
      duration: '1–2 horas',
      place: 'Afuera',
      relatedCategories: ['Tiempo juntos', 'Otro'],
      summary:
        'Visitar una plaza, museo gratuito, mirador o cafetería que nunca hayan probado y sacarse un par de fotos juntos.',
      tip: 'Fijen un presupuesto pequeño de antemano para disfrutar sin estrés por el dinero.'
    },
    {
      id: 'fun-plan-sorpresa',
      mode: 'fun',
      title: 'Micro-cita sorpresa por turnos',
      duration: '30–60 min',
      place: 'Afuera',
      relatedCategories: ['Dinero', 'Tiempo juntos', 'Celos'],
      summary:
        'Una semana planea uno y la siguiente el otro: algo sencillo como ver el atardecer, probar un postre o caminar por un lugar nuevo.',
      tip: 'Lo importante es quitarle la carga de decidir siempre a la misma persona.'
    }
  ];

  function normalizeText(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function getAllIdeas() {
    return IDEAS.slice();
  }

  function filterIdeas(ideas, options = {}) {
    const list = Array.isArray(ideas) ? ideas : IDEAS;
    const mode = options.mode && options.mode !== 'all' ? options.mode : 'all';
    const place = options.place && options.place !== 'all' ? options.place : 'all';
    const query = normalizeText(options.query || '');

    return list.filter((item) => {
      if (mode !== 'all' && item.mode !== mode) return false;
      if (place !== 'all' && item.place !== place) return false;
      if (query) {
        const haystack = normalizeText(
          `${item.title} ${item.summary} ${item.tip} ${item.place} ${(item.relatedCategories || []).join(' ')}`
        );
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }

  function pickRandomIdea(mode = 'all', excludeId = '', rng = Math.random) {
    const pool = filterIdeas(IDEAS, { mode });
    if (pool.length === 0) return null;
    const candidates = pool.length > 1 && excludeId ? pool.filter((i) => i.id !== excludeId) : pool;
    const list = candidates.length > 0 ? candidates : pool;
    const randomFn = typeof rng === 'function' ? rng : Math.random;
    const idx = Math.floor(randomFn() * list.length) % list.length;
    return list[Math.max(0, idx)];
  }

  function getContextualSuggestion(state, excludeId = '') {
    const fights = state && Array.isArray(state.fights) ? state.fights : [];
    const pendingFights = fights
      .filter((f) => !f.resolved)
      .slice()
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

    if (pendingFights.length > 0) {
      const latestPending = pendingFights[0];
      const calmPool = filterIdeas(IDEAS, { mode: 'calm' });
      const matching = calmPool.filter(
        (item) =>
          item.id !== excludeId &&
          Array.isArray(item.relatedCategories) &&
          item.relatedCategories.includes(latestPending.category)
      );
      const fallback = calmPool.filter((item) => item.id !== excludeId);
      const idea = matching[0] || fallback[0] || calmPool[0];
      const countText =
        pendingFights.length === 1
          ? 'Tienen 1 episodio pendiente por resolver'
          : `Tienen ${pendingFights.length} episodios pendientes por resolver`;

      return {
        idea,
        tone: 'calm',
        reason: `${countText}. Esta recomendación puede ayudar a bajar la tensión.`
      };
    }

    const funPool = filterIdeas(IDEAS, { mode: 'fun' });
    const candidates = funPool.filter((item) => item.id !== excludeId);
    const idea = candidates[0] || funPool[0];

    if (fights.length === 0) {
      return {
        idea,
        tone: 'fun',
        reason: 'Todo está en calma. Un buen momento para compartir una actividad juntos.'
      };
    }

    return {
      idea,
      tone: 'fun',
      reason: 'Todas sus peleas están reconciliadas. Ideal para celebrar y pasar un buen rato.'
    };
  }

  function getQuickPairSuggestions(state, excludeCalmId = '', excludeFunId = '') {
    const fights = state && Array.isArray(state.fights) ? state.fights : [];
    const pendingFights = fights
      .filter((f) => !f.resolved)
      .slice()
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

    const latestFight =
      pendingFights[0] ||
      fights
        .slice()
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))[0] ||
      null;

    const calmPool = filterIdeas(IDEAS, { mode: 'calm' });
    const funPool = filterIdeas(IDEAS, { mode: 'fun' });

    const matchCategory = latestFight && latestFight.category ? latestFight.category : '';

    const calmMatching = calmPool.filter(
      (i) =>
        i.id !== excludeCalmId &&
        matchCategory &&
        Array.isArray(i.relatedCategories) &&
        i.relatedCategories.includes(matchCategory)
    );
    const calmFallback = calmPool.filter((i) => i.id !== excludeCalmId);
    const calmIdea = calmMatching[0] || calmFallback[0] || calmPool[0];

    const funMatching = funPool.filter(
      (i) =>
        i.id !== excludeFunId &&
        matchCategory &&
        Array.isArray(i.relatedCategories) &&
        i.relatedCategories.includes(matchCategory)
    );
    const funFallback = funPool.filter((i) => i.id !== excludeFunId);
    const funIdea = funMatching[0] || funFallback[0] || funPool[0];

    const hasPending = pendingFights.length > 0;
    const reason = hasPending
      ? pendingFights.length === 1
        ? 'Tienen 1 pelea pendiente: aquí tienen un paso para calmarse y un plan para reconectar.'
        : `Tienen ${pendingFights.length} peleas pendientes: empiecen bajando la tensión y luego compartan un buen momento.`
      : 'Todo está en calma: les dejamos un consejo preventivo y una actividad para disfrutar juntos.';

    return {
      calmIdea,
      funIdea,
      hasPending,
      pendingCount: pendingFights.length,
      reason
    };
  }

  function formatCountdown(totalSeconds) {
    const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  return {
    MODES,
    PLACES,
    IDEAS,
    getAllIdeas,
    filterIdeas,
    pickRandomIdea,
    getContextualSuggestion,
    getQuickPairSuggestions,
    formatCountdown
  };
});
