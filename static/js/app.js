document.addEventListener('DOMContentLoaded', () => {
    // --- ESTADO GLOBAL DE LA APP ---
    let allReleases = [];
    let filteredReleases = [];
    let selectedRelease = null;
    let currentFilter = 'all';
    let searchQuery = '';

    // --- ELEMENTOS DEL DOM ---
    const refreshBtn = document.getElementById('refresh-btn');
    const refreshIcon = document.getElementById('refresh-icon');
    const exportCsvBtn = document.getElementById('export-csv-btn');
    const themeToggle = document.getElementById('theme-toggle');
    const themeIcon = document.getElementById('theme-icon');
    const searchInput = document.getElementById('search-input');
    const totalCount = document.getElementById('total-count');
    const lastUpdateTime = document.getElementById('last-update-time');
    const filterTabs = document.querySelectorAll('.filter-tab');
    
    // Estados de UI
    const loadingState = document.getElementById('loading-state');
    const errorState = document.getElementById('error-state');
    const emptyState = document.getElementById('empty-state');
    const releasesFeed = document.getElementById('releases-feed');
    const retryBtn = document.getElementById('retry-btn');
    
    // Tweet Composer
    const composerStatus = document.getElementById('composer-status');
    const selectedNotePreview = document.getElementById('selected-note-preview');
    const tweetTextarea = document.getElementById('tweet-text');
    const charCount = document.getElementById('char-count');
    const tweetBtn = document.getElementById('tweet-btn');
    const includeLinkCb = document.getElementById('include-link');
    const addHashtagsCb = document.getElementById('add-hashtags');
    const resetDraftBtn = document.getElementById('reset-draft-btn');
    const closeComposerBtn = document.getElementById('close-composer-btn');
    
    // Contenedor de notificaciones
    const toastContainer = document.getElementById('toast-container');

    // --- FUNCIÓN DE NOTIFICACIONES TOAST ---
    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        let iconClass = 'fa-circle-check';
        if (type === 'error') iconClass = 'fa-circle-xmark';
        if (type === 'info') iconClass = 'fa-circle-info';
        
        toast.innerHTML = `
            <i class="fa-solid ${iconClass}"></i>
            <span>${message}</span>
        `;
        
        toastContainer.appendChild(toast);
        
        // Animación de salida y remoción
        setTimeout(() => {
            toast.classList.add('hide');
            toast.addEventListener('transitionend', () => {
                toast.remove();
            });
        }, 3000);
    }

    // --- TEMA CLARO/OSCURO ---
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);

    themeToggle.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        updateThemeIcon(newTheme);
    });

    function updateThemeIcon(theme) {
        if (theme === 'light') {
            themeIcon.className = 'fa-solid fa-sun';
            themeToggle.title = 'Cambiar a modo oscuro';
        } else {
            themeIcon.className = 'fa-solid fa-moon';
            themeToggle.title = 'Cambiar a modo claro';
        }
    }

    // --- CLASIFICACIÓN DE NOTAS DE LANZAMIENTO ---
    function classifyRelease(title, content) {
        const text = (title + ' ' + content).toLowerCase();
        
        // Reglas de precedencia
        if (text.includes('deprecat') || text.includes('remov') || text.includes('retir') || text.includes('obsolet')) {
            return { id: 'deprecated', name: 'Deprecado', badgeClass: 'badge-deprecated' };
        }
        if (text.includes('fix') || text.includes('resolv') || text.includes('correct') || text.includes('bug') || text.includes('correg') || text.includes('solucion')) {
            return { id: 'fixed', name: 'Corrección', badgeClass: 'badge-fixed' };
        }
        if (text.includes('new') || text.includes('introduc') || text.includes('ga ') || text.includes('generally available') || text.includes('soporte') || text.includes('admite') || text.includes('disponible') || text.includes('lanzamiento')) {
            return { id: 'new', name: 'Nuevo', badgeClass: 'badge-new' };
        }
        if (text.includes('chang') || text.includes('updat') || text.includes('modif') || text.includes('beta') || text.includes('preview') || text.includes('actualiz')) {
            return { id: 'changed', name: 'Cambio', badgeClass: 'badge-changed' };
        }
        
        return { id: 'announcement', name: 'Anuncio', badgeClass: 'badge-announcement' };
    }

    // --- OBTENER DATOS DESDE LA API ---
    async function fetchReleases() {
        showLoading(true);
        refreshBtn.disabled = true;
        refreshIcon.classList.add('rotate-anim');
        
        try {
            const response = await fetch('/api/releases');
            const data = await response.json();
            
            if (data.success) {
                // Actualizar info del feed si es necesario
                if (data.feed_title) {
                    document.getElementById('main-title').textContent = data.feed_title;
                }
                if (data.feed_description) {
                    document.getElementById('feed-desc').textContent = data.feed_description;
                }
                
                // Enriquecer notas con clasificación
                allReleases = data.releases.map(release => {
                    const category = classifyRelease(release.title, release.content);
                    return { ...release, category };
                });
                
                // Actualizar hora de sincronía
                const now = new Date();
                lastUpdateTime.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                
                showError(false);
                applyFiltersAndSearch();
                showToast(`Sincronización completada (${allReleases.length} notas)`, 'success');
            } else {
                throw new Error(data.error || 'No se pudieron sincronizar las notas.');
            }
        } catch (error) {
            console.error('Fetch error:', error);
            document.getElementById('error-message').textContent = error.message || 'Error de conexión con el servidor.';
            showError(true);
            showToast('Fallo al actualizar las notas de lanzamiento', 'error');
        } finally {
            showLoading(false);
            refreshBtn.disabled = false;
            refreshIcon.classList.remove('rotate-anim');
        }
    }

    // --- CONTROL DE ESTADOS DE UI ---
    function showLoading(isLoading) {
        if (isLoading) {
            loadingState.classList.remove('hidden');
            releasesFeed.classList.add('hidden');
            emptyState.classList.add('hidden');
            errorState.classList.add('hidden');
        } else {
            loadingState.classList.add('hidden');
        }
    }

    function showError(hasError) {
        if (hasError) {
            errorState.classList.remove('hidden');
            releasesFeed.classList.add('hidden');
            emptyState.classList.add('hidden');
            loadingState.classList.add('hidden');
        } else {
            errorState.classList.add('hidden');
        }
    }

    // --- FILTRAR Y BUSCAR ---
    function applyFiltersAndSearch() {
        filteredReleases = allReleases.filter(release => {
            // Filtrado por Tab
            const matchesTab = currentFilter === 'all' || release.category.id === currentFilter;
            
            // Filtrado por barra de búsqueda (Título o Contenido)
            const plainContent = stripHtml(release.content).toLowerCase();
            const plainTitle = release.title.toLowerCase();
            const matchesSearch = searchQuery === '' || 
                                  plainTitle.includes(searchQuery) || 
                                  plainContent.includes(searchQuery);
            
            return matchesTab && matchesSearch;
        });

        // Actualizar estadísticas
        totalCount.textContent = filteredReleases.length;

        // Renderizar
        renderReleases();
    }

    // Helper para limpiar HTML y obtener texto plano
    function stripHtml(html) {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        return doc.body.textContent || "";
    }

    // --- RENDERIZAR NOTAS DE LANZAMIENTO ---
    function renderReleases() {
        releasesFeed.innerHTML = '';
        
        if (filteredReleases.length === 0) {
            emptyState.classList.remove('hidden');
            releasesFeed.classList.add('hidden');
            return;
        }

        emptyState.classList.add('hidden');
        releasesFeed.classList.remove('hidden');

        filteredReleases.forEach(release => {
            const card = document.createElement('div');
            card.className = `glass-card release-card ${selectedRelease && selectedRelease.id === release.id ? 'selected' : ''}`;
            card.dataset.id = release.id;
            
            // Formatear fecha
            let formattedDate = release.published;
            try {
                const dateObj = new Date(release.published);
                if (!isNaN(dateObj)) {
                    formattedDate = dateObj.toLocaleDateString('es-ES', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                    });
                }
            } catch (e) {
                // Mantener fecha original
            }

            // Atributos de Accesibilidad (A11y)
            card.tabIndex = 0;
            card.setAttribute('role', 'button');
            card.setAttribute('aria-label', `Actualización de BigQuery: ${release.title}. Categoría: ${release.category.name}. Publicada el ${formattedDate}. Presiona Enter o barra espaciadora para redactar un Tweet.`);

            card.innerHTML = `
                <div class="card-top">
                    <div class="meta-info">
                        <span class="badge ${release.category.badgeClass}">${release.category.name}</span>
                        <span class="release-date"><i class="fa-regular fa-calendar-days"></i> ${formattedDate}</span>
                    </div>
                    <div class="card-actions" onclick="event.stopPropagation()">
                        <button class="card-action-btn copy-card-btn" title="Copiar al portapapeles" aria-label="Copiar texto de esta actualización al portapapeles">
                            <i class="fa-regular fa-copy"></i>
                        </button>
                        ${release.link ? `
                            <a href="${release.link}" target="_blank" class="card-action-btn official-link-icon" title="Ver en el sitio de Google Cloud" aria-label="Ver nota en el sitio oficial de Google Cloud">
                                <i class="fa-solid fa-arrow-up-right-from-square"></i>
                            </a>
                        ` : ''}
                    </div>
                </div>
                <h2 class="release-title">${release.title}</h2>
                <div class="release-html-content">${release.content}</div>
            `;

            // Evento de copia al portapapeles
            const copyBtn = card.querySelector('.copy-card-btn');
            copyBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const plainTitle = release.title;
                const plainContent = stripHtml(release.content);
                const textToCopy = `${plainTitle}\n\n${plainContent}${release.link ? `\n\nEnlace: ${release.link}` : ''}`;
                
                navigator.clipboard.writeText(textToCopy).then(() => {
                    const icon = copyBtn.querySelector('i');
                    icon.className = 'fa-solid fa-check';
                    copyBtn.classList.add('copied');
                    showToast('Copiado al portapapeles con éxito', 'success');
                    setTimeout(() => {
                        icon.className = 'fa-regular fa-copy';
                        copyBtn.classList.remove('copied');
                    }, 2000);
                }).catch(err => {
                    console.error('Error al copiar: ', err);
                    showToast('Error al copiar al portapapeles', 'error');
                });
            });

            // Evento de selección con teclado (A11y)
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    selectReleaseNote(release, card);
                }
            });

            // Evento de selección
            card.addEventListener('click', () => selectReleaseNote(release, card));
            
            releasesFeed.appendChild(card);
        });
    }

    // --- SELECCIONAR ACTUALIZACIÓN ---
    function selectReleaseNote(release, cardElement) {
        // Quitar selección previa en el DOM
        const prevSelected = document.querySelector('.release-card.selected');
        if (prevSelected) {
            prevSelected.classList.remove('selected');
        }

        // Si se hace clic en el ya seleccionado, se deselecciona
        if (selectedRelease && selectedRelease.id === release.id) {
            selectedRelease = null;
            disableComposer();
            return;
        }

        // Activar nuevo seleccionado
        selectedRelease = release;
        cardElement.classList.add('selected');

        // Activar Composer
        enableComposer(release);
    }

    // --- TWEET COMPOSER LOGIC ---
    function enableComposer(release) {
        composerStatus.textContent = "Borrador activo";
        composerStatus.classList.add('active');
        
        // Habilitar campos
        tweetTextarea.disabled = false;
        includeLinkCb.disabled = false;
        addHashtagsCb.disabled = false;
        tweetBtn.disabled = false;
        resetDraftBtn.disabled = false;

        // Mostrar previsualización
        selectedNotePreview.innerHTML = `
            <div class="preview-title">${release.title}</div>
            <div>${stripHtml(release.content).substring(0, 150)}...</div>
        `;

        // Abrir en móviles y mostrar controles
        const composerElement = document.getElementById('tweet-composer');
        composerElement.classList.add('open');
        closeComposerBtn.style.display = 'block';

        // Generar texto del tweet
        generateTweetText();
    }

    function disableComposer() {
        composerStatus.textContent = "Ningún update seleccionado";
        composerStatus.classList.remove('active');
        
        selectedNotePreview.innerHTML = `
            <p class="placeholder-text">Selecciona una actualización de la lista para redactar un Tweet automáticamente.</p>
        `;
        
        tweetTextarea.value = '';
        tweetTextarea.disabled = true;
        includeLinkCb.disabled = true;
        addHashtagsCb.disabled = true;
        tweetBtn.disabled = true;
        resetDraftBtn.disabled = true;
        
        // Cerrar en móviles y ocultar controles
        const composerElement = document.getElementById('tweet-composer');
        composerElement.classList.remove('open');
        closeComposerBtn.style.display = 'none';
        
        charCount.textContent = '0';
        charCount.className = 'char-counter';
    }

    function generateTweetText() {
        if (!selectedRelease) return;

        // Limpiar contenido y formatearlo
        const cleanTitle = selectedRelease.title.replace(/[\r\n]+/g, ' ').trim();
        const cleanText = stripHtml(selectedRelease.content).replace(/[\r\n]+/g, ' ').trim();

        // Estructurar tweet base
        // Intentar resumir el contenido
        let baseTweet = `🚀 BigQuery Update: ${cleanTitle}\n\n`;
        
        // Calcular límite de caracteres disponibles
        let maxChars = 280;
        
        // Espacio para hashtags si están activos
        const hashtags = "\n\n#BigQuery #GoogleCloud";
        if (addHashtagsCb.checked) {
            maxChars -= hashtags.length;
        }

        // Enlace de Twitter/X maneja una URL corta de aprox 23 caracteres.
        // Espacio para el link si está activo
        const linkPlaceholder = "\n🔗 ";
        let linkLength = 0;
        if (includeLinkCb.checked && selectedRelease.link) {
            linkLength = 23; // Twitter acorta todos los links a t.co de 23 chars
            maxChars -= (linkPlaceholder.length + linkLength);
        }

        // Restamos el título y formato inicial de los caracteres disponibles
        maxChars -= baseTweet.length;

        // Si nos queda espacio, añadimos un extracto
        if (maxChars > 20) {
            let excerpt = cleanText;
            if (excerpt.length > maxChars - 4) {
                excerpt = excerpt.substring(0, maxChars - 4) + '...';
            }
            baseTweet += excerpt;
        }

        // Añadir enlaces y hashtags
        if (includeLinkCb.checked && selectedRelease.link) {
            baseTweet += `${linkPlaceholder}${selectedRelease.link}`;
        }
        
        if (addHashtagsCb.checked) {
            baseTweet += hashtags;
        }

        tweetTextarea.value = baseTweet;
        updateCharCounter();
    }

    function updateCharCounter() {
        const length = tweetTextarea.value.length;
        charCount.textContent = length;

        // Colores según límite
        if (length > 280) {
            charCount.className = 'char-counter danger';
            tweetBtn.disabled = true;
        } else if (length > 250) {
            charCount.className = 'char-counter warning';
            tweetBtn.disabled = false;
        } else {
            charCount.className = 'char-counter';
            tweetBtn.disabled = false;
        }
    }

    // Eventos del composer
    tweetTextarea.addEventListener('input', updateCharCounter);
    includeLinkCb.addEventListener('change', generateTweetText);
    addHashtagsCb.addEventListener('change', generateTweetText);

    // Botón de Tweet (Publicar)
    tweetBtn.addEventListener('click', () => {
        if (!tweetTextarea.value || tweetTextarea.value.length > 280) return;
        
        const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetTextarea.value)}`;
        window.open(tweetUrl, '_blank', 'noopener,noreferrer');
    });

    // --- EVENTOS DE INTERFAZ ---
    
    // Botón Refrescar
    refreshBtn.addEventListener('click', fetchReleases);
    retryBtn.addEventListener('click', fetchReleases);

    // Botón Exportar CSV
    exportCsvBtn.addEventListener('click', () => {
        if (filteredReleases.length === 0) {
            showToast('No hay actualizaciones para exportar', 'error');
            return;
        }
        
        const headers = ['Fecha', 'Categoría', 'Título', 'Enlace', 'Contenido'];
        const rows = filteredReleases.map(release => {
            const date = release.published;
            const category = release.category.name;
            const title = release.title.replace(/"/g, '""');
            const link = release.link;
            const content = stripHtml(release.content).replace(/"/g, '""').replace(/\s+/g, ' ').trim();
            
            return `"${date}","${category}","${title}","${link}","${content}"`;
        });
        
        const csvContent = "\uFEFF" + [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `bigquery_release_notes_${new Date().toISOString().slice(0,10)}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showToast(`CSV exportado (${filteredReleases.length} notas)`, 'success');
    });

    // Botón Restablecer borrador
    resetDraftBtn.addEventListener('click', () => {
        generateTweetText();
        showToast('Borrador restablecido', 'info');
    });

    // Botón Cerrar Composer (móvil/modal)
    closeComposerBtn.addEventListener('click', () => {
        selectedRelease = null;
        const prevSelected = document.querySelector('.release-card.selected');
        if (prevSelected) {
            prevSelected.classList.remove('selected');
        }
        disableComposer();
        showToast('Compositor cerrado', 'info');
    });

    // Barra de Búsqueda
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        applyFiltersAndSearch();
    });

    // Tabs de Filtros
    filterTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            // Activar visualmente
            filterTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            // Filtrar
            currentFilter = tab.dataset.filter;
            applyFiltersAndSearch();
        });
    });

    // --- INICIO DE LA APP ---
    fetchReleases();
});
