// --- Constants & Configuration ---
const MOCK_API_PATH = './mock_api.json';
const characterWikiPool = [
    "Rogue", "Gambit", "Psylocke", "Beast", "Jean Grey", "Archangel",
    "Iceman", "Spawn", "Savage Dragon", "Nightcrawler", "Spider-Man",
    "Cyclops", "Wolverine", "Thor", "Sunfire", "Storm", "Colossus", "Thunderbird"
];

let currentSpotlightCharacterData = null;
let globalMockApiCache = null;

// Safe synchronous hard fallback schema matrix if mock_api is empty or inaccessible
const fallbackDatabaseMatrix = {
    "profile_details_9999": {
        "character": {
            "id": 9999,
            "name": "Rogue",
            "real_name": "Anna Marie",
            "deck": "A classic member of the X-Men who absorbs mutant abilities, physical power, and memories through standard skin contact.",
            "description": "Mutant capability energy signature distribution node context tracker.",
            "first_appearance": "Avengers Annual #10",
            "publisher": "Marvel Comics",
            "image": {
                "medium_url": "/images/Screenshot_20260330_193448_Chrome.jpg",
                "super_url": "/images/Screenshot_20260330_193448_Chrome.jpg"
            }
        }
    }
};

const teaserPool = [
    "A serial killer is slaughtering corrupt billionaires. The only clue to his identity is the mysterious weapons sticking out of his victims' corpses.",
    "As dimensional rifts begin shattering modern sectors, an anomalous entity arises to reclaim ownership over corrupted data layers.",
    "Secrets buried within historical archives bubble to the surface, threatening ancient core systems. The lines blurring allies dissolve entirely.",
    "Hidden deep inside forgotten grid sectors, an untraceable matrix cycle begins drawing immense power from the local network."
];

const APP_THEMES = [
    { id: "luxury", name: "Luxury Minimalist", tag: "Gold / Obsidian", file: "style2.css" },
    { id: "glass", name: "Glassmorphism", tag: "Frosted Blur", file: "glassmorphism.css" },
    { id: "brutal", name: "Neo-Brutalism", tag: "Raw Zine / Hard Shadow", file: "brutalism.css" },
    { id: "bento", name: "Bento Grid", tag: "Modular Tiles", file: "bentogrid.css" },
    { id: "y2k", name: "Y2K Gloss", tag: "Chrome / Hyper-Pink", file: "y2k.css" },
    { id: "swiss", name: "Swiss Minimal", tag: "Typographic / Red", file: "swissminimal.css" },
    { id: "saas", name: "Dark SaaS", tag: "Slate / Indigo", file: "darksaas.css" },
    { id: "clay", name: "Claymorphism", tag: "3D Soft Inflated", file: "claymorphism.css" },
    { id: "terminal", name: "Retro Terminal", tag: "CRT Phosphor Green", file: "retroterminal.css" },
    { id: "editorial", name: "Editorial", tag: "Vellum Serif / Burgundy", file: "editorial.css" },
    { id: "cyber", name: "Neon Cyber", tag: "HUD Cyan / Magenta", file: "neoncyber.css" }
];

// --- Structural Engine State Machine ---
const EngineState = {
    currentActiveBookId: null,
    fileType: null, // 'PDF' | 'CBZ'
    totalPages: 0,
    currentPage: 1,
    zipEntries: [],
    cachedBlobUrls: {},
    pickerThumbnails: {},
    pdfDocumentInstance: null,
    activePdfRenderTask: null,
    renderGeneration: 0,
    layoutMode: localStorage.getItem('comiconnoisseur_reader_layout') || 'portrait',
    spotlightBookId: null,
    isPickerOpen: false,
    contextTargetBookId: null
};

// --- DOM Element References ---
const fileInput = document.getElementById('file-input');
const readerView = document.getElementById('reader-view');
const imgTarget = document.getElementById('comic-img-target');
const canvasTarget = document.getElementById('pdf-canvas-target');
const canvasContext = canvasTarget ? canvasTarget.getContext('2d') : null;

const readerHeader = document.getElementById('reader-header');
const readerFooter = document.getElementById('reader-footer');
const readerPagePicker = document.getElementById('reader-page-picker');
const togglePickerBtn = document.getElementById('toggle-picker-btn');
const toggleLayoutBtn = document.getElementById('toggle-layout-btn');
const readerTapZone = document.getElementById('reader-tap-zone');

const globalMetaTrack = document.getElementById('global-meta-track');
const mainHeader = document.getElementById('main-header');
const mainNav = document.getElementById('main-nav');

const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const pageCounter = document.getElementById('page-counter');
const progressIndicator = document.getElementById('progress-indicator');
const timelineScrub = document.getElementById('timeline-scrub');

const contextOverlay = document.getElementById('global-context-overlay');
const contextMenuTitle = document.getElementById('context-menu-title');
const contextRenameAction = document.getElementById('context-rename-action');
const contextDeleteAction = document.getElementById('context-delete-action');
const contextCancelAction = document.getElementById('context-cancel-action');

const characterDrawerOverlay = document.getElementById('characterDrawerOverlay');
const itemDetailDrawerOverlay = document.getElementById('itemDetailDrawerOverlay');

// --- Global Drawer Handlers ---
window.closeCharacterDrawer = function() {
    if (characterDrawerOverlay) {
        characterDrawerOverlay.classList.remove('active');
    }
};

window.closeItemDetailDrawer = function() {
    if (itemDetailDrawerOverlay) {
        itemDetailDrawerOverlay.classList.remove('active');
    }
};

