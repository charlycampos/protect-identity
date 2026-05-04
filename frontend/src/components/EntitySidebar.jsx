import useStore from '../store/useStore'

const CAT_COLORS = {
  NNA: '#3b82f6', PADRE: '#8b5cf6', MADRE: '#ec4899',
  TUTOR: '#f97316', DNI: '#eab308', DIREC: '#22c55e',
  UPE_CAR: '#06b6d4', OTRO: '#6b7280',
}

export default function EntitySidebar() {
  const equivalenceTable = useStore(s => s.equivalenceTable)
  const redactions = useStore(s => s.redactions)
  const goToReview = useStore(s => s.goToReview)

  const totalRedactions = redactions.length

  return (
    <div style={{
      width: 260,
      minWidth: 260,
      background: 'var(--surface)',
      borderLeft: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      height: 'calc(100vh - 53px)',
      position: 'sticky',
      top: 53,
    }}>
      {/* Header del sidebar */}
      <div style={{ padding: '16px 16px 12px', borderBottom: '1px solid var(--border)' }}>
        <p style={{ fontWeight: 600, fontSize: 13 }}>Elenco del expediente</p>
        <p style={{ color: 'var(--muted)', fontSize: 11, marginTop: 2 }}>
          {totalRedactions === 0
            ? 'Ninguna redacción aún'
            : `${totalRedactions} redacción${totalRedactions > 1 ? 'es' : ''} aplicada${totalRedactions > 1 ? 's' : ''}`}
        </p>
      </div>

      {/* Lista de entidades */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 12px' }}>
        {equivalenceTable.length === 0 ? (
          <div style={{
            textAlign: 'center', padding: '32px 16px',
            color: 'var(--muted)', fontSize: 12, lineHeight: 1.6,
          }}>
            <div style={{ fontSize: 28, marginBottom: 8 }}>🎭</div>
            <p>Aquí aparecerán las personas identificadas.</p>
            <p style={{ marginTop: 8 }}>
              Selecciona con el mouse las zonas con datos sensibles.
            </p>
          </div>
        ) : (
          equivalenceTable.map(ent => {
            const color = CAT_COLORS[ent.category] || '#6b7280'
            return (
              <div
                key={ent.alias}
                style={{
                  background: 'var(--surface2)',
                  border: `1px solid ${color}33`,
                  borderRadius: 8,
                  padding: '8px 10px',
                  marginBottom: 6,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{
                    width: 8, height: 8, borderRadius: '50%',
                    background: color, flexShrink: 0,
                  }} />
                  <div>
                    <p style={{ fontWeight: 600, fontSize: 12, color: color }}>
                      {ent.alias}
                    </p>
                    <p style={{ color: 'var(--muted)', fontSize: 10 }}>
                      {ent.category}
                    </p>
                  </div>
                </div>
                <span style={{
                  background: `${color}22`,
                  color: color,
                  borderRadius: 10,
                  padding: '2px 7px',
                  fontSize: 11, fontWeight: 600,
                }}>
                  ×{ent.occurrences}
                </span>
              </div>
            )
          })
        )}
      </div>

      {/* Botón de continuar */}
      <div style={{ padding: '12px 12px', borderTop: '1px solid var(--border)' }}>
        <button
          onClick={goToReview}
          disabled={totalRedactions === 0}
          style={{
            width: '100%',
            padding: '10px',
            background: totalRedactions > 0 ? 'var(--primary)' : 'var(--surface2)',
            color: totalRedactions > 0 ? '#fff' : 'var(--muted)',
            border: 'none',
            borderRadius: 8,
            fontWeight: 600,
            fontSize: 13,
            cursor: totalRedactions > 0 ? 'pointer' : 'not-allowed',
            transition: 'all 0.2s',
          }}
        >
          {totalRedactions === 0
            ? 'Aplica al menos una redacción'
            : '→ Ver revisión final'}
        </button>
        <p style={{ color: 'var(--muted)', fontSize: 10, textAlign: 'center', marginTop: 6 }}>
          Puedes seguir marcando en cualquier página antes de continuar.
        </p>
      </div>
    </div>
  )
}
