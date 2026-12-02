// --- Constants & Configuration ---

const MOCK_API_PATH = './mock_api.json';

const characterWikiPool = ["Rogue", "Gambit", "Psylocke", "Beast", "Jean Grey", "Archangel", "Iceman", "Spawn"];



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



// --- Structural Engine Context State State Machine ---

const EngineState = {

currentActiveBookId: null,

fileType: null,

totalPages: 0,

currentPage: 1,

zipEntries: [],

cachedBlobUrls: {},

pickerThumbnails: {},

pdfDocumentInstance: null,

isRenderingPdf: false,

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



// --- Global Drawer Handler ---

window.closeCharacterDrawer = function() {

if (characterDrawerOverlay) {

characterDrawerOverlay.classList.remove('active');

}

};



// --- Pipeline Orchestration Startup Initialization ---

window.addEventListener('DOMContentLoaded', async () => {

if (window.pdfjsLib) {

pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js';

}


await primeMockDatabaseCache();

fetchSpotlightCharacterWiki();

initializeCharacterSearchEngine();

initializeHomeWikiCardTrigger();

setupBasicNavigationDOM();

renderAllLibraryShelves();

});



async function primeMockDatabaseCache() {

if (globalMockApiCache) return globalMockApiCache;

try {

const response = await fetch(MOCK_API_PATH);

if (!response.ok) throw new Error(`HTTP network fault code status: ${response.status}`);

const rawText = await response.text();

globalMockApiCache = JSON.parse(rawText);

} catch (error) {

console.warn("SPCK File system access detected. Activating default fallback schema registry arrays.");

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

// Use key suffix or char.id to ensure uniqueness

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

// Pass the exact lookup key to ensure profile details load correctly even if internal IDs overlap

card.onclick = () => fetchCharacterProfileDetails(char._lookupKey);



const imageSource = char.image?.medium_url || char.image?.super_url ||

`data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='60' height='60' viewBox='0 0 100 100'><rect width='100%' height='100%' fill='%230E0E10'/><text x='50%' y='55%' font-size='10' fill='%23D4AF37' text-anchor='middle'>${char.name ? char.name[0] : 'C'}</text></svg>`;



card.innerHTML = `

<img src="${imageSource}" alt="${char.name || 'Character'}">

<div class="char-card-info">

<h4>${char.name || 'UNKNOWN RECORD'}</h4>

<p>${char.deck || char.description || 'No database summary deck assigned.'}</p>

</div>

`;

mountEl.appendChild(card);

});

});

}