function openItemDetailDrawer(record, categoryLabel = "ARCHIVE ENTRY") {
    const mount = document.getElementById('itemDetailContentMount');
    if (!mount || !record) return;

    const imgUrl = record.image?.medium_url || record.image?.super_url || record.image?.icon_url || '';
    const dateLine = record.cover_date
        ? `<p style="font-size: 0.7rem; color: var(--accent-gold); letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 0.75rem;">Release / Cover Date: ${escapeHtml(record.cover_date)}</p>`
        : '';

    mount.innerHTML = `
        <div class="drawer-hero-profile" style="margin-bottom: 1.25rem;">
            ${imgUrl ? `<img src="${escapeAttr(imgUrl)}" alt="${escapeAttr(record.name || 'Record')}">` : ''}
            <div class="drawer-profile-bio">
                <span class="wiki-tag">${escapeHtml(categoryLabel)}</span>
                <h3>${escapeHtml(record.name || 'Untitled Record')}</h3>
                ${dateLine}
                <p>${escapeHtml(record.deck || record.description || 'No additional metadata summary recorded for this index entry.')}</p>
            </div>
        </div>
    `;

    if (itemDetailDrawerOverlay) {
        itemDetailDrawerOverlay.classList.add('active');
    }
}

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function escapeAttr(str) {
    return escapeHtml(str).replace(/'/g, '&#39;');
}

// --- Pipeline Orchestration Startup Initialization ---
window.addEventListener('DOMContentLoaded', async () => {
    if (window.pdfjsLib) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js';
    }

    initThemeSwitcher();
    applyReaderLayoutMode(EngineState.layoutMode, false);
    await primeMockDatabaseCache();
    fetchSpotlightCharacterWiki();
    initializeCharacterSearchEngine();
    initializeHomeWikiCardTrigger();
    setupDrawerClosers();
    setupBasicNavigationDOM();
    renderAllLibraryShelves();
});

function setupDrawerClosers() {
    document.getElementById('closeCharacterDrawerBtn')?.addEventListener('click', window.closeCharacterDrawer);
    document.getElementById('closeItemDetailDrawerBtn')?.addEventListener('click', window.closeItemDetailDrawer);

    characterDrawerOverlay?.addEventListener('click', (e) => {
        if (e.target === characterDrawerOverlay) window.closeCharacterDrawer();
    });

    itemDetailDrawerOverlay?.addEventListener('click', (e) => {
        if (e.target === itemDetailDrawerOverlay) window.closeItemDetailDrawer();
    });
}

async function primeMockDatabaseCache() {
    if (globalMockApiCache) return globalMockApiCache;
    try {
        const response = await fetch(MOCK_API_PATH);
        if (!response.ok) throw new Error(`HTTP network fault code status: ${response.status}`);
        const rawText = await response.text();
        globalMockApiCache = JSON.parse(rawText);
    } catch (error) {
        console.warn("Local file/fallback mode active. Using fallback database registry.");
        globalMockApiCache = fallbackDatabaseMatrix;
    }
    return globalMockApiCache;
}

async function initializeCharacterSearchEngine() {
    const inputEl = document.getElementById('characterSearchInput');
    const mountEl = document.getElementById('characterSearchResultsMount');
    if (!inputEl || !mountEl) return;

    inputEl.addEventListener('input', async () => {
        const query = inputEl.value.trim().toLowerCase();
        mountEl.innerHTML = '';

        if (!query) {
            mountEl.innerHTML = `<div style="padding: 2rem 0; text-align: center; color: var(--text-muted); font-size: 0.8rem; letter-spacing: 0.1em;">ENTER SEARCH QUERY TO INITIATE STRUCTURAL REGISTRY LOOKUP.</div>`;
            return;
        }

        const dataMatrix = await primeMockDatabaseCache();
        const filteredCharacters = [];

        for (const key in dataMatrix) {
            if (key.startsWith("search_character_success_") || key.startsWith("profile_details_")) {
                const dataNode = dataMatrix[key];
                if (dataNode && dataNode.character) {
                    const char = dataNode.character;
                    if (char.name && char.name.toLowerCase().includes(query)) {
                        const uniqueIdentifier = key.replace('search_character_success_', '').replace('profile_details_', '');
                        if (!filteredCharacters.some(c => c._lookupKey === uniqueIdentifier)) {
                            filteredCharacters.push({ ...char, _lookupKey: uniqueIdentifier });
                        }
                    }
                }
            }
        }

        if (filteredCharacters.length === 0) {
            mountEl.innerHTML = `<div style="padding: 2rem 0; text-align: center; color: var(--accent-crimson); font-size: 0.8rem; letter-spacing: 0.1em;">NO ALIGNED PROFILE ENGINES RECORDED IN LOCAL REGISTRY INDEXES.</div>`;
            return;
        }

        filteredCharacters.forEach(char => {
            const card = document.createElement('div');
            card.className = 'character-result-card';
            card.onclick = () => fetchCharacterProfileDetails(char._lookupKey);

            const imageSource = char.image?.medium_url || char.image?.super_url ||
                `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='60' height='60' viewBox='0 0 100 100'><rect width='100%' height='100%' fill='%230E0E10'/><text x='50%' y='55%' font-size='10' fill='%23D4AF37' text-anchor='middle'>${escapeHtml(char.name ? char.name[0] : 'C')}</text></svg>`;

            card.innerHTML = `
                <img src="${escapeAttr(imageSource)}" alt="${escapeAttr(char.name || 'Character')}">
                <div class="char-card-info">
                    <h4>${escapeHtml(char.name || 'UNKNOWN RECORD')}</h4>
                    <p>${escapeHtml(char.deck || char.description || 'No database summary deck assigned.')}</p>
                </div>
            `;
            mountEl.appendChild(card);
        });
    });
}

