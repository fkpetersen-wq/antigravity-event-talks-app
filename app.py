import feedparser
from flask import Flask, jsonify, render_template
import requests

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/releases")
def get_releases():
    try:
        # Realizamos la petición HTTP con timeout
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
        }
        response = requests.get(FEED_URL, headers=headers, timeout=15)
        response.raise_for_status()
        
        # Parseamos el feed Atom/RSS
        feed = feedparser.parse(response.content)
        
        if feed.bozo:
            # Bozo es un indicador en feedparser de que el XML no está bien formado, pero a veces aun así extrae datos.
            # Solo lo tratamos como error grave si no hay entradas.
            if not feed.entries:
                raise ValueError("No se pudo parsear el XML de notas de lanzamiento o está vacío.")
        
        releases = []
        for entry in feed.entries:
            # Extraemos la fecha de publicación
            published_date = getattr(entry, "published", "")
            if not published_date:
                published_date = getattr(entry, "updated", "")
            
            # Intentamos obtener el contenido HTML
            content = ""
            if hasattr(entry, "content"):
                content = entry.content[0].value
            elif hasattr(entry, "summary"):
                content = entry.summary
            
            # Limpiamos enlaces si es necesario o los dejamos como vienen en el HTML.
            
            releases.append({
                "id": getattr(entry, "id", ""),
                "title": getattr(entry, "title", "Actualización de BigQuery"),
                "link": getattr(entry, "link", ""),
                "published": published_date,
                "content": content
            })
            
        return jsonify({
            "success": True, 
            "releases": releases,
            "feed_title": getattr(feed.feed, "title", "BigQuery Release Notes"),
            "feed_description": getattr(feed.feed, "subtitle", "Últimas actualizaciones de Google BigQuery")
        })
    except Exception as e:
        return jsonify({
            "success": False, 
            "error": f"Error al obtener las notas de lanzamiento: {str(e)}"
        }), 500

if __name__ == "__main__":
    app.run(debug=True, host="127.0.0.1", port=5000)
