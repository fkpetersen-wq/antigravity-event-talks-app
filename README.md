# BigQuery Release Notes Dashboard & Tweet Composer

Una aplicación web interactiva y moderna construida con **Python Flask** y tecnologías **Vanilla (HTML, CSS y JS)** que obtiene las notas de lanzamiento oficiales de Google BigQuery, las categoriza automáticamente y proporciona una herramienta inteligente para redactar y publicar Tweets sobre cualquier actualización en X/Twitter.

---

## 🎨 Características Principales

*   **Sincronización Interactiva**: Botón de actualización integrado con spinner animado para descargar los últimos release notes directamente del feed XML oficial de Google Cloud.
*   **Clasificación Inteligente**: Asignación automática de categorías (Nuevas Funciones, Cambios, Deprecaciones, Correcciones, Anuncios) con badges HSL de colores distintivos.
*   **Compositor de Tweets Inteligente**: Redacción automática del Tweet al seleccionar una nota de lanzamiento, incluyendo la URL acortada virtualmente (23 caracteres bajo la regla de `t.co` de X) y hashtags dinámicos.
*   **Contador en Tiempo Real**: Validador dinámico de caracteres con límites de color (Gris para seguro, Naranja para advertencia y Rojo para indicar exceso del límite de 280 caracteres).
*   **Filtros y Búsqueda Reactiva**: Caja de búsqueda interactiva en tiempo real y tabs de filtro para segmentar las notas de lanzamiento.
*   **Diseño Premium con Tema Dual**: Estética elegante de Glassmorphism con un selector de tema (Modo Claro / Modo Oscuro) persistido localmente mediante `localStorage`.

---

## 🏗️ Estructura del Proyecto

```text
bq-releases-notes/
│
├── app.py                  # Servidor Flask y API Endpoint (/api/releases)
├── requirements.txt        # Dependencias del entorno virtual de Python
├── .gitignore              # Archivos excluidos del control de versiones
│
├── templates/
│   └── index.html          # Interfaz de usuario (HTML semántico y SEO)
│
└── static/
    ├── css/
    │   └── styles.css      # Estilos Vanilla (Glassmorphism, Grid y modo claro/oscuro)
    └── js/
        └── app.js          # Controladores frontend, filtros y lógica del Twitter Composer
```

---

## 🚀 Requisitos e Instalación

### Prerrequisitos
*   Python 3.8 o superior instalado en el sistema.

### 1. Clonar o acceder al proyecto
Accede al directorio del proyecto:
```bash
cd bq-releases-notes
```

### 2. Configurar el Entorno Virtual e Instalar Dependencias
Crea y activa el entorno virtual de Python, luego instala las dependencias necesarias (`Flask`, `requests` y `feedparser`):

**En Linux / macOS:**
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

**En Windows:**
```cmd
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Ejecutar la Aplicación
Inicia el servidor local de desarrollo Flask:
```bash
python app.py
```

Accede desde tu navegador a la siguiente dirección:
👉 **[http://127.0.0.1:5000](http://127.0.0.1:5000)**

---

## 🔗 Integración con X / Twitter
La publicación de Tweets se realiza mediante la API de **Web Intent de Twitter/X**. Esto permite compartir la información del release note seleccionado de manera nativa sin necesidad de configurar y autenticar tokens de API de desarrollador complejos o de pago.

---

## 📄 Licencia
Este proyecto es de código abierto y está disponible bajo la licencia MIT.