async function fetchCharacterProfileDetails(identifier) {
    const dataMatrix = await primeMockDatabaseCache();
    let targetKey = `profile_details_${identifier}`;
    let detailsMock = dataMatrix[targetKey];

    if (!detailsMock) {
        for (const key in dataMatrix) {
            if (key.startsWith("profile_details_") && String(dataMatrix[key]?.character?.id) === String(identifier)) {
                detailsMock = dataMatrix[key];
                break;
            }
        }
    }

    if (!detailsMock || !detailsMock.character) {
        openItemDetailDrawer({
            name: `Profile ${identifier} Not Found`,
            deck: `No full profile record matched identifier "${identifier}" in mock_api.json.`
        }, "REGISTRY NOTICE");
        return;
    }

    renderCharacterProfileDrawer(detailsMock.character);
}

function initializeHomeWikiCardTrigger() {
    const wikiCard = document.getElementById('wiki-card-mount');
    if (wikiCard) {
        wikiCard.addEventListener('click', () => {
            if (currentSpotlightCharacterData) {
                renderCharacterProfileDrawer(currentSpotlightCharacterData);
            }
        });
    }
}

/* --- Theme Switcher Engine --- */
function initThemeSwitcher() {
    const gridMount = document.getElementById("theme-switcher-grid");
    const linkEl = document.getElementById("theme-stylesheet");
    const activeLabel = document.getElementById("active-theme-label");
    if (!gridMount || !linkEl) return;

    const savedFile = localStorage.getItem("comiconnoisseur_theme") || "style2.css";

    function applyTheme(themeObj) {
        linkEl.setAttribute("href", themeObj.file);
        localStorage.setItem("comiconnoisseur_theme", themeObj.file);
        if (activeLabel) activeLabel.textContent = themeObj.name.toUpperCase();

        gridMount.querySelectorAll(".drawer-grid-item").forEach((card) => {
            const isSelected = card.dataset.file === themeObj.file;
            card.style.outline = isSelected ? "2px solid currentColor" : "none";
            card.style.opacity = isSelected ? "1" : "0.75";
        });
    }

    gridMount.innerHTML = "";
    APP_THEMES.forEach((theme) => {
        const card = document.createElement("div");
        card.className = "drawer-grid-item";
        card.dataset.file = theme.file;
        card.innerHTML = `<strong>${escapeHtml(theme.name)}</strong><span>${escapeHtml(theme.tag)}</span>`;
        card.addEventListener("click", () => applyTheme(theme));
        gridMount.appendChild(card);
    });

    const initialTheme = APP_THEMES.find((t) => t.file === savedFile) || APP_THEMES[0];
    applyTheme(initialTheme);
}

function renderCharacterProfileDrawer(character) {
    const mount = document.getElementById('drawerContentMount');
    if (!mount || !character) return;

    const drawerDataStore = {};

    const buildSectionItems = (list = [], prefix, categoryTitle) => {
        return list.map((entry, index) => {
            const imgUrl = entry.image?.medium_url || entry.image?.super_url || '';
            const itemId = `${prefix}-${index}`;
            drawerDataStore[itemId] = { entry, categoryTitle };
            return `
                <div class="drawer-grid-item" data-item-id="${escapeAttr(itemId)}">
                    ${imgUrl ? `<img src="${escapeAttr(imgUrl)}" alt="${escapeAttr(entry.name || categoryTitle)}" style="width:100%; aspect-ratio:2/3; object-fit:cover; object-position:top center; border-radius:2px; margin-bottom:6px;">` : ''}
                    <strong>${escapeHtml(entry.name || `Untitled ${categoryTitle}`)}</strong>
                    <span>${escapeHtml(entry.cover_date || categoryTitle)}</span>
                </div>
            `;
        }).join('');
    };

    const issuesHTML = buildSectionItems(character.issues || [], 'issue', 'Issue');
    const volumesHTML = buildSectionItems(character.volumes || [], 'volume', 'Volume');
    const arcsHTML = buildSectionItems(character.story_arcs || [], 'arc', 'Story Arc');

    const computedSrc = character.image?.super_url || character.image?.medium_url ||
        `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='110' height='150' viewBox='0 0 100 100'><rect width='100%' height='100%' fill='%23050506'/><text x='50%' y='52%' font-size='10' fill='%23F5F5F7' text-anchor='middle'>${escapeHtml(character.name ? character.name.substring(0, 3).toUpperCase() : 'CHR')}</text></svg>`;

    mount.innerHTML = `
        <div class="drawer-hero-profile">
            <img src="${escapeAttr(computedSrc)}" alt="${escapeAttr(character.name || 'Wiki Object')}">
            <div class="drawer-profile-bio">
                <h3>${escapeHtml(character.name || 'UNRESOLVED')} ${character.real_name ? `(${escapeHtml(character.real_name)})` : ''}</h3>
                <p>${escapeHtml(character.description || character.deck || 'No descriptive summary cataloged.')}</p>
            </div>
        </div>
        ${issuesHTML ? `<div class="drawer-detail-section"><h5>Key Historic Chronicles</h5><div class="drawer-grid-list">${issuesHTML}</div></div>` : ''}
        ${volumesHTML ? `<div class="drawer-detail-section"><h5>Affiliated Publication Run Volumes</h5><div class="drawer-grid-list">${volumesHTML}</div></div>` : ''}
        ${arcsHTML ? `<div class="drawer-detail-section"><h5>Major Story Arcs</h5><div class="drawer-grid-list">${arcsHTML}</div></div>` : ''}
    `;

    mount.querySelectorAll('.drawer-grid-item[data-item-id]').forEach(card => {
        card.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = card.getAttribute('data-item-id');
            const payload = drawerDataStore[id];
            if (payload) {
                openItemDetailDrawer(payload.entry, payload.categoryTitle);
            }
        });
    });

    if (characterDrawerOverlay) characterDrawerOverlay.classList.add('active');
}

