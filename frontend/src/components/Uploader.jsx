import { useState, useRef } from 'react'
import axios from 'axios'
import useStore from '../store/useStore'

export default function Uploader() {
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [progress, setProgress] = useState('')
  const inputRef = useRef(null)
  const loadPages = useStore(s => s.loadPages)

  const processFile = async (file) => {
    if (!file || !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Solo se aceptan archivos PDF.')
      return
    }

    setError(null)
    setLoading(true)
    setProgress('Leyendo el PDF...')

    const formData = new FormData()
    formData.append('file', file)

    try {
      setProgress('Convirtiendo páginas a imágenes...')
      const res = await axios.post('http://localhost:8000/upload-pdf', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setProgress(`${res.data.total} páginas procesadas. Cargando...`)
      loadPages(res.data.session_id, res.data.pages)
    } catch (err) {
      console.error(err)
      setError(
        err.response?.data?.detail ||
        'No se pudo conectar al servidor. ¿Está corriendo el backend?'
      )
    } finally {
      setLoading(false)
      setProgress('')
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    processFile(file)
  }

  const handleFileInput = (e) => {
    processFile(e.target.files[0])
  }

  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      minHeight: 'calc(100vh - 53px)', padding: 32,
    }}>
      {/* Zona de drop */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => !loading && inputRef.current.click()}
        style={{
          width: '100%', maxWidth: 520,
          border: `2px dashed ${dragging ? 'var(--primary)' : 'var(--border)'}`,
          borderRadius: 16,
          background: dragging ? 'rgba(59,130,246,0.05)' : 'var(--surface)',
          padding: '52px 32px',
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', gap: 16,
          cursor: loading ? 'default' : 'pointer',
          transition: 'all 0.2s',
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf"
          style={{ display: 'none' }}
          onChange={handleFileInput}
        />

        {loading ? (
          <>
            <div style={{ fontSize: 48 }}>⏳</div>
            <p style={{ color: 'var(--primary)', fontWeight: 600 }}>Procesando...</p>
            <p style={{ color: 'var(--muted)', fontSize: 13 }}>{progress}</p>
          </>
        ) : (
          <>
            <div style={{
              width: 72, height: 72, borderRadius: 16,
              background: 'var(--surface2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 32,
            }}>
              📄
            </div>
            <div style={{ textAlign: 'center' }}>
              <p style={{ fontWeight: 600, fontSize: 16, color: 'var(--text)' }}>
                Arrastra el PDF aquí
              </p>
              <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>
                o haz click para seleccionar el archivo
              </p>
            </div>
            <div style={{
              background: 'var(--primary)', color: '#fff',
              padding: '8px 24px', borderRadius: 8,
              fontWeight: 500, fontSize: 14, border: 'none',
              marginTop: 4,
            }}>
              Seleccionar PDF
            </div>
          </>
        )}
      </div>

      {/* Error */}
      {error && (
        <div style={{
          marginTop: 16, padding: '10px 16px',
          background: 'rgba(239,68,68,0.1)', border: '1px solid var(--red)',
          borderRadius: 8, color: 'var(--red)', fontSize: 13,
          maxWidth: 520, width: '100%',
        }}>
          ⚠️ {error}
        </div>
      )}

      {/* Nota de privacidad */}
      <div style={{
        marginTop: 32, maxWidth: 520, width: '100%',
        padding: '12px 16px',
        background: 'var(--surface)', borderRadius: 10,
        border: '1px solid var(--border)',
      }}>
        <p style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.6 }}>
          🔐 <strong style={{ color: 'var(--text)' }}>Procesamiento 100% local.</strong>{' '}
          Tu PDF nunca sale de esta máquina. El sistema trabaja exclusivamente
          en memoria y ningún dato se envía a internet.
        </p>
      </div>
    </div>
  )
}
