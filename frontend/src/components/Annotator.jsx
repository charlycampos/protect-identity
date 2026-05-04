import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Stage, Layer, Image as KonvaImage, Rect, Text, Line } from 'react-konva'
import useStore from '../store/useStore'
import CategoryModal from './CategoryModal'
import EntitySidebar from './EntitySidebar'

const CAT_COLORS = {
  NNA: '#3b82f6', PADRE: '#8b5cf6', MADRE: '#ec4899',
  TUTOR: '#f97316', DNI: '#eab308', DIREC: '#22c55e',
  UPE_CAR: '#06b6d4', OTRO: '#6b7280',
}

const STAGE_MAX_W = 820
const HEADER_H = 53
const TOOLBAR_H = 56

/** Carga imagen HTML desde base64 */
function useHTMLImage(src) {
  const [image, setImage] = useState(null)
  useEffect(() => {
    if (!src) return
    const img = new window.Image()
    img.onload = () => setImage(img)
    img.src = `data:image/png;base64,${src}`
  }, [src])
  return image
}

/**
 * Analiza los puntos de un trazo libre y los agrupa en líneas de texto.
 * Devuelve un array de rectángulos, uno por línea detectada.
 */
function analyzeHighlightStroke(points, lineGapThreshold = 18) {
  if (points.length < 2) return []

  const sorted = [...points].sort((a, b) => a.y - b.y)

  // Agrupar por clusters de Y
  const clusters = []
  let cluster = [sorted[0]]
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].y - sorted[i - 1].y > lineGapThreshold) {
      clusters.push(cluster)
      cluster = []
    }
    cluster.push(sorted[i])
  }
  clusters.push(cluster)

  const PAD = 4
  const MIN_H = 18

  return clusters.map(pts => {
    const xs = pts.map(p => p.x)
    const ys = pts.map(p => p.y)
    const x = Math.min(...xs) - PAD
    const y = Math.min(...ys) - PAD
    const w = Math.max(...xs) - x + PAD
    const h = Math.max(Math.max(...ys) - y + PAD, MIN_H)
    return { x, y, width: w, height: h }
  })
}