async function fetchSpotlightCharacterWiki() {
    const nameTarget = characterWikiPool[Math.floor(Math.random() * characterWikiPool.length)];
    const nameEl = document.getElementById('wiki-name');
    const bioEl = document.getElementById('wiki-bio');
    const imgEl = document.getElementById('wiki-img');
    const appEl = document.getElementById('wiki-appearances');

    if (!nameEl || !bioEl || !imgEl || !appEl) return;

    try {
        const dataMatrix = await primeMockDatabaseCache();
        const allLoadedCharacters = [];

        for (const key in dataMatrix) {
            if (key.startsWith("profile_details_") && dataMatrix[key]?.character) {
                allLoadedCharacters.push(dataMatrix[key].character);
            }
        }

        let character = allLoadedCharacters.find(c =>
            c.name && c.name.toLowerCase().includes(nameTarget.toLowerCase())
        );
        if (!character && allLoadedCharacters.length > 0) {
            character = allLoadedCharacters[Math.floor(Math.random() * allLoadedCharacters.length)];
        }

        if (!character) {
            nameEl.textContent = "Registry Data Standard";
            bioEl.textContent = "Connect app layout variables to active data structures.";
            appEl.innerHTML = "<li>System idle state loop.</li>";
            return;
        }

        nameEl.textContent = character.name;
        imgEl.src = character.image?.super_url || character.image?.medium_url || '';
        bioEl.textContent = character.deck || character.description || "No tracking data mapped inside profile volumes.";

        appEl.innerHTML = '';
        const appearanceNodes = [
            `Real Name: ${character.real_name || "Unverified Matrix"}`,
            `Debut Issue: ${character.first_appearance || character.debut_issue || "Unverified Catalog Entry"}`,
            `Publisher: ${character.publisher || "Independent Asset"}`
        ];

        appearanceNodes.forEach(text => {
            const li = document.createElement('li');
            li.textContent = text;
            appEl.appendChild(li);
        });

        currentSpotlightCharacterData = character;
    } catch (err) {
        console.error("Local Database Sync Failure:", err);
    }
}

function applyReaderLayoutMode(mode, shouldRender = true) {
    EngineState.layoutMode = mode === 'landscape' ? 'landscape' : 'portrait';
    localStorage.setItem('comiconnoisseur_reader_layout', EngineState.layoutMode);

    if (readerView) {
        readerView.classList.toggle('reader-landscape', EngineState.layoutMode === 'landscape');
        readerView.classList.toggle('reader-portrait', EngineState.layoutMode === 'portrait');
    }

    if (toggleLayoutBtn) {
        toggleLayoutBtn.textContent = EngineState.layoutMode === 'landscape' ? 'LANDSCAPE' : 'PORTRAIT';
    }

    if (shouldRender && EngineState.currentActiveBookId && EngineState.totalPages > 0) {
        renderActivePage({ resetScroll: false });
    }
}

