import { useState } from 'react'
import axios from 'axios'
import useStore from '../store/useStore'

const CAT_COLORS = {
  NNA: '#3b82f6', PADRE: '#8b5cf6', MADRE: '#ec4899',
  TUTOR: '#f97316', DNI: '#eab308', DIREC: '#22c55e',
  UPE_CAR: '#06b6d4', OTRO: '#6b7280',
}

export default function FinalReview() {
  const sessionId = useStore(s => s.sessionId)
  const pages = useStore(s => s.pages)
  const redactions = useStore(s => s.redactions)
  const equivalenceTable = useStore(s => s.equivalenceTable)
  const goToAnnotate = useStore(s => s.goToAnnotate)
  const reset = useStore(s => s.reset)

  const [selectedPage, setSelectedPage] = useState(0)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState(null)
  const [done, setDone] = useState(false)

  const handleExport = async () => {
    setExporting(true)
    setExportError(null)
    try {
      const res = await axios.post('http://localhost:8000/export', {
        session_id: sessionId,
        redactions,
        equivalence_table: equivalenceTable,
      })

      // Descargar el ZIP
      const link = document.createElement('a')
      link.href = `data:application/zip;base64,${res.data.zip}`
      link.download = res.data.filename || 'expediente_anonimizado.zip'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      setDone(true)
    } catch (err) {
      setExportError(
        err.response?.data?.detail ||
        'Error al exportar. Verifica que el backend sigue activo.'
      )
    } finally {
      setExporting(false)
    }
  }

  const selectedPageData = pages[selectedPage]
  const pageRedactions = redactions.filter(r => r.pageIndex === selectedPage)

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 53px)', overflow: 'hidden' }}>

      {/* ── Panel izquierdo: galería de páginas ── */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}>
        {/* Toolbar */}
        <div style={{
          height: 48, background: 'var(--surface)',
          borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center',
          padding: '0 16px', gap: 10, flexShrink: 0,
        }}>
          <button
            onClick={goToAnnotate}
            style={{
              padding: '5px 12px', background: 'var(--surface2)',
              border: '1px solid var(--border)', borderRadius: 6,
              color: 'var(--muted)', fontSize: 12,
            }}
          >
            ← Volver a anotar
          </button>
          <span style={{ color: 'var(--muted)', fontSize: 12 }}>
            {redactions.length} redacciones en {pages.length} página{pages.length > 1 ? 's' : ''}
          </span>
        </div>

        <div style={{ flex: 1, display: 'flex', gap: 0, overflow: 'hidden' }}>
          {/* Miniaturas verticales */}
          <div style={{
            width: 110, background: 'var(--surface)',
            borderRight: '1px solid var(--border)',
            overflowY: 'auto', padding: '10px 8px',
            display: 'flex', flexDirection: 'column', gap: 8,
          }}>
            {pages.map((page, i) => {
              const reds = redactions.filter(r => r.pageIndex === i)
              return (
                <div
                  key={i}
                  onClick={() => setSelectedPage(i)}
                  style={{
                    cursor: 'pointer',
                    border: `2px solid ${i === selectedPage ? 'var(--primary)' : 'transparent'}`,
                    borderRadius: 6, overflow: 'hidden',
                    position: 'relative',
                  }}
                >
                  <div style={{ position: 'relative', width: '100%' }}>
                    <img
                      src={`data:image/png;base64,${page.image}`}
                      style={{ width: '100%', display: 'block' }}
                      alt={`Página ${i + 1}`}
                    />
                    {/* Overlay de redacciones */}
                    {reds.map((red, j) => (
                      <div key={j} style={{
                        position: 'absolute',
                        left: `${(red.x / page.width) * 100}%`,
                        top: `${(red.y / page.height) * 100}%`,
                        width: `${(red.width / page.width) * 100}%`,
                        height: `${(red.height / page.height) * 100}%`,
                        background: '#141414',
                        border: `1px solid ${CAT_COLORS[red.category] || '#6b7280'}`,
                      }} />
                    ))}
                  </div>
                  <div style={{
                    background: 'var(--surface)',
                    padding: '2px 4px',
                    fontSize: 10, color: 'var(--muted)',
                    display: 'flex', justifyContent: 'space-between',
                  }}>
                    <span>Pág {i + 1}</span>
                    {reds.length > 0 && (
                      <span style={{ color: 'var(--amber)' }}>■ {reds.length}</span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Vista de la página seleccionada */}
          <div style={{
            flex: 1, overflowY: 'auto', overflowX: 'hidden',
            background: '#0a1120', padding: 20,
            display: 'flex', justifyContent: 'center',
          }}>
            {selectedPageData && (
              <div style={{
                position: 'relative',
                maxWidth: 700,
                width: '100%',
                boxShadow: '0 4px 32px rgba(0,0,0,0.6)',
              }}>
                <img
                  src={`data:image/png;base64,${selectedPageData.image}`}
                  style={{ width: '100%', display: 'block' }}
                  alt={`Página ${selectedPage + 1}`}
                />
                {pageRedactions.map((red, i) => (
                  <div key={i} style={{
                    position: 'absolute',
                    left: `${(red.x / selectedPageData.width) * 100}%`,
                    top: `${(red.y / selectedPageData.height) * 100}%`,
                    width: `${(red.width / selectedPageData.width) * 100}%`,
                    height: `${(red.height / selectedPageData.height) * 100}%`,
                    background: '#141414',
                    border: `1.5px solid ${CAT_COLORS[red.category] || '#6b7280'}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    overflow: 'hidden',
                  }}>
                    <span style={{
                      color: CAT_COLORS[red.category] || '#6b7280',
                      fontSize: '0.6em', fontWeight: 700,
                      whiteSpace: 'nowrap', overflow: 'hidden',
                      textOverflow: 'ellipsis', padding: '0 2px',
                    }}>
                      {red.label}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Panel derecho: tabla + export ── */}
      <div style={{
        width: 280, background: 'var(--surface)',
        borderLeft: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column',
        height: '100%',
      }}>
        <div style={{ padding: '16px 16px 12px', borderBottom: '1px solid var(--border)' }}>
          <p style={{ fontWeight: 700, fontSize: 14 }}>Tabla de equivalencias</p>
          <p style={{ color: 'var(--muted)', fontSize: 11, marginTop: 2 }}>
            {equivalenceTable.length} alias · {redactions.length} redacciones totales
          </p>
        </div>

        {/* Tabla */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '10px 12px' }}>
          {equivalenceTable.length === 0 ? (
            <p style={{ color: 'var(--muted)', fontSize: 12, textAlign: 'center', marginTop: 24 }}>
              Sin redacciones registradas
            </p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {['Alias', 'Categoría', 'Veces'].map(h => (
                    <th key={h} style={{
                      textAlign: 'left', padding: '4px 6px',
                      color: 'var(--muted)', fontWeight: 500, fontSize: 11,
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {equivalenceTable.map(ent => {
                  const color = CAT_COLORS[ent.category] || '#6b7280'
                  return (
                    <tr key={ent.alias} style={{ borderBottom: '1px solid var(--border)22' }}>
                      <td style={{ padding: '6px 6px', fontWeight: 700, color }}>
                        {ent.alias}
                      </td>
                      <td style={{ padding: '6px 6px', color: 'var(--muted)' }}>
                        {ent.category}
                      </td>
                      <td style={{ padding: '6px 6px', textAlign: 'center' }}>
                        <span style={{
                          background: `${color}22`, color,
                          borderRadius: 8, padding: '1px 6px',
                          fontWeight: 600,
                        }}>
                          {ent.occurrences}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Botones de acción */}
        <div style={{ padding: '12px', borderTop: '1px solid var(--border)' }}>
          {done ? (
            <div style={{
              background: 'rgba(34,197,94,0.1)', border: '1px solid var(--green)',
              borderRadius: 8, padding: '10px 12px', marginBottom: 8,
              color: 'var(--green)', fontSize: 12, textAlign: 'center',
            }}>
              ✅ ZIP descargado correctamente
            </div>
          ) : null}

          {exportError && (
            <div style={{
              background: 'rgba(239,68,68,0.1)', border: '1px solid var(--red)',
              borderRadius: 8, padding: '8px 12px', marginBottom: 8,
              color: 'var(--red)', fontSize: 11,
            }}>
              ⚠️ {exportError}
            </div>
          )}

          <button
            onClick={handleExport}
            disabled={exporting || redactions.length === 0}
            style={{
              width: '100%', padding: '10px',
              background: 'var(--primary)', color: '#fff',
              border: 'none', borderRadius: 8,
              fontWeight: 600, fontSize: 13,
              opacity: exporting || redactions.length === 0 ? 0.6 : 1,
              cursor: exporting || redactions.length === 0 ? 'not-allowed' : 'pointer',
              marginBottom: 8,
            }}
          >
            {exporting ? '⏳ Exportando...' : '⬇ Descargar imágenes + JSON'}
          </button>

          <button
            onClick={reset}
            style={{
              width: '100%', padding: '8px',
              background: 'none', border: '1px solid var(--border)',
              borderRadius: 8, color: 'var(--muted)', fontSize: 12,
            }}
          >
            Nuevo expediente
          </button>

          <p style={{ color: 'var(--muted)', fontSize: 10, textAlign: 'center', marginTop: 8, lineHeight: 1.5 }}>
            Se descarga un ZIP con las imágenes anonimizadas y la tabla de equivalencias en JSON.
          </p>
        </div>
      </div>
    </div>
  )
}
