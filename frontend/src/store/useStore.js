import { create } from 'zustand'

const useStore = create((set, get) => ({
  // ─── Sesión ───────────────────────────────────────────────
  sessionId: null,

  // ─── Páginas del PDF ──────────────────────────────────────
  // [{page, width, height, image(b64)}]
  pages: [],
  currentPageIndex: 0,

  // ─── Redacciones aplicadas ────────────────────────────────
  // [{pageIndex, x, y, width, height, label, dx, dy, dw, dh}]
  // x/y/width/height: coords en píxeles reales (para el backend)
  // dx/dy/dw/dh: coords en display (para renderizar en Konva)
  redactions: [],

  // ─── Elenco de entidades ──────────────────────────────────
  // Contadores por categoría: { NNA: 2, PADRE: 1, ... }
  entityCounts: {},

  // Tabla de equivalencias: [{alias, category, occurrences}]
  equivalenceTable: [],

  // ─── Modo multi-línea ─────────────────────────────────────
  // Cuando está activo, el siguiente rectángulo se asigna
  // automáticamente a este alias sin mostrar el modal.
  multiLineAlias: null,   // ej: '[NNA-01]'
  multiLineCategory: null, // ej: 'NNA'

  // ─── Pantalla activa ──────────────────────────────────────
  screen: 'upload', // 'upload' | 'annotate' | 'review'

  // ─── Acciones ─────────────────────────────────────────────

  /** Carga páginas del PDF y avanza a la pantalla de anotación */
  loadPages: (sessionId, pages) => set({
    sessionId,
    pages,
    currentPageIndex: 0,
    redactions: [],
    entityCounts: {},
    equivalenceTable: [],
    screen: 'annotate',
  }),

  setCurrentPage: (index) => set({ currentPageIndex: index }),

  /**
   * Crea un nuevo alias para una categoría dada.
   * Devuelve el alias generado (ej: "[NNA-01]").
   */
  createAlias: (category) => {
    const state = get()
    const count = (state.entityCounts[category] || 0) + 1
    const alias = `[${category}-${String(count).padStart(2, '0')}]`

    set(s => ({
      entityCounts: { ...s.entityCounts, [category]: count },
      equivalenceTable: [
        ...s.equivalenceTable,
        { alias, category, occurrences: 1 },
      ],
    }))

    return alias
  },

  /** Incrementa el contador de ocurrencias de un alias ya existente */
  incrementAlias: (alias) => set(s => ({
    equivalenceTable: s.equivalenceTable.map(e =>
      e.alias === alias ? { ...e, occurrences: e.occurrences + 1 } : e
    ),
  })),

  /** Agrega una redacción confirmada */
  addRedaction: (redaction) => set(s => ({
    redactions: [...s.redactions, redaction],
  })),

  /** Elimina la última redacción de la página actual (deshacer) */
  undoLastRedaction: () => set(s => {
    const pageRedactions = s.redactions.filter(
      r => r.pageIndex === s.currentPageIndex
    )
    if (pageRedactions.length === 0) return s

    const lastRed = pageRedactions[pageRedactions.length - 1]
    const newRedactions = [...s.redactions]
    // Eliminar la última ocurrencia
    const lastIdx = newRedactions.map(r => r === lastRed).lastIndexOf(true)
    newRedactions.splice(lastIdx, 1)

    // Reducir ocurrencia en tabla de equivalencias
    const newTable = s.equivalenceTable.map(e =>
      e.alias === lastRed.label
        ? { ...e, occurrences: Math.max(0, e.occurrences - 1) }
        : e
    ).filter(e => e.occurrences > 0)

    // Reducir contador si era la única ocurrencia de ese alias
    const remaining = newRedactions.filter(r => r.label === lastRed.label)
    let newCounts = { ...s.entityCounts }
    if (remaining.length === 0) {
      const cat = lastRed.label.match(/\[([A-Z_/]+)-\d+\]/)?.[1]
      if (cat && newCounts[cat]) newCounts[cat] = newCounts[cat] - 1
    }

    return { redactions: newRedactions, equivalenceTable: newTable, entityCounts: newCounts }
  }),

  /** Activa el modo multi-línea para un alias ya creado */
  setMultiLine: (alias, category) => set({
    multiLineAlias: alias,
    multiLineCategory: category,
  }),

  /** Cancela el modo multi-línea */
  clearMultiLine: () => set({
    multiLineAlias: null,
    multiLineCategory: null,
  }),

  goToReview: () => set({ screen: 'review' }),
  goToAnnotate: () => set({ screen: 'annotate' }),

  reset: () => set({
    sessionId: null,
    pages: [],
    currentPageIndex: 0,
    redactions: [],
    entityCounts: {},
    equivalenceTable: [],
    multiLineAlias: null,
    multiLineCategory: null,
    screen: 'upload',
  }),
}))

export default useStore