function setupBasicNavigationDOM() {
    if (toggleLayoutBtn) {
        toggleLayoutBtn.textContent = EngineState.layoutMode.toUpperCase();
        toggleLayoutBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const nextMode = EngineState.layoutMode === 'portrait' ? 'landscape' : 'portrait';
            applyReaderLayoutMode(nextMode, true);
        });
    }

    document.querySelectorAll('.bottom-nav .nav-item').forEach(button => {
        button.addEventListener('click', (e) => {
            const targetBtn = e.target.closest('.nav-item');
            if (!targetBtn) return;

            document.querySelectorAll('.nav-item').forEach(btn => btn.classList.remove('active-nav'));
            document.querySelectorAll('.tab-view').forEach(view => view.classList.remove('active-view'));

            targetBtn.classList.add('active-nav');
            const targetViewId = targetBtn.getAttribute('data-target');
            const targetView = document.getElementById(targetViewId);
            if (targetView) targetView.classList.add('active-view');

            if (['tab-home', 'tab-library', 'tab-comics'].includes(targetViewId)) {
                renderAllLibraryShelves();
            }
        });
    });

    const importTrigger = document.getElementById('lib-import-trigger');
    if (importTrigger) {
        importTrigger.addEventListener('click', () => { if (fileInput) fileInput.click(); });
    }

    const seeMore = document.getElementById('see-more-link');
    if (seeMore) {
        seeMore.addEventListener('click', (e) => {
            e.preventDefault();
            const libNavTab = document.querySelector('[data-target="tab-library"]');
            if (libNavTab) libNavTab.click();
        });
    }

    // Gesture-safe tap handler: ignores drags/scrolls so vertical scrolling in landscape never turns pages
    if (readerTapZone) {
        let tapStartX = 0;
        let tapStartY = 0;
        let movedDuringGesture = false;

        readerTapZone.addEventListener('pointerdown', (e) => {
            tapStartX = e.clientX;
            tapStartY = e.clientY;
            movedDuringGesture = false;
        }, { passive: true });

        readerTapZone.addEventListener('pointermove', (e) => {
            if (Math.abs(e.clientX - tapStartX) > 10 || Math.abs(e.clientY - tapStartY) > 10) {
                movedDuringGesture = true;
            }
        }, { passive: true });

        readerTapZone.addEventListener('click', (e) => {
            if (movedDuringGesture || EngineState.isPickerOpen) return;
            if (e.target.closest('button, input, a')) return;

            const clickX = e.clientX;
            const w = window.innerWidth;
            const leftZone = w * 0.30;
            const rightZone = w * 0.70;

            if (clickX <= leftZone) {
                if (EngineState.currentPage > 1) {
                    EngineState.currentPage--;
                    renderActivePage({ resetScroll: true });
                }
            } else if (clickX >= rightZone) {
                if (EngineState.currentPage < EngineState.totalPages) {
                    EngineState.currentPage++;
                    renderActivePage({ resetScroll: true });
                }
            } else {
                readerHeader?.classList.toggle('hidden');
                readerFooter?.classList.toggle('hidden');
            }
        });
    }

    if (togglePickerBtn) {
        togglePickerBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            EngineState.isPickerOpen = !EngineState.isPickerOpen;
            if (EngineState.isPickerOpen) {
                readerPagePicker?.classList.remove('display-none');
                togglePickerBtn.textContent = "READER";
                await populatePagePickerGrid();
            } else {
                readerPagePicker?.classList.add('display-none');
                togglePickerBtn.textContent = "BROWSE";
            }
        });
    }

    if (timelineScrub) {
        timelineScrub.addEventListener('click', (e) => {
            e.stopPropagation();
            const rect = timelineScrub.getBoundingClientRect();
            const clickPosition = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            const targetedPage = Math.max(1, Math.min(EngineState.totalPages, Math.round(clickPosition * EngineState.totalPages)));
            EngineState.currentPage = targetedPage;
            renderActivePage({ resetScroll: true });
        });
    }

    const closeComicBtn = document.getElementById('close-comic-btn');
    if (closeComicBtn) {
        closeComicBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            EngineState.renderGeneration++;

            if (EngineState.activePdfRenderTask) {
                try { EngineState.activePdfRenderTask.cancel(); } catch (_) {}
                EngineState.activePdfRenderTask = null;
            }

            readerView?.classList.remove('active-view');
            readerHeader?.classList.add('hidden');
            readerFooter?.classList.add('hidden');
            readerPagePicker?.classList.add('display-none');
            if (togglePickerBtn) togglePickerBtn.textContent = "BROWSE";
            EngineState.isPickerOpen = false;

            if (mainHeader) mainHeader.style.display = 'flex';
            if (mainNav) mainNav.style.display = 'flex';

            Object.values(EngineState.cachedBlobUrls).forEach(url => URL.revokeObjectURL(url));
            EngineState.cachedBlobUrls = {};
            EngineState.pickerThumbnails = {};
            EngineState.zipEntries = [];

            if (EngineState.pdfDocumentInstance) {
                EngineState.pdfDocumentInstance.destroy();
                EngineState.pdfDocumentInstance = null;
            }

            EngineState.currentActiveBookId = null;
            EngineState.fileType = null;
            EngineState.totalPages = 0;
            renderAllLibraryShelves();
        });
    }

    if (contextCancelAction) contextCancelAction.addEventListener('click', closeContextMenu);
    if (contextOverlay) {
        contextOverlay.addEventListener('click', (e) => {
            if (e.target === contextOverlay) closeContextMenu();
        });
    }

    if (contextDeleteAction) {
        contextDeleteAction.addEventListener('click', async () => {
            if (!EngineState.contextTargetBookId) return;
            const targetId = EngineState.contextTargetBookId;
            closeContextMenu();
            await localforage.removeItem(targetId);
            if (EngineState.spotlightBookId === targetId) {
                EngineState.spotlightBookId = null;
                resetHeroSpotlightView();
            }
            renderAllLibraryShelves();
        });
    }

    if (contextRenameAction) {
        contextRenameAction.addEventListener('click', async () => {
            if (!EngineState.contextTargetBookId) return;
            const targetId = EngineState.contextTargetBookId;
            const book = await localforage.getItem(targetId);
            if (!book) return;
            closeContextMenu();

            setTimeout(() => {
                const newTitle = prompt("ENTER NEW METADATA VALUE TITLE:", book.name);
                if (newTitle !== null && newTitle.trim() !== "") {
                    book.name = newTitle.trim().toUpperCase();
                    localforage.setItem(targetId, book).then(() => {
                        if (EngineState.spotlightBookId === targetId) {
                            const hTitle = document.getElementById('hero-title');
                            if (hTitle) hTitle.textContent = book.name;
                        }
                        renderAllLibraryShelves();
                    });
                }
            }, 50);
        });
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (EngineState.currentPage > 1) {
                EngineState.currentPage--;
                renderActivePage({ resetScroll: true });
            }
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (EngineState.currentPage < EngineState.totalPages) {
                EngineState.currentPage++;
                renderActivePage({ resetScroll: true });
            }
        });
    }

    window.addEventListener('keydown', (e) => {
        if (!readerView || !readerView.classList.contains('active-view')) return;
        if (e.key === 'ArrowRight' || e.key === ' ') {
            if (EngineState.currentPage < EngineState.totalPages) {
                EngineState.currentPage++;
                renderActivePage({ resetScroll: true });
            }
        } else if (e.key === 'ArrowLeft') {
            if (EngineState.currentPage > 1) {
                EngineState.currentPage--;
                renderActivePage({ resetScroll: true });
            }
        } else if (e.key === 'Escape') {
            document.getElementById('close-comic-btn')?.click();
        }
    });
}