async function fetchCharacterProfileDetails(identifier) {

const dataMatrix = await primeMockDatabaseCache();

// Try looking up directly by profile key first, then fallback to matching internal character id

let targetKey = `profile_details_${identifier}`;

let detailsMock = dataMatrix[targetKey];



if (!detailsMock) {

for (const key in dataMatrix) {

if (key.startsWith("profile_details_") && dataMatrix[key]?.character?.id == identifier) {

detailsMock = dataMatrix[key];

break;

}

}

}



if (!detailsMock || !detailsMock.character) {

alert(`Registry object index boundary exception targeting identifier: ${identifier}`);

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



/*function renderCharacterProfileDrawer(character) {

const mount = document.getElementById('drawerContentMount');

if (!mount || !character) return;



// Safely map issues with thumbnail support

const targetIssues = character.issues || [];

const issuesHTML = targetIssues.map(i => {

const imgUrl = i.image?.medium_url || i.image?.super_url || '';

return `

<div class="drawer-grid-item">

${imgUrl ? `<img src="${imgUrl}" alt="${i.name || 'Issue'}" style="width:100%; aspect-ratio:2/3; object-fit:cover; border-radius:2px; margin-bottom:6px;">` : ''}

<strong>${i.name || "Untitled Issue"}</strong>

<span>${i.cover_date || 'Key Run'}</span>

</div>

`;

}).join('');



// Safely map volumes with thumbnail support

const targetVolumes = character.volumes || [];

const volumesHTML = targetVolumes.map(v => {

const imgUrl = v.image?.medium_url || v.image?.super_url || '';

return `

<div class="drawer-grid-item">

${imgUrl ? `<img src="${imgUrl}" alt="${v.name || 'Volume'}" style="width:100%; aspect-ratio:2/3; object-fit:cover; border-radius:2px; margin-bottom:6px;">` : ''}

<strong>${v.name || "Volume RUN"}</strong>

<span>Core Arc</span>

</div>

`;

}).join('');



// Safely map story arcs with thumbnail support

const targetArcs = character.story_arcs || [];

const arcsHTML = targetArcs.map(a => {

const imgUrl = a.image?.medium_url || a.image?.super_url || '';

return `

<div class="drawer-grid-item">

${imgUrl ? `<img src="${imgUrl}" alt="${a.name || 'Story Arc'}" style="width:100%; aspect-ratio:2/3; object-fit:cover; border-radius:2px; margin-bottom:6px;">` : ''}

<strong>${a.name || "Story Arc"}</strong>

<span>Event Track</span>

</div>

`;

}).join('');



const computedSrc = character.image?.super_url || character.image?.medium_url ||

`data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='110' height='150' viewBox='0 0 100 100'><rect width='100%' height='100%' fill='%23050506'/><text x='50%' y='52%' font-size='10' fill='%23F5F5F7' text-anchor='middle'>${character.name ? character.name.substring(0,3).toUpperCase() : 'CHR'}</text></svg>`;



mount.innerHTML = `

<div class="drawer-hero-profile">

<img src="${computedSrc}" alt="${character.name || 'Wiki Object'}">

<div class="drawer-profile-bio">

<h3>${character.name || 'UNRESOLVED'} ${character.real_name ? `(${character.real_name})` : ''}</h3>

<p>${character.description || character.deck || 'No descriptive summary cataloged.'}</p>

</div>

</div>

${issuesHTML ? `<div class="drawer-detail-section"><h5>Key Historic Chronicles</h5><div class="drawer-grid-list">${issuesHTML}</div></div>` : ''}

${volumesHTML ? `<div class="drawer-detail-section"><h5>Affiliated Publication Run Volumes</h5><div class="drawer-grid-list">${volumesHTML}</div></div>` : ''}

${arcsHTML ? `<div class="drawer-detail-section"><h5>Major Story Arcs</h5><div class="drawer-grid-list">${arcsHTML}</div></div>` : ''}

`;



if (characterDrawerOverlay) characterDrawerOverlay.classList.add('active');

}*/

function renderCharacterProfileDrawer(character) {

const mount = document.getElementById('drawerContentMount');

if (!mount || !character) return;



// Initialize global store for click retrieval

window._drawerDataStore = {};



// 1. Issues Markup with Image Support & Click Mapping

const targetIssues = character.issues || [];

const issuesHTML = targetIssues.map((i, index) => {

const imgUrl = i.image?.medium_url || i.image?.super_url || '';

const itemId = `issue-${index}`;

window._drawerDataStore[itemId] = i;

return `

<div class="drawer-grid-item clickable-item" data-item-id="${itemId}">

${imgUrl ? `<img src="${imgUrl}" alt="${i.name || 'Issue'}" style="width:100%; aspect-ratio:2/3; object-fit:cover; border-radius:2px; margin-bottom:6px;">` : ''}

<strong>${i.name || "Untitled Issue"}</strong>

<span>${i.cover_date || 'Key Run'}</span>

</div>

`;

}).join('');



// 2. Volumes Markup with Image Support & Click Mapping

const targetVolumes = character.volumes || [];

const volumesHTML = targetVolumes.map((v, index) => {

const imgUrl = v.image?.medium_url || v.image?.super_url || '';

const itemId = `volume-${index}`;

window._drawerDataStore[itemId] = v;

return `

<div class="drawer-grid-item clickable-item" data-item-id="${itemId}">

${imgUrl ? `<img src="${imgUrl}" alt="${v.name || 'Volume'}" style="width:100%; aspect-ratio:2/3; object-fit:cover; border-radius:2px; margin-bottom:6px;">` : ''}

<strong>${v.name || "Volume RUN"}</strong>

<span>Core Arc</span>

</div>

`;

}).join('');



// 3. Story Arcs Markup with Image Support & Click Mapping

const targetArcs = character.story_arcs || [];

const arcsHTML = targetArcs.map((a, index) => {

const imgUrl = a.image?.medium_url || a.image?.super_url || '';

const itemId = `arc-${index}`;

window._drawerDataStore[itemId] = a;

return `

<div class="drawer-grid-item clickable-item" data-item-id="${itemId}">

${imgUrl ? `<img src="${imgUrl}" alt="${a.name || 'Story Arc'}" style="width:100%; aspect-ratio:2/3; object-fit:cover; border-radius:2px; margin-bottom:6px;">` : ''}

<strong>${a.name || "Story Arc"}</strong>

<span>Event Track</span>

</div>

`;

}).join('');



const computedSrc = character.image?.super_url || character.image?.medium_url ||

`data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='110' height='150' viewBox='0 0 100 100'><rect width='100%' height='100%' fill='%23050506'/><text x='50%' y='52%' font-size='10' fill='%23F5F5F7' text-anchor='middle'>${character.name ? character.name.substring(0,3).toUpperCase() : 'CHR'}</text></svg>`;



mount.innerHTML = `

<div class="drawer-hero-profile">

<img src="${computedSrc}" alt="${character.name || 'Wiki Object'}">

<div class="drawer-profile-bio">

<h3>${character.name || 'UNRESOLVED'} ${character.real_name ? `(${character.real_name})` : ''}</h3>

<p>${character.description || character.deck || 'No descriptive summary cataloged.'}</p>

</div>

</div>

${issuesHTML ? `<div class="drawer-detail-section"><h5>Key Historic Chronicles</h5><div class="drawer-grid-list">${issuesHTML}</div></div>` : ''}

${volumesHTML ? `<div class="drawer-detail-section"><h5>Affiliated Publication Run Volumes</h5><div class="drawer-grid-list">${volumesHTML}</div></div>` : ''}

${arcsHTML ? `<div class="drawer-detail-section"><h5>Major Story Arcs</h5><div class="drawer-grid-list">${arcsHTML}</div></div>` : ''}

`;



// Attach click listeners to each rendered grid card to show details

mount.querySelectorAll('.clickable-item').forEach(card => {

card.addEventListener('click', () => {

const id = card.getAttribute('data-item-id');

const data = window._drawerDataStore && window._drawerDataStore[id];

if (data) {

const title = data.name || "Details";

const dateInfo = data.cover_date ? `Release Date: ${data.cover_date}\n\n` : '';

const description = data.deck || data.description || "No additional metadata summary recorded for this index entry.";

alert(`[DATABASE RECORD]\n\n${title}\n${dateInfo}${description}`);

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

let character = null;

const allLoadedCharacters = [];



for (const key in dataMatrix) {

if (key.startsWith("profile_details_") && dataMatrix[key] && dataMatrix[key].character) {

allLoadedCharacters.push(dataMatrix[key].character);

}

}



character = allLoadedCharacters.find(c => c.name && c.name.toLowerCase().includes(nameTarget.toLowerCase()));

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

`Real Name Designation: ${character.real_name || "Unverified Matrix"}`,

`First Historical Debut: ${character.first_appearance || "Unverified Catalog Entry"}`,

`Publisher Vector: ${character.publisher || "Independent Asset"}`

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



function setupBasicNavigationDOM() {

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



if (readerTapZone) {

readerTapZone.addEventListener('click', (e) => {

if (!EngineState.isPickerOpen) {

const clickX = e.clientX;

const w = window.innerWidth;

const leftZone = w * 0.30;

const rightZone = w * 0.70;



if (clickX <= leftZone) {

if (EngineState.currentPage > 1) { EngineState.currentPage--; renderActivePage(); }

} else if (clickX >= rightZone) {

if (EngineState.currentPage < EngineState.totalPages) { EngineState.currentPage++; renderActivePage(); }

} else {

if (readerHeader) readerHeader.classList.toggle('hidden');

if (readerFooter) readerFooter.classList.toggle('hidden');

}

}

});

}



if (togglePickerBtn) {

togglePickerBtn.addEventListener('click', async () => {

EngineState.isPickerOpen = !EngineState.isPickerOpen;

if (EngineState.isPickerOpen) {

if (readerPagePicker) readerPagePicker.classList.remove('display-none');

togglePickerBtn.textContent = "READER";

await populatePagePickerGrid();

} else {

if (readerPagePicker) readerPagePicker.classList.add('display-none');

togglePickerBtn.textContent = "BROWSE";

}

});

}



if (timelineScrub) {

timelineScrub.addEventListener('click', (e) => {

const rect = timelineScrub.getBoundingClientRect();

const clickPosition = (e.clientX - rect.left) / rect.width;

const targetedPage = Math.max(1, Math.min(EngineState.totalPages, Math.round(clickPosition * EngineState.totalPages)));

EngineState.currentPage = targetedPage;

renderActivePage();

});

}



const closeComicBtn = document.getElementById('close-comic-btn');

if (closeComicBtn) {

closeComicBtn.addEventListener('click', () => {

if (readerView) readerView.classList.remove('active-view');

if (readerHeader) readerHeader.classList.add('hidden');

if (readerFooter) readerFooter.classList.add('hidden');

if (readerPagePicker) readerPagePicker.classList.add('display-none');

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

prevBtn.addEventListener('click', (e) => { e.stopPropagation(); if (EngineState.currentPage > 1) { EngineState.currentPage--; renderActivePage(); } });

}

if (nextBtn) {

nextBtn.addEventListener('click', (e) => { e.stopPropagation(); if (EngineState.currentPage < EngineState.totalPages) { EngineState.currentPage++; renderActivePage(); } });

}



window.addEventListener('keydown', (e) => {

if (!readerView || !readerView.classList.contains('active-view')) return;

if (e.key === 'ArrowRight' || e.key === ' ') {

if (EngineState.currentPage < EngineState.totalPages) { EngineState.currentPage++; renderActivePage(); }

} else if (e.key === 'ArrowLeft') {

if (EngineState.currentPage > 1) { EngineState.currentPage--; renderActivePage(); }

}

});

}



if (fileInput) {

fileInput.addEventListener('change', async (e) => {

const file = e.target.files[0];

if (!file) return;

const fileId = 'book_' + Date.now();

let coverDataUrl = '';



if (globalMetaTrack) globalMetaTrack.textContent = "INGESTING ACTIVE MATRIX...";



try {

if (file.name.toLowerCase().endsWith('.pdf')) {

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

} else if (file.name.toLowerCase().endsWith('.cbz') || file.name.toLowerCase().endsWith('.cbr')) {

const zip = await JSZip.loadAsync(file);

let imgEntries = [];

zip.forEach((path, entry) => {

if (!entry.dir && /\.(png|jpg|jpeg|webp)$/i.test(entry.name)) imgEntries.push(entry);

});

imgEntries.sort((a, b) => a.name.localeCompare(b.name));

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

console.error("Import Error: ", err);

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



const cleanTimerState = () => { if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; } };



const onPressStart = (clientX, clientY) => {

if (contextOverlay && contextOverlay.classList.contains('active')) return;

isLongPressActionFired = false;

isScrolling = false;

startX = clientX;

startY = clientY;

cleanTimerState();

pressTimer = setTimeout(() => { isLongPressActionFired = true; triggerContextMenu(book); }, 600);

};



const onPressMove = (clientX, clientY) => {

const deltaX = Math.abs(clientX - startX);

const deltaY = Math.abs(clientY - startY);

if (deltaX > 10 || deltaY > 10) { isScrolling = true; cleanTimerState(); }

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

} else if (!isScrolling) {

if (contextOverlay && !contextOverlay.classList.contains('active')) {

loadBookFromLibrary(book.id);

}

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

let books = [];


for (let key of keys) {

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

const percentage = book.totalPages > 0 ? (book.currentPage / book.totalPages) * 100 : 0;


const htmlCardString = `

<div class="stream-thumbnail-wrapper" style="background: conic-gradient(var(--accent-gold) ${percentage}%, rgba(255,255,255,0.04) ${percentage}% 100%);">

<img src="${book.coverData || ''}" loading="lazy">

</div>

<div class="stream-card-title">${book.name}</div>

`;



if (diveScroller) {

const shelfCard = document.createElement('div');

shelfCard.className = 'stream-card';

shelfCard.innerHTML = htmlCardString;

attachLongPressListener(shelfCard, book);

diveScroller.appendChild(shelfCard);

}



if (libGrid) {

const gridCard = document.createElement('div');

gridCard.className = 'stream-card';

gridCard.innerHTML = htmlCardString;

attachLongPressListener(gridCard, book);

libGrid.appendChild(gridCard);

}



if (comicsGrid) {

const comicCard = document.createElement('div');

comicCard.className = 'stream-card';

comicCard.innerHTML = htmlCardString;

attachLongPressListener(comicCard, book);

comicsGrid.appendChild(comicCard);

}

});



const libCountEl = document.getElementById('lib-count');

if (libCountEl) {

libCountEl.textContent = `${books.length} CHANNELS INDEXED`;

}

}



async function loadBookFromLibrary(bookId) {

if (contextOverlay && contextOverlay.classList.contains('active')) return;


const book = await localforage.getItem(bookId);

if (!book) return;



EngineState.currentActiveBookId = bookId;

EngineState.currentPage = book.currentPage || 1;


const runtimeTitleEl = document.getElementById('runtime-document-title');

if (runtimeTitleEl) runtimeTitleEl.textContent = book.name;



if (mainHeader) mainHeader.style.display = 'none';

if (mainNav) mainNav.style.display = 'none';



try {

if (book.binaryRef.name.toLowerCase().endsWith('.pdf')) {

EngineState.fileType = 'PDF';

const arrayBuffer = await book.binaryRef.arrayBuffer();

EngineState.pdfDocumentInstance = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

EngineState.totalPages = EngineState.pdfDocumentInstance.numPages;

} else {

EngineState.fileType = 'CBR';

EngineState.zipEntries = [];

const zip = await JSZip.loadAsync(book.binaryRef);

zip.forEach((path, entry) => {

if (!entry.dir && /\.(png|jpg|jpeg|webp)$/i.test(entry.name)) EngineState.zipEntries.push(entry);

});

EngineState.zipEntries.sort((a, b) => a.name.localeCompare(b.name));

EngineState.totalPages = EngineState.zipEntries.length;

}



book.totalPages = EngineState.totalPages;

await localforage.setItem(bookId, book);



if (readerView) readerView.classList.add('active-view');

if (readerHeader) readerHeader.classList.remove('hidden');

if (readerFooter) readerFooter.classList.remove('hidden');


renderActivePage();

} catch (err) {

console.error("Error launching viewport core stream:", err);

const closeBtn = document.getElementById('close-comic-btn');

if (closeBtn) closeBtn.click();

}

}



// --- Reader Engine Methods ---

async function getCbrPageUrl(pageIndex) {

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

console.error(`Extraction Failure at page index ${pageIndex}:`, err);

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

renderActivePage();

if (readerPagePicker) readerPagePicker.classList.add('display-none');

if (togglePickerBtn) togglePickerBtn.textContent = "READER";

EngineState.isPickerOpen = false;

};

}

}



async function lazyLoadGridThumbnail(pageIndex, imgElement) {

if (EngineState.fileType === 'CBR') {

const url = await getCbrPageUrl(pageIndex);

if (imgElement && url) imgElement.src = url;

} else if (EngineState.fileType === 'PDF') {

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

} catch(e) {

console.error("PDF Thumbnail rendering error exception:", e);

}

}

}



async function renderActivePage() {

if (EngineState.totalPages === 0) return;



if (EngineState.currentPage > EngineState.totalPages) EngineState.currentPage = EngineState.totalPages;

if (EngineState.currentPage < 1) EngineState.currentPage = 1;



if (pageCounter) pageCounter.textContent = `PAGE ${EngineState.currentPage} / ${EngineState.totalPages}`;

if (progressIndicator) progressIndicator.style.width = `${(EngineState.currentPage / EngineState.totalPages) * 100}%`;



if (prevBtn) prevBtn.disabled = EngineState.currentPage === 1;

if (nextBtn) nextBtn.disabled = EngineState.currentPage === EngineState.totalPages;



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



if (EngineState.fileType === 'CBR') {

if (canvasTarget) canvasTarget.classList.remove('active');


const pageUrl = await getCbrPageUrl(EngineState.currentPage - 1);

if (pageUrl) {

if (imgTarget) {

imgTarget.classList.add('active');

imgTarget.src = pageUrl;

}

const nextIndex = EngineState.currentPage;

if (nextIndex < EngineState.totalPages) getCbrPageUrl(nextIndex);

} else {

if (imgTarget) imgTarget.classList.remove('active');

}

}

else if (EngineState.fileType === 'PDF') {

if (EngineState.isRenderingPdf) return;

EngineState.isRenderingPdf = true;



if (imgTarget) imgTarget.classList.remove('active');

if (canvasTarget) canvasTarget.classList.add('active');


try {

const page = await EngineState.pdfDocumentInstance.getPage(EngineState.currentPage);

const optimalScale = window.innerWidth < 768 ? 1.4 : 2.0;

const viewport = page.getViewport({ scale: optimalScale });


if (canvasTarget) {

canvasTarget.height = viewport.height;

canvasTarget.width = viewport.width;

}

if (canvasContext) {

await page.render({ canvasContext: canvasContext, viewport: viewport }).promise;

}

} catch(e) {

console.error("PDF presentation exception thrown:", e);

} finally {

EngineState.isRenderingPdf = false;

}

}

}

/* --- Theme Switcher Engine --- */
const APP_THEMES = [
    { id: "luxury", name: "Luxury Minimalist", tag: "Gold / Obsidian", file: "style.css" },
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
        card.innerHTML = `<strong>${theme.name}</strong><span>${theme.tag}</span>`;
        card.addEventListener("click", () => applyTheme(theme));
        gridMount.appendChild(card);
    });

    const initialTheme = APP_THEMES.find((t) => t.file === savedFile) || APP_THEMES[0];
    applyTheme(initialTheme);
}

initThemeSwitcher();