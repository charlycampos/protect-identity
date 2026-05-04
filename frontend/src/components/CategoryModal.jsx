import { useState } from 'react'
import useStore from '../store/useStore'

const CATEGORIES = [
  { id: 'NNA',     label: 'NNA',       color: '#3b82f6', desc: 'Niño, Niña o Adolescente' },
  { id: 'PADRE',   label: 'PADRE',     color: '#8b5cf6', desc: 'Padre' },
  { id: 'MADRE',   label: 'MADRE',     color: '#ec4899', desc: 'Madre' },
  { id: 'TUTOR',   label: 'TUTOR',     color: '#f97316', desc: 'Tutor o Apoderado' },
  { id: 'DNI',     label: 'DNI',       color: '#eab308', desc: 'Número de DNI o CUI' },
  { id: 'DIREC',   label: 'DIRECCIÓN', color: '#22c55e', desc: 'Domicilio o dirección' },
  { id: 'UPE_CAR', label: 'UPE/CAR',  color: '#06b6d4', desc: 'Nombre de UPE o CAR' },
  { id: 'OTRO',    label: 'OTRO',      color: '#6b7280', desc: 'Otro dato sensible' },
]

export default function CategoryModal({ onConfirm, onCancel, zoneCount = 1, fromHighlight = false }) {
  const equivalenceTable = useStore(s => s.equivalenceTable)

  // Paso 1: seleccionar categoría
  // Paso 2: preguntar si continúa en otra línea
  const [step, setStep] = useState(1)
  const [selectedAlias, setSelectedAlias] = useState(null)
  const [selectedCategory, setSelectedCategory] = useState(null)

  const handleSelect = (category, existingAlias) => {
    setSelectedCategory(category)
    setSelectedAlias(existingAlias) // null si es nuevo
    setStep(2)
  }

  const handleFinish = (continueMultiLine) => {
    // onConfirm(category, existingAlias, continueMultiLine)
    onConfirm(selectedCategory, selectedAlias, continueMultiLine)
  }

  return (
    <div
      onClick={onCancel}
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: 'rgba(0,0,0,0.65)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 14,
          padding: 24,
          width: 420,
          maxHeight: '80vh',
          overflowY: 'auto',
        }}
      >

        {/* ── PASO 1: elegir categoría ── */}
        {step === 1 && (
          <>
            <h3 style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>
              ¿Qué dato estás cubriendo?
            </h3>

            {/* Aviso de múltiples líneas detectadas por el plumón */}
            {zoneCount > 1 && (
              <div style={{
                background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.4)',
                borderRadius: 8, padding: '7px 10px', marginBottom: 10,
                display: 'flex', alignItems: 'center', gap: 7,
              }}>
                <span style={{ fontSize: 14 }}>🖊</span>
                <span style={{ fontSize: 12, color: '#fbbf24', fontWeight: 600 }}>
                  Se detectaron {zoneCount} líneas — todas quedarán con el mismo alias.
                </span>
              </div>
            )}

            <p style={{ color: 'var(--muted)', fontSize: 12, marginBottom: 16 }}>
              Selecciona la categoría para asignar el alias automáticamente.
            </p>

            <p style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>
              Nueva persona / dato
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 20 }}>
              {CATEGORIES.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => handleSelect(cat.id, null)}
                  style={{
                    background: 'var(--surface2)',
                    border: `1px solid ${cat.color}33`,
                    borderRadius: 8,
                    padding: '8px 10px',
                    textAlign: 'left',
                    color: 'var(--text)',
                    transition: 'all 0.15s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = `${cat.color}22`}
                  onMouseLeave={e => e.currentTarget.style.background = 'var(--surface2)'}
                >
                  <span style={{
                    display: 'inline-block', width: 8, height: 8,
                    borderRadius: '50%', background: cat.color, marginRight: 6,
                  }} />
                  <span style={{ fontWeight: 600, fontSize: 12 }}>{cat.label}</span>
                  <br />
                  <span style={{ color: 'var(--muted)', fontSize: 11 }}>{cat.desc}</span>
                </button>
              ))}
            </div>

            {equivalenceTable.length > 0 && (
              <>
                <div style={{ height: 1, background: 'var(--border)', marginBottom: 14 }} />
                <p style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>
                  Ya registradas — reusar
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
                  {equivalenceTable.map(ent => {
                    const cat = CATEGORIES.find(c => c.id === ent.category)
                    return (
                      <button
                        key={ent.alias}
                        onClick={() => handleSelect(ent.category, ent.alias)}
                        style={{
                          background: 'var(--surface2)',
                          border: `1px solid ${cat?.color || '#6b7280'}55`,
                          borderRadius: 6,
                          padding: '4px 10px',
                          color: cat?.color || 'var(--muted)',
                          fontSize: 12, fontWeight: 600,
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = `${cat?.color || '#6b7280'}22`}
                        onMouseLeave={e => e.currentTarget.style.background = 'var(--surface2)'}
                      >
                        {ent.alias}
                        <span style={{ color: 'var(--muted)', fontWeight: 400, fontSize: 11, marginLeft: 4 }}>
                          ×{ent.occurrences}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </>
            )}

            <button
              onClick={onCancel}
              style={{
                width: '100%', padding: '8px',
                background: 'none', border: '1px solid var(--border)',
                borderRadius: 8, color: 'var(--muted)', fontSize: 13,
              }}
            >
              Cancelar — trazar de nuevo
            </button>
          </>
        )}

        {/* ── PASO 2: ¿continúa en otra línea? ── */}
        {step === 2 && (() => {
          const cat = CATEGORIES.find(c => c.id === selectedCategory)
          const color = cat?.color || '#6b7280'
          // El alias que se mostrará (lo calculamos previamente en onConfirm)
          // Solo mostramos la categoría para el preview
          return (
            <>
              {/* Confirmación visual */}
              <div style={{
                background: `${color}15`,
                border: `1px solid ${color}44`,
                borderRadius: 10,
                padding: '12px 14px',
                marginBottom: 20,
                display: 'flex', alignItems: 'center', gap: 10,
              }}>
                <span style={{ fontSize: 20 }}>✅</span>
                <div>
                  <p style={{ fontWeight: 700, fontSize: 13, color }}>
                    {selectedAlias || `Nueva entrada: ${cat?.label}`}
                  </p>
                  <p style={{ color: 'var(--muted)', fontSize: 11, marginTop: 2 }}>
                    Zona marcada correctamente
                  </p>
                </div>
              </div>

              {/* Si viene del plumón con múltiples zonas ya cubiertas → solo confirmar */}
              {fromHighlight && zoneCount > 1 ? (
                <button
                  onClick={() => handleFinish(false)}
                  style={{
                    width: '100%', padding: '10px 14px',
                    background: `${color}22`, border: `1px solid ${color}66`,
                    borderRadius: 8, color, fontWeight: 600, fontSize: 13,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  }}
                >
                  <span>✓</span>
                  <span>Confirmar — {zoneCount} zonas cubiertas</span>
                </button>
              ) : (
                <>
                  {/* Pregunta multi-línea — solo para rectángulo o plumón de 1 línea */}
                  <p style={{ fontWeight: 600, fontSize: 14, marginBottom: 6 }}>
                    ¿El dato continúa en otra línea?
                  </p>
                  <p style={{ color: 'var(--muted)', fontSize: 12, marginBottom: 16, lineHeight: 1.5 }}>
                    Si el nombre está partido en dos o más líneas,
                    puedes marcar la siguiente zona con el mismo alias.
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <button
                      onClick={() => handleFinish(true)}
                      style={{
                        padding: '10px 14px', background: `${color}22`,
                        border: `1px solid ${color}66`, borderRadius: 8,
                        color, fontWeight: 600, fontSize: 13, textAlign: 'left',
                        display: 'flex', alignItems: 'center', gap: 8,
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = `${color}33`}
                      onMouseLeave={e => e.currentTarget.style.background = `${color}22`}
                    >
                      <span style={{ fontSize: 16 }}>↵</span>
                      <span>Sí — marcar la siguiente línea</span>
                    </button>
                    <button
                      onClick={() => handleFinish(false)}
                      style={{
                        padding: '10px 14px', background: 'var(--surface2)',
                        border: '1px solid var(--border)', borderRadius: 8,
                        color: 'var(--text)', fontWeight: 500, fontSize: 13, textAlign: 'left',
                        display: 'flex', alignItems: 'center', gap: 8,
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = '#334155'}
                      onMouseLeave={e => e.currentTarget.style.background = 'var(--surface2)'}
                    >
                      <span style={{ fontSize: 16 }}>✓</span>
                      <span>No — el dato está completo</span>
                    </button>
                  </div>
                </>
              )}
            </>
          )
        })()}
      </div>
    </div>
  )
}