if (fileInput) {
    fileInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const lowerName = file.name.toLowerCase();
        if (lowerName.endsWith('.cbr')) {
            openItemDetailDrawer({
                name: "CBR Archive Notice",
                deck: "True RAR (.cbr) archives require a RAR decompression runtime in browser environments. Convert to .cbz (ZIP) or import a .pdf file for direct client-side playback."
            }, "FORMAT COMPATIBILITY");
            fileInput.value = "";
            return;
        }

        const fileId = 'book_' + Date.now();
        let coverDataUrl = '';

        if (globalMetaTrack) globalMetaTrack.textContent = "INGESTING ACTIVE MATRIX...";

        try {
            if (lowerName.endsWith('.pdf')) {
                const arrayBuffer = await file.arrayBuffer();
                const pdfInstance = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
                const page = await pdfInstance.getPage(1);

                const viewport = page.getViewport({ scale: 1.0 });
                const offscreenCanvas = document.createElement('canvas');
                const ctx = offscreenCanvas.getContext('2d');
                offscreenCanvas.height = viewport.height;
                offscreenCanvas.width = viewport.width;

                await page.render({ canvasContext: ctx, viewport: viewport }).promise;
                coverDataUrl = offscreenCanvas.toDataURL('image/jpeg', 0.85);
                pdfInstance.destroy();
            } else if (lowerName.endsWith('.cbz')) {
                const zip = await JSZip.loadAsync(file);
                const imgEntries = [];
                zip.forEach((path, entry) => {
                    if (!entry.dir && /\.(png|jpg|jpeg|webp)$/i.test(entry.name)) {
                        imgEntries.push(entry);
                    }
                });
                imgEntries.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));

                if (imgEntries.length > 0) {
                    const rawBlob = await imgEntries[0].async("blob");
                    coverDataUrl = await new Promise((res) => {
                        const reader = new FileReader();
                        reader.onloadend = () => res(reader.result);
                        reader.readAsDataURL(rawBlob);
                    });
                }
            }

            const parsedName = file.name.replace(/\.[^/.]+$/, "").replace(/_/g, " ").toUpperCase();

            await localforage.setItem(fileId, {
                id: fileId,
                name: parsedName,
                currentPage: 1,
                totalPages: 0,
                coverData: coverDataUrl,
                teaser: teaserPool[Math.floor(Math.random() * teaserPool.length)],
                binaryRef: file
            });
        } catch (err) {
            console.error("Import Error:", err);
        }

        fileInput.value = "";
        renderAllLibraryShelves();
    });
}

function attachLongPressListener(element, book) {
    let pressTimer = null;
    let isLongPressActionFired = false;
    let isScrolling = false;
    let startX = 0;
    let startY = 0;

    const cleanTimerState = () => {
        if (pressTimer) {
            clearTimeout(pressTimer);
            pressTimer = null;
        }
    };

    const onPressStart = (clientX, clientY) => {
        if (contextOverlay && contextOverlay.classList.contains('active')) return;
        isLongPressActionFired = false;
        isScrolling = false;
        startX = clientX;
        startY = clientY;
        cleanTimerState();
        pressTimer = setTimeout(() => {
            isLongPressActionFired = true;
            triggerContextMenu(book);
        }, 600);
    };

    const onPressMove = (clientX, clientY) => {
        const deltaX = Math.abs(clientX - startX);
        const deltaY = Math.abs(clientY - startY);
        if (deltaX > 10 || deltaY > 10) {
            isScrolling = true;
            cleanTimerState();
        }
    };

    element.addEventListener('touchstart', (e) => {
        if (e.touches.length > 1) return cleanTimerState();
        const touch = e.touches[0];
        onPressStart(touch.clientX, touch.clientY);
    }, { passive: true });

    element.addEventListener('touchmove', (e) => {
        if (e.touches.length > 1) return cleanTimerState();
        const touch = e.touches[0];
        onPressMove(touch.clientX, touch.clientY);
    }, { passive: true });

    element.addEventListener('touchend', (e) => {
        cleanTimerState();
        if (isLongPressActionFired) {
            e.preventDefault();
        } else if (!isScrolling && contextOverlay && !contextOverlay.classList.contains('active')) {
            loadBookFromLibrary(book.id);
        }
    }, { passive: false });

    element.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;
        onPressStart(e.clientX, e.clientY);
    });

    element.addEventListener('mousemove', (e) => { onPressMove(e.clientX, e.clientY); });

    element.addEventListener('mouseup', (e) => {
        cleanTimerState();
        if (!isLongPressActionFired && !isScrolling && contextOverlay && !contextOverlay.classList.contains('active')) {
            if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;
            loadBookFromLibrary(book.id);
        }
    });

    element.addEventListener('mouseleave', cleanTimerState);
}

function triggerContextMenu(book) {
    EngineState.contextTargetBookId = book.id;
    if (contextMenuTitle) contextMenuTitle.textContent = book.name;
    if (contextOverlay) contextOverlay.classList.add('active');
}

function closeContextMenu() {
    if (contextOverlay) contextOverlay.classList.remove('active');
    EngineState.contextTargetBookId = null;
}

function resetHeroSpotlightView() {
    const heroImgEl = document.getElementById('hero-img');
    const heroTitleEl = document.getElementById('hero-title');
    const heroTeaserEl = document.getElementById('hero-teaser');
    const readBtn = document.getElementById('hero-read-action');

    if (heroImgEl) heroImgEl.src = "data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22/>";
    if (heroTitleEl) heroTitleEl.textContent = "No Comic Loaded";
    if (heroTeaserEl) heroTeaserEl.textContent = "Import comic archives (.cbz or .pdf) using the Library view hub to initialize structural layout matrix components.";
    if (readBtn) readBtn.style.display = 'none';
}

