import useStore from './store/useStore'
import Uploader from './components/Uploader'
import Annotator from './components/Annotator'
import FinalReview from './components/FinalReview'

export default function App() {
  const screen = useStore(s => s.screen)
  const reset = useStore(s => s.reset)

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header style={{
        background: 'var(--surface)',
        borderBottom: '1px solid var(--border)',
        padding: '10px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 18 }}>🔒</span>
          <span style={{ fontWeight: 700, fontSize: 16, color: 'var(--text)' }}>
            Protect Identity
          </span>
          <span style={{
            color: 'var(--muted)',
            fontSize: 12,
            borderLeft: '1px solid var(--border)',
            paddingLeft: 10,
            marginLeft: 2,
          }}>
            Anonimizador de expedientes
          </span>
        </div>

        {/* Indicador de paso */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {['upload', 'annotate', 'review'].map((step, i) => {
            const labels = ['Cargar', 'Anonimizar', 'Revisar']
            const isActive = screen === step
            const isDone = (
              (step === 'upload' && (screen === 'annotate' || screen === 'review')) ||
              (step === 'annotate' && screen === 'review')
            )
            return (
              <div key={step} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {i > 0 && (
                  <div style={{ width: 24, height: 1, background: 'var(--border)' }} />
                )}
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 5,
                  padding: '3px 10px', borderRadius: 20,
                  background: isActive ? 'var(--primary)' : isDone ? '#1d4ed8' : 'var(--surface2)',
                  fontSize: 12, fontWeight: isActive ? 600 : 400,
                  color: isActive || isDone ? '#fff' : 'var(--muted)',
                  transition: 'all 0.2s',
                }}>
                  {isDone && <span>✓</span>}
                  {labels[i]}
                </div>
              </div>
            )
          })}
        </div>

        {screen !== 'upload' && (
          <button
            onClick={reset}
            style={{
              background: 'none', border: '1px solid var(--border)',
              color: 'var(--muted)', padding: '4px 12px',
              borderRadius: 6, fontSize: 12,
            }}
          >
            Nuevo expediente
          </button>
        )}
      </header>

      {/* Contenido */}
      <main style={{ flex: 1 }}>
        {screen === 'upload' && <Uploader />}
        {screen === 'annotate' && <Annotator />}
        {screen === 'review' && <FinalReview />}
      </main>
    </div>
  )
}