export default function Annotator() {
  const pages            = useStore(s => s.pages)
  const currentPageIndex = useStore(s => s.currentPageIndex)
  const redactions       = useStore(s => s.redactions)
  const setCurrentPage   = useStore(s => s.setCurrentPage)
  const createAlias      = useStore(s => s.createAlias)
  const incrementAlias   = useStore(s => s.incrementAlias)
  const addRedaction     = useStore(s => s.addRedaction)
  const undoLastRedaction = useStore(s => s.undoLastRedaction)
  const multiLineAlias   = useStore(s => s.multiLineAlias)
  const multiLineCategory = useStore(s => s.multiLineCategory)
  const setMultiLine     = useStore(s => s.setMultiLine)
  const clearMultiLine   = useStore(s => s.clearMultiLine)

  // ── Herramienta activa ──────────────────────────────────
  const [tool, setTool] = useState('rect') // 'rect' | 'highlight'

  // ── Estado de dibujo ───────────────────────────────────
  const [drawing, setDrawing]           = useState(false)
  const [startPoint, setStartPoint]     = useState(null)
  const [drawRect, setDrawRect]         = useState(null)       // rect tool preview
  const [highlightPts, setHighlightPts] = useState([])        // highlight tool points
  const [showModal, setShowModal]       = useState(false)
  const [pendingRects, setPendingRects] = useState([])        // rects esperando categoría
  const [fromHighlight, setFromHighlight] = useState(false)   // para el modal

  const containerRef = useRef(null)
  const [stageSize, setStageSize] = useState({ width: 700, height: 900 })

  const page       = pages[currentPageIndex]
  const htmlImage  = useHTMLImage(page?.image)
  const scale      = page ? stageSize.width / page.width : 1
  const stageHeight = page ? Math.round(page.height * scale) : 900

  // Redacciones de la página actual
  const pageRedactions = redactions.filter(r => r.pageIndex === currentPageIndex)

  useEffect(() => {
    const updateSize = () => {
      if (!containerRef.current) return
      const w = Math.min(containerRef.current.clientWidth - 32, STAGE_MAX_W)
      setStageSize({ width: w, height: w })
    }
    updateSize()
    window.addEventListener('resize', updateSize)
    return () => window.removeEventListener('resize', updateSize)
  }, [])

  // ── Mouse Down ─────────────────────────────────────────
  const handleMouseDown = useCallback((e) => {
    if (showModal) return
    const pos = e.target.getStage().getPointerPosition()
    setDrawing(true)
    setStartPoint(pos)
    if (tool === 'rect') {
      setDrawRect({ x: pos.x, y: pos.y, width: 0, height: 0 })
    } else {
      setHighlightPts([pos])
    }
  }, [showModal, tool])

  // ── Mouse Move ─────────────────────────────────────────
  const handleMouseMove = useCallback((e) => {
    if (!drawing) return
    const pos = e.target.getStage().getPointerPosition()
    if (tool === 'rect') {
      setDrawRect({
        x: Math.min(startPoint.x, pos.x),
        y: Math.min(startPoint.y, pos.y),
        width: Math.abs(pos.x - startPoint.x),
        height: Math.abs(pos.y - startPoint.y),
      })
    } else {
      setHighlightPts(prev => [...prev, pos])
    }
  }, [drawing, tool, startPoint])

  // ── Mouse Up ───────────────────────────────────────────
  const handleMouseUp = useCallback(() => {
    if (!drawing) return
    setDrawing(false)
    setStartPoint(null)

    if (tool === 'rect') {
      const rect = drawRect
      setDrawRect(null)
      if (!rect || rect.width < 12 || rect.height < 8) return

      if (multiLineAlias) {
        // Modo multi-línea activo: aplicar directo
        applyRects([rect], multiLineCategory, multiLineAlias)
      } else {
        setPendingRects([rect])
        setFromHighlight(false)
        setShowModal(true)
      }

    } else {
      // Herramienta plumón
      const pts = highlightPts
      setHighlightPts([])
      if (pts.length < 3) return

      const rects = analyzeHighlightStroke(pts)
      if (rects.length === 0) return

      if (multiLineAlias) {
        applyRects(rects, multiLineCategory, multiLineAlias)
      } else {
        setPendingRects(rects)
        setFromHighlight(true)
        setShowModal(true)
      }
    }
  }, [drawing, tool, drawRect, highlightPts, multiLineAlias, multiLineCategory])

  // ── Aplica un array de rects con el mismo alias ────────
  const applyRects = useCallback((rects, category, alias) => {
    rects.forEach((r, idx) => {
      if (idx > 0) incrementAlias(alias)
      addRedaction({
        pageIndex: currentPageIndex,
        x: Math.round(r.x / scale),
        y: Math.round(r.y / scale),
        width: Math.round(r.width / scale),
        height: Math.round(r.height / scale),
        dx: r.x, dy: r.y, dw: r.width, dh: r.height,
        label: alias,
        category,
      })
    })
    setPendingRects([])
  }, [scale, currentPageIndex, incrementAlias, addRedaction])

  // ── Confirmar desde modal ──────────────────────────────
  const handleConfirm = (category, existingAlias, continueMultiLine) => {
    const alias = existingAlias
      ? (incrementAlias(existingAlias), existingAlias)
      : createAlias(category)

    // Aplicar todos los rects pendientes con el mismo alias
    pendingRects.forEach((r, idx) => {
      if (idx > 0) incrementAlias(alias)
      addRedaction({
        pageIndex: currentPageIndex,
        x: Math.round(r.x / scale),
        y: Math.round(r.y / scale),
        width: Math.round(r.width / scale),
        height: Math.round(r.height / scale),
        dx: r.x, dy: r.y, dw: r.width, dh: r.height,
        label: alias,
        category,
      })
    })

    setShowModal(false)
    setPendingRects([])

    if (continueMultiLine) {
      setMultiLine(alias, category)
    } else {
      clearMultiLine()
    }
  }

  // ── Teclado ────────────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') {
        setShowModal(false)
        setPendingRects([])
        setDrawing(false)
        setDrawRect(null)
        setHighlightPts([])
        clearMultiLine()
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') undoLastRedaction()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [undoLastRedaction, clearMultiLine])

  // Cursor según herramienta
  const canvasCursor = showModal ? 'default' : tool === 'highlight' ? 'cell' : 'crosshair'

  if (!page) return null

  return (
    <div style={{ display: 'flex', height: `calc(100vh - ${HEADER_H}px)` }}>

      {/* ── Panel izquierdo ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

        {/* Toolbar */}
        <div style={{
          minHeight: TOOLBAR_H,
          background: 'var(--surface)',
          borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 16px', gap: 12, flexShrink: 0, flexWrap: 'wrap',
        }}>
          {/* Páginas */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: 'var(--muted)', fontSize: 12 }}>Página</span>
            {pages.map((_, i) => (
              <button key={i} onClick={() => setCurrentPage(i)} style={{
                width: 28, height: 28, borderRadius: 6,
                border: i === currentPageIndex ? '2px solid var(--primary)' : '1px solid var(--border)',
                background: i === currentPageIndex ? 'var(--primary)' : 'var(--surface2)',
                color: i === currentPageIndex ? '#fff' : 'var(--muted)',
                fontSize: 12, fontWeight: 600,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>{i + 1}</button>
            ))}
          </div>

          {/* Selector de herramienta */}
          <div style={{
            display: 'flex', background: 'var(--surface2)',
            borderRadius: 8, padding: 3, gap: 3,
            border: '1px solid var(--border)',
          }}>
            <button
              onClick={() => setTool('rect')}
              title="Rectángulo — arrastra en diagonal"
              style={{
                padding: '4px 12px', borderRadius: 6, border: 'none',
                background: tool === 'rect' ? 'var(--primary)' : 'transparent',
                color: tool === 'rect' ? '#fff' : 'var(--muted)',
                fontSize: 12, fontWeight: 600, cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 5,
                transition: 'all 0.15s',
              }}
            >
              <span style={{ fontSize: 14 }}>▭</span> Rectángulo
            </button>
            <button
              onClick={() => setTool('highlight')}
              title="Plumón — pinta sobre el texto como un marcador"
              style={{
                padding: '4px 12px', borderRadius: 6, border: 'none',
                background: tool === 'highlight' ? '#d97706' : 'transparent',
                color: tool === 'highlight' ? '#fff' : 'var(--muted)',
                fontSize: 12, fontWeight: 600, cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 5,
                transition: 'all 0.15s',
              }}
            >
              <span style={{ fontSize: 14 }}>🖊</span> Plumón
            </button>
          </div>

          {/* Modo multi-línea o hint */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {multiLineAlias ? (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 6,
                background: `${CAT_COLORS[multiLineCategory] || '#6b7280'}20`,
                border: `1px solid ${CAT_COLORS[multiLineCategory] || '#6b7280'}66`,
                borderRadius: 6, padding: '3px 10px',
              }}>
                <span style={{ fontSize: 12 }}>✏️</span>
                <span style={{ fontSize: 12, fontWeight: 700, color: CAT_COLORS[multiLineCategory] || '#6b7280' }}>
                  Multi-línea: {multiLineAlias}
                </span>
                <span style={{ color: 'var(--muted)', fontSize: 11 }}>· ESC para terminar</span>
                <button onClick={clearMultiLine} style={{
                  background: 'none', border: 'none',
                  color: 'var(--muted)', fontSize: 13, cursor: 'pointer',
                }}>✕</button>
              </div>
            ) : (
              <span style={{
                fontSize: 11, color: 'var(--muted)',
                background: 'var(--surface2)', padding: '3px 8px', borderRadius: 5,
              }}>
                {tool === 'highlight'
                  ? '🖊 Pinta sobre el texto · ESC cancelar · Ctrl+Z deshacer'
                  : '▭ Arrastra para marcar · ESC cancelar · Ctrl+Z deshacer'}
              </span>
            )}
            <button onClick={undoLastRedaction} style={{
              padding: '4px 10px', background: 'var(--surface2)',
              border: '1px solid var(--border)', borderRadius: 6,
              color: 'var(--muted)', fontSize: 12,
            }}>↩ Deshacer</button>
          </div>
        </div>

        {/* Canvas */}
        <div ref={containerRef} style={{
          flex: 1, overflowY: 'auto', overflowX: 'hidden',
          padding: '16px', display: 'flex', justifyContent: 'center',
          background: '#0a1120',
        }}>
          <div style={{ boxShadow: '0 4px 32px rgba(0,0,0,0.5)', cursor: canvasCursor }}>
            <Stage
              width={stageSize.width} height={stageHeight}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              style={{ display: 'block' }}
            >
              {/* Imagen */}
              <Layer>
                {htmlImage && (
                  <KonvaImage image={htmlImage} width={stageSize.width} height={stageHeight} />
                )}
              </Layer>

              {/* Redacciones confirmadas */}
              <Layer>
                {pageRedactions.map((red, i) => {
                  const color = CAT_COLORS[red.category] || '#6b7280'
                  const fontSize = Math.min(16, Math.max(10, red.dh - 6))
                  return (
                    <React.Fragment key={i}>
                      <Rect x={red.dx} y={red.dy} width={red.dw} height={red.dh} fill="#141414" />
                      <Rect x={red.dx} y={red.dy} width={red.dw} height={red.dh}
                        stroke={color} strokeWidth={1.5} fill="transparent" />
                      <Text
                        x={red.dx + 4} y={red.dy + (red.dh - fontSize) / 2}
                        text={red.label} fill={color}
                        fontSize={fontSize} fontStyle="bold"
                        width={red.dw - 8} ellipsis
                      />
                    </React.Fragment>
                  )
                })}
              </Layer>

              {/* Preview del dibujo en curso */}
              <Layer>
                {/* Rectángulo */}
                {tool === 'rect' && drawRect && drawRect.width > 0 && (
                  <Rect
                    x={drawRect.x} y={drawRect.y}
                    width={drawRect.width} height={drawRect.height}
                    stroke="#fbbf24" strokeWidth={2}
                    dash={[6, 3]} fill="rgba(251,191,36,0.08)"
                  />
                )}

                {/* Trazo del plumón */}
                {tool === 'highlight' && highlightPts.length > 1 && (
                  <Line
                    points={highlightPts.flatMap(p => [p.x, p.y])}
                    stroke="rgba(251, 191, 36, 0.45)"
                    strokeWidth={22}
                    lineCap="round"
                    lineJoin="round"
                    tension={0.4}
                  />
                )}
              </Layer>
            </Stage>
          </div>
        </div>
      </div>

      {/* Sidebar */}
      <EntitySidebar />

      {/* Modal */}
      {showModal && (
        <CategoryModal
          zoneCount={pendingRects.length}
          fromHighlight={fromHighlight}
          onConfirm={handleConfirm}
          onCancel={() => {
            setShowModal(false)
            setPendingRects([])
          }}
        />
      )}
    </div>
  )
}