async function renderAllLibraryShelves() {
    const keys = await localforage.keys();
    const books = [];

    for (const key of keys) {
        if (key.startsWith('book_')) {
            const b = await localforage.getItem(key);
            if (b) books.push(b);
        }
    }

    books.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true }));

    if (books.length > 0) {
        if (globalMetaTrack) globalMetaTrack.textContent = `${books.length} MATRIX OBJECTS CORE ACTIVE`;

        if (!EngineState.spotlightBookId || !(books.some(b => b.id === EngineState.spotlightBookId))) {
            const randomIndex = Math.floor(Math.random() * books.length);
            const luckyPick = books[randomIndex];
            EngineState.spotlightBookId = luckyPick.id;

            const heroImgEl = document.getElementById('hero-img');
            const heroTitleEl = document.getElementById('hero-title');
            const heroTeaserEl = document.getElementById('hero-teaser');

            if (heroImgEl) heroImgEl.src = luckyPick.coverData || '';
            if (heroTitleEl) heroTitleEl.textContent = luckyPick.name;
            if (heroTeaserEl) heroTeaserEl.textContent = luckyPick.teaser || teaserPool[0];

            const readBtn = document.getElementById('hero-read-action');
            if (readBtn) {
                readBtn.style.display = 'block';
                readBtn.onclick = () => loadBookFromLibrary(luckyPick.id);
            }
        }
    } else {
        if (globalMetaTrack) globalMetaTrack.textContent = "NO FILE LAYER INSTANTIATED";
        resetHeroSpotlightView();
    }

    const diveScroller = document.getElementById('dive-back-scroller');
    const libGrid = document.getElementById('library-grid-mount');
    const comicsGrid = document.getElementById('comics-grid-mount');

    if (diveScroller) diveScroller.innerHTML = '';
    if (libGrid) libGrid.innerHTML = '';
    if (comicsGrid) comicsGrid.innerHTML = '';

    books.forEach(book => {
        const percentage = book.totalPages > 0 ? Math.min(100, Math.round((book.currentPage / book.totalPages) * 100)) : 0;

        const htmlCardString = `
            <div class="stream-thumbnail-wrapper" style="background: conic-gradient(var(--accent-gold) ${percentage}%, rgba(255,255,255,0.04) ${percentage}% 100%);">
                <img src="${escapeAttr(book.coverData || '')}" alt="${escapeAttr(book.name)}" loading="lazy">
            </div>
            <div class="stream-card-title">${escapeHtml(book.name)}</div>
        `;

        [diveScroller, libGrid, comicsGrid].forEach(mount => {
            if (!mount) return;
            const card = document.createElement('div');
            card.className = 'stream-card';
            card.innerHTML = htmlCardString;
            attachLongPressListener(card, book);
            mount.appendChild(card);
        });
    });

    const libCountEl = document.getElementById('lib-count');
    if (libCountEl) {
        libCountEl.textContent = `${books.length} CHANNELS INDEXED`;
    }
}

async function loadBookFromLibrary(bookId) {
    if (contextOverlay && contextOverlay.classList.contains('active')) return;

    const book = await localforage.getItem(bookId);
    if (!book || !book.binaryRef) return;

    EngineState.renderGeneration++;
    EngineState.currentActiveBookId = bookId;
    EngineState.currentPage = book.currentPage || 1;

    const runtimeTitleEl = document.getElementById('runtime-document-title');
    if (runtimeTitleEl) runtimeTitleEl.textContent = book.name;

    if (mainHeader) mainHeader.style.display = 'none';
    if (mainNav) mainNav.style.display = 'none';

    try {
        const fileName = (book.binaryRef.name || '').toLowerCase();
        if (fileName.endsWith('.pdf')) {
            EngineState.fileType = 'PDF';
            const arrayBuffer = await book.binaryRef.arrayBuffer();
            EngineState.pdfDocumentInstance = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
            EngineState.totalPages = EngineState.pdfDocumentInstance.numPages;
        } else {
            EngineState.fileType = 'CBZ';
            EngineState.zipEntries = [];
            const zip = await JSZip.loadAsync(book.binaryRef);
            zip.forEach((path, entry) => {
                if (!entry.dir && /\.(png|jpg|jpeg|webp)$/i.test(entry.name)) {
                    EngineState.zipEntries.push(entry);
                }
            });
            EngineState.zipEntries.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
            EngineState.totalPages = EngineState.zipEntries.length;
        }

        book.totalPages = EngineState.totalPages;
        await localforage.setItem(bookId, book);

        applyReaderLayoutMode(EngineState.layoutMode, false);
        if (readerView) readerView.classList.add('active-view');
        if (readerHeader) readerHeader.classList.remove('hidden');
        if (readerFooter) readerFooter.classList.remove('hidden');

        await renderActivePage({ resetScroll: true });
    } catch (err) {
        console.error("Error launching viewport core stream:", err);
        document.getElementById('close-comic-btn')?.click();
    }
}

// --- Reader Engine Methods ---
async function getCbzPageUrl(pageIndex) {
    if (pageIndex < 0 || pageIndex >= EngineState.totalPages) return null;
    if (EngineState.cachedBlobUrls[pageIndex]) return EngineState.cachedBlobUrls[pageIndex];

    const entry = EngineState.zipEntries[pageIndex];
    if (!entry) return null;

    try {
        const blob = await entry.async("blob");
        const url = URL.createObjectURL(blob);
        EngineState.cachedBlobUrls[pageIndex] = url;
        return url;
    } catch (err) {
        console.error(`Extraction failure at page index ${pageIndex}:`, err);
        return null;
    }
}

