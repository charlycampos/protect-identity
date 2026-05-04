from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, ImageDraw, ImageFont
import fitz  # PyMuPDF
import base64
import io
import json
import uuid
import zipfile
from typing import Dict, List

app = FastAPI(title="Protect Identity API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Almacenamiento en memoria de imágenes originales por sesión
sessions: Dict[str, List[Image.Image]] = {}


def img_to_b64(img: Image.Image) -> str:
    """Convierte imagen PIL a string base64."""
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return base64.b64encode(buf.read()).decode()


def get_font(size: int) -> ImageFont.ImageFont:
    """Obtiene una fuente del sistema, con fallbacks."""
    font_paths = [
        "C:/Windows/Fonts/arialbd.ttf",
        "C:/Windows/Fonts/arial.ttf",
        "C:/Windows/Fonts/calibri.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/System/Library/Fonts/Helvetica.ttc",
    ]
    for path in font_paths:
        try:
            return ImageFont.truetype(path, size)
        except Exception:
            continue
    return ImageFont.load_default()


@app.post("/upload-pdf")
async def upload_pdf(file: UploadFile = File(...)):
    """
    Recibe un PDF, convierte cada página a imagen PNG (200 DPI)
    y devuelve las imágenes como base64 junto con un session_id.
    Las imágenes originales se guardan en memoria para el export final.
    """
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Solo se aceptan archivos PDF.")

    pdf_bytes = await file.read()

    try:
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    except Exception:
        raise HTTPException(status_code=400, detail="No se pudo abrir el PDF.")

    session_id = str(uuid.uuid4())
    original_images: List[Image.Image] = []
    page_previews = []

    for i, page in enumerate(doc):
        # 200 DPI: buen balance entre calidad y rendimiento
        mat = fitz.Matrix(200 / 72, 200 / 72)
        pix = page.get_pixmap(matrix=mat)
        img_bytes = pix.tobytes("png")
        img = Image.open(io.BytesIO(img_bytes)).convert("RGB")

        original_images.append(img.copy())
        page_previews.append({
            "page": i + 1,
            "width": img.width,
            "height": img.height,
            "image": img_to_b64(img),
        })

    doc.close()
    sessions[session_id] = original_images

    return {
        "session_id": session_id,
        "pages": page_previews,
        "total": len(page_previews),
    }


@app.post("/export")
async def export_images(data: dict):
    """
    Aplica todas las redacciones sobre las imágenes originales (destrucción
    permanente de píxeles), genera un ZIP con los PNG anonimizados
    y la tabla de equivalencias en JSON.
    """
    session_id = data.get("session_id")
    redactions = data.get("redactions", [])
    equivalence_table = data.get("equivalence_table", [])

    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Sesión no encontrada o expirada.")

    original_images = sessions[session_id]
    # Trabajamos sobre copias para no modificar los originales
    processed = [img.copy() for img in original_images]

    for red in redactions:
        page_idx = red.get("pageIndex", 0)
        x = int(red.get("x", 0))
        y = int(red.get("y", 0))
        w = int(red.get("width", 0))
        h = int(red.get("height", 0))
        label = red.get("label", "[REDACTADO]")

        if page_idx >= len(processed):
            continue

        img = processed[page_idx]
        draw = ImageDraw.Draw(img)

        # Paso 1: destruir píxeles con negro sólido
        draw.rectangle([x, y, x + w, y + h], fill=(20, 20, 20))

        # Paso 2: escribir etiqueta encima en amarillo
        font_size = max(12, min(h - 6, 30))
        font = get_font(font_size)

        try:
            bbox = draw.textbbox((0, 0), label, font=font)
            text_w = bbox[2] - bbox[0]
            text_h = bbox[3] - bbox[1]
        except AttributeError:
            # Pillow < 9.2 no tiene textbbox
            text_w, text_h = draw.textsize(label, font=font)

        text_x = x + max(4, (w - text_w) // 2)
        text_y = y + max(2, (h - text_h) // 2)
        draw.text((text_x, text_y), label, fill=(251, 191, 36), font=font)

    # Construir ZIP en memoria
    zip_buf = io.BytesIO()
    with zipfile.ZipFile(zip_buf, "w", zipfile.ZIP_DEFLATED) as zf:
        for i, img in enumerate(processed):
            img_buf = io.BytesIO()
            img.save(img_buf, format="PNG")
            img_buf.seek(0)
            zf.writestr(f"pagina_{i + 1:02d}.png", img_buf.read())

        # Tabla de equivalencias como JSON
        tabla_json = json.dumps(
            {
                "tabla_equivalencias": equivalence_table,
                "total_redacciones": sum(
                    e.get("occurrences", 1) for e in equivalence_table
                ),
                "nota": "Este archivo mapea los alias usados en el documento anonimizado.",
            },
            ensure_ascii=False,
            indent=2,
        )
        zf.writestr("tabla_equivalencias.json", tabla_json)

    zip_buf.seek(0)
    zip_b64 = base64.b64encode(zip_buf.read()).decode()

    # Limpiar sesión de memoria
    del sessions[session_id]

    return {"zip": zip_b64, "filename": "expediente_anonimizado.zip"}


@app.delete("/session/{session_id}")
async def delete_session(session_id: str):
    """Elimina la sesión de memoria (limpieza manual)."""
    sessions.pop(session_id, None)
    return {"ok": True}


@app.get("/health")
async def health():
    return {"status": "ok", "sessions_activas": len(sessions)}