async function populatePagePickerGrid() {
    if (!readerPagePicker) return;
    readerPagePicker.innerHTML = '';

    for (let i = 1; i <= EngineState.totalPages; i++) {
        const item = document.createElement('div');
        item.className = `picker-grid-item ${i === EngineState.currentPage ? 'active' : ''}`;
        item.setAttribute('data-page-index', i);

        const imgEl = document.createElement('img');
        imgEl.alt = `Thumbnail page ${i}`;

        const spanEl = document.createElement('span');
        spanEl.textContent = i;

        item.appendChild(imgEl);
        item.appendChild(spanEl);
        readerPagePicker.appendChild(item);

        lazyLoadGridThumbnail(i - 1, imgEl);

        item.onclick = (e) => {
            e.stopPropagation();
            EngineState.currentPage = i;
            renderActivePage({ resetScroll: true });
            readerPagePicker?.classList.add('display-none');
            if (togglePickerBtn) togglePickerBtn.textContent = "BROWSE";
            EngineState.isPickerOpen = false;
        };
    }
}

async function lazyLoadGridThumbnail(pageIndex, imgElement) {
    if (EngineState.fileType === 'CBZ') {
        const url = await getCbzPageUrl(pageIndex);
        if (imgElement && url) imgElement.src = url;
    } else if (EngineState.fileType === 'PDF' && EngineState.pdfDocumentInstance) {
        if (EngineState.pickerThumbnails[pageIndex]) {
            imgElement.src = EngineState.pickerThumbnails[pageIndex];
            return;
        }
        try {
            const page = await EngineState.pdfDocumentInstance.getPage(pageIndex + 1);
            const viewport = page.getViewport({ scale: 0.25 });
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            canvas.height = viewport.height;
            canvas.width = viewport.width;
            await page.render({ canvasContext: ctx, viewport: viewport }).promise;
            const dataUrl = canvas.toDataURL('image/jpeg', 0.6);
            EngineState.pickerThumbnails[pageIndex] = dataUrl;
            imgElement.src = dataUrl;
        } catch (e) {
            console.error("PDF thumbnail rendering error:", e);
        }
    }
}

async function renderPdfPageSmoothly(pageNumber, generationId) {
    if (!EngineState.pdfDocumentInstance || !canvasTarget || !canvasContext) return;

    if (EngineState.activePdfRenderTask) {
        try { EngineState.activePdfRenderTask.cancel(); } catch (_) {}
        EngineState.activePdfRenderTask = null;
    }

    const page = await EngineState.pdfDocumentInstance.getPage(pageNumber);
    if (generationId !== EngineState.renderGeneration) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const baseScale = EngineState.layoutMode === 'landscape'
        ? (window.innerWidth < 768 ? 1.75 : 2.25)
        : (window.innerWidth < 768 ? 1.4 : 2.0);

    const viewport = page.getViewport({ scale: baseScale * dpr });
    canvasTarget.width = Math.floor(viewport.width);
    canvasTarget.height = Math.floor(viewport.height);
    canvasTarget.style.width = `${Math.floor(viewport.width / dpr)}px`;
    canvasTarget.style.height = `${Math.floor(viewport.height / dpr)}px`;

    const renderTask = page.render({
        canvasContext: canvasContext,
        viewport: viewport
    });
    EngineState.activePdfRenderTask = renderTask;

    try {
        await renderTask.promise;
    } catch (err) {
        if (err?.name !== 'RenderingCancelledException') {
            console.error('PDF presentation exception:', err);
        }
    } finally {
        if (EngineState.activePdfRenderTask === renderTask) {
            EngineState.activePdfRenderTask = null;
        }
    }
}

async function renderActivePage({ resetScroll = true } = {}) {
    if (EngineState.totalPages === 0) return;

    const generationId = ++EngineState.renderGeneration;

    if (EngineState.currentPage > EngineState.totalPages) EngineState.currentPage = EngineState.totalPages;
    if (EngineState.currentPage < 1) EngineState.currentPage = 1;

    if (pageCounter) pageCounter.textContent = `PAGE ${EngineState.currentPage} / ${EngineState.totalPages}`;
    if (progressIndicator) progressIndicator.style.width = `${(EngineState.currentPage / EngineState.totalPages) * 100}%`;

    if (prevBtn) prevBtn.disabled = EngineState.currentPage === 1;
    if (nextBtn) nextBtn.disabled = EngineState.currentPage === EngineState.totalPages;

    if (resetScroll && readerTapZone) {
        readerTapZone.scrollTop = 0;
    }

    if (EngineState.currentActiveBookId) {
        try {
            const currentBook = await localforage.getItem(EngineState.currentActiveBookId);
            if (currentBook) {
                currentBook.currentPage = EngineState.currentPage;
                await localforage.setItem(EngineState.currentActiveBookId, currentBook);
            }
        } catch (dbErr) {
            console.error("LocalForage Sync Error:", dbErr);
        }
    }

    if (EngineState.fileType === 'CBZ') {
        canvasTarget?.classList.remove('active');

        const pageUrl = await getCbzPageUrl(EngineState.currentPage - 1);
        if (generationId !== EngineState.renderGeneration) return;

        if (pageUrl && imgTarget) {
            imgTarget.classList.add('active');
            imgTarget.src = pageUrl;

            // Preload adjacent pages in background
            if (EngineState.currentPage < EngineState.totalPages) {
                getCbzPageUrl(EngineState.currentPage);
            }
            if (EngineState.currentPage > 1) {
                getCbzPageUrl(EngineState.currentPage - 2);
            }
        } else {
            imgTarget?.classList.remove('active');
        }
    } else if (EngineState.fileType === 'PDF') {
        imgTarget?.classList.remove('active');
        canvasTarget?.classList.add('active');
        await renderPdfPageSmoothly(EngineState.currentPage, generationId);
    }
}