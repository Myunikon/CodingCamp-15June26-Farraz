/* ═══════════════════════════════════════════════════════════
   Meridian Life Dashboard  — app.js
   Vanilla ES6+, localStorage only, zero dependencies
═══════════════════════════════════════════════════════════ */

'use strict';

/* ─── Storage Keys ─────────────────────────────────────── */
const KEY_TODOS  = 'dashboard_todos';
const KEY_LINKS  = 'dashboard_links';
const KEY_THEME  = 'dashboard_theme';

/* ─── Default starter links ────────────────────────────── */
const DEFAULT_LINKS = [
  { id: uid(), title: 'GitHub',   url: 'https://github.com'    },
  { id: uid(), title: 'MDN',      url: 'https://developer.mozilla.org' },
  { id: uid(), title: 'Excalidraw', url: 'https://excalidraw.com' },
];

/* ─── Utility ───────────────────────────────────────────── */
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}

function save(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

/* Normalize for duplicate detection */
function normalise(str) { return str.trim().toLowerCase(); }

/* ─── State ─────────────────────────────────────────────── */
let todos    = load(KEY_TODOS, []);
let links    = load(KEY_LINKS, null) ?? (save(KEY_LINKS, DEFAULT_LINKS), DEFAULT_LINKS);
let sortMode = 'status';  // status | alpha | created
let editId   = null;       // task id currently being edited

/* ─── Pomodoro state ────────────────────────────────────── */
let pomoTotalSeconds = 25 * 60; // mutable — user can change before starting
let pomoSecondsLeft  = pomoTotalSeconds;
let pomoInterval     = null;
let pomoRunning      = false;

/* ═══════════════════════════════════════════════════════════
   FEATURE 1 — Dynamic Greeting & Clock
═══════════════════════════════════════════════════════════ */
const elGreeting  = document.getElementById('greeting');
const elClockTime = document.getElementById('clock-time');
const elClockDate = document.getElementById('clock-date');

const DAYS   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const MONTHS = ['January','February','March','April','May','June',
                'July','August','September','October','November','December'];

function getGreeting(h) {
  if (h >= 5  && h < 12) return 'Good morning';
  if (h >= 12 && h < 17) return 'Good afternoon';
  if (h >= 17 && h < 22) return 'Good evening';
  return 'Good night';
}

function padTwo(n) { return String(n).padStart(2, '0'); }

function tickClock() {
  const now = new Date();
  const h = now.getHours(), m = now.getMinutes(), s = now.getSeconds();

  elClockTime.textContent = `${padTwo(h)}:${padTwo(m)}:${padTwo(s)}`;
  elClockDate.textContent = `${DAYS[now.getDay()]}, ${MONTHS[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
  elGreeting.textContent  = getGreeting(h);
}

tickClock();
setInterval(tickClock, 1000);


/* ═══════════════════════════════════════════════════════════
   FEATURE 5 — Theme Engine (must init early, before render)
═══════════════════════════════════════════════════════════ */
const elHtml        = document.documentElement;
const elThemeToggle = document.getElementById('themeToggle');
const elThemeLabel  = document.getElementById('themeLabel');

function applyTheme(theme) {
  elHtml.setAttribute('data-theme', theme);
  elThemeLabel.textContent = theme === 'dark' ? 'Light' : 'Dark';
  save(KEY_THEME, theme);
}

// Init from storage (or system preference)
(function initTheme() {
  const stored = load(KEY_THEME, null);
  const preferred = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  applyTheme(stored ?? preferred);
})();

elThemeToggle.addEventListener('click', () => {
  const current = elHtml.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
});


/* ═══════════════════════════════════════════════════════════
   FEATURE 2 — Pomodoro Focus Timer
═══════════════════════════════════════════════════════════ */
const elPomoTime      = document.getElementById('pomoTime');
const elPomoToggle    = document.getElementById('pomoToggle');
const elPomoLabel     = document.getElementById('pomoToggleLabel');
const elPomoReset     = document.getElementById('pomoReset');
const elPomoStatus    = document.getElementById('pomoStatus');
const elPomoRing      = document.getElementById('pomoRing');
const elPomoSR        = document.getElementById('pomoSR');
const elPomoDuration  = document.getElementById('pomoDuration');
const iconPlay        = elPomoToggle.querySelector('.ico--play');
const iconPause       = elPomoToggle.querySelector('.ico--pause');

const RING_CIRCUM = 2 * Math.PI * 44; // 276.46

function renderPomoTime() {
  const m = Math.floor(pomoSecondsLeft / 60);
  const s = pomoSecondsLeft % 60;
  const display = `${padTwo(m)}:${padTwo(s)}`;
  elPomoTime.textContent = display;

  // ring — offset = circum * (1 - remaining / total)
  const offset = RING_CIRCUM * (1 - pomoSecondsLeft / pomoTotalSeconds);
  elPomoRing.style.strokeDashoffset = offset;

  // danger colour under 5 min
  elPomoRing.classList.toggle('danger', pomoSecondsLeft <= 300 && pomoSecondsLeft > 0);

  elPomoSR.textContent = `Timer at ${display}.`;
}

function setPomoUI(running) {
  iconPlay.hidden  =  running;
  iconPause.hidden = !running;
  elPomoLabel.textContent  = running ? 'Pause' : 'Start';
  elPomoToggle.setAttribute('aria-label', running ? 'Pause timer' : 'Start timer');
  elPomoStatus.textContent = running ? 'Running' : (pomoSecondsLeft === pomoTotalSeconds ? 'Ready' : 'Paused');
  elPomoStatus.className   = 'pomo-status' + (running ? ' running' : '');
  // lock duration controls while running
  elPomoDuration.querySelectorAll('.pomo-dur-btn').forEach(b => b.disabled = running);
  // lock spinner
  if (typeof syncSpinnerDisabled === 'function') syncSpinnerDisabled(running);
}

function pomoStart() {
  if (pomoRunning || pomoSecondsLeft === 0) return;
  pomoRunning = true;
  if (typeof closeSpinner === 'function') closeSpinner();
  setPomoUI(true);

  pomoInterval = setInterval(() => {
    pomoSecondsLeft--;
    renderPomoTime();

    if (pomoSecondsLeft === 0) {
      clearInterval(pomoInterval);
      pomoRunning = false;
      setPomoUI(false);
      elPomoStatus.textContent = 'Done!';
      elPomoStatus.className   = 'pomo-status done';
      setTimeout(() => alert('Focus session complete. Take a break!'), 100);
    }
  }, 1000);
}

function pomoPause() {
  if (!pomoRunning) return;
  clearInterval(pomoInterval);
  pomoRunning = false;
  setPomoUI(false);
}

function pomoReset() {
  clearInterval(pomoInterval);
  pomoRunning     = false;
  pomoSecondsLeft = pomoTotalSeconds;
  renderPomoTime();
  setPomoUI(false);
  elPomoStatus.textContent = 'Ready';
  elPomoStatus.className   = 'pomo-status';
}

/* ── Duration picker ─────────────────────────────────────── */
function setDuration(totalSeconds) {
  if (pomoRunning) return;
  const secs = Math.max(1, Math.min(5999, Math.floor(totalSeconds))); // max 99:59
  pomoTotalSeconds = secs;
  pomoSecondsLeft  = secs;
  renderPomoTime();
  syncSpinner(secs);
  setPomoUI(false);
  elPomoStatus.textContent = 'Ready';
  elPomoStatus.className   = 'pomo-status';
}

/* ── MM:SS Spinner (revealed by Custom chip) ─────────────── */
const elSpinner   = document.getElementById('pomoSpinner');
const elSpinnerWrap = document.getElementById('pomoSpinnerWrap');
const elSpMin     = document.getElementById('spMin');
const elSpSec     = document.getElementById('spSec');
const elSpMinUp   = document.getElementById('spMinUp');
const elSpMinDn   = document.getElementById('spMinDn');
const elSpSecUp   = document.getElementById('spSecUp');
const elSpSecDn   = document.getElementById('spSecDn');
const elCustomBtn = document.getElementById('pomoCustomBtn');

let spM = 25, spS = 0;
let spinnerOpen = false;

function syncSpinner(totalSeconds) {
  spM = Math.min(99, Math.floor(totalSeconds / 60));
  spS = totalSeconds % 60;
  renderSpinner();
}

function renderSpinner() {
  elSpMin.textContent = padTwo(spM);
  elSpSec.textContent = padTwo(spS);
}

function openSpinner() {
  spinnerOpen = true;
  elSpinnerWrap.classList.add('open');
  elSpinner.setAttribute('aria-hidden', 'false');
  syncSpinner(pomoTotalSeconds);
}

function closeSpinner() {
  spinnerOpen = false;
  elSpinnerWrap.classList.remove('open');
  elSpinner.setAttribute('aria-hidden', 'true');
}

function commitSpinner() {
  const total = spM * 60 + spS;
  if (total < 1) return;
  setDuration(total);
}

function spinnerStep(unit, delta) {
  if (pomoRunning) return;
  if (unit === 'm') {
    spM = (spM + delta + 100) % 100; // 0–99 min
  } else {
    spS = (spS + delta + 60) % 60;   // 0–59 sec
  }
  renderSpinner();
  commitSpinner();
}

// Active column highlight
[elSpMin, elSpSec].forEach(el => {
  el.addEventListener('click', () => {
    [elSpMin, elSpSec].forEach(e => e.classList.remove('active'));
    el.classList.add('active');
  });
});

// Wheel spin
function addWheelSpin(el, unit) {
  el.addEventListener('wheel', e => {
    e.preventDefault();
    spinnerStep(unit, e.deltaY < 0 ? 1 : -1);
  }, { passive: false });
}
addWheelSpin(elSpMin, 'm');
addWheelSpin(elSpSec, 's');

// Button clicks
elSpMinUp.addEventListener('click', () => spinnerStep('m',  1));
elSpMinDn.addEventListener('click', () => spinnerStep('m', -1));
elSpSecUp.addEventListener('click', () => spinnerStep('s',  1));
elSpSecDn.addEventListener('click', () => spinnerStep('s', -1));

// Keyboard arrow on focused value
[elSpMin, elSpSec].forEach(el => {
  el.addEventListener('keydown', e => {
    const unit = el === elSpMin ? 'm' : 's';
    if (e.key === 'ArrowUp')   { e.preventDefault(); spinnerStep(unit,  1); }
    if (e.key === 'ArrowDown') { e.preventDefault(); spinnerStep(unit, -1); }
  });
});

// Preset chips — set duration + hide spinner
elPomoDuration.querySelectorAll('.pomo-dur-btn:not(#pomoCustomBtn)').forEach(btn => {
  btn.addEventListener('click', () => {
    if (pomoRunning) return;
    elPomoDuration.querySelectorAll('.pomo-dur-btn').forEach(b => {
      b.classList.remove('active');
      b.setAttribute('aria-pressed', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-pressed', 'true');
    closeSpinner();
    setDuration(Number(btn.dataset.min) * 60);
  });
});

// Custom chip — toggle spinner
elCustomBtn.addEventListener('click', () => {
  if (pomoRunning) return;
  const wasOpen = spinnerOpen;
  elPomoDuration.querySelectorAll('.pomo-dur-btn').forEach(b => {
    b.classList.remove('active');
    b.setAttribute('aria-pressed', 'false');
  });
  if (!wasOpen) {
    elCustomBtn.classList.add('active');
    elCustomBtn.setAttribute('aria-pressed', 'true');
    openSpinner();
  }
  // second tap: close without marking any preset active
  else { closeSpinner(); }
});

// Lock spinner when timer running
function syncSpinnerDisabled(running) {
  elSpinnerWrap.classList.toggle('disabled', running);
  elSpinner.classList.toggle('disabled', running);
  [elSpMinUp, elSpMinDn, elSpSecUp, elSpSecDn].forEach(b => b.disabled = running);
}

renderSpinner();

elPomoToggle.addEventListener('click', () => {
  pomoRunning ? pomoPause() : pomoStart();
});

elPomoReset.addEventListener('click', pomoReset);

renderPomoTime(); // initial render


/* ═══════════════════════════════════════════════════════════
   FEATURE 3 — Advanced To-Do List
═══════════════════════════════════════════════════════════ */
const elTaskList  = document.getElementById('taskList');
const elTaskEmpty = document.getElementById('taskEmpty');
const elTaskForm  = document.getElementById('taskForm');
const elTaskInput = document.getElementById('taskInput');
const elTaskError = document.getElementById('taskError');

/* ── Sort helpers ────────────────────────────────────────── */
function getSortedTodos() {
  const copy = [...todos];
  if (sortMode === 'status') {
    return copy.sort((a, b) => Number(a.completed) - Number(b.completed));
  }
  if (sortMode === 'alpha') {
    return copy.sort((a, b) => a.text.localeCompare(b.text));
  }
  // created — newest first
  return copy.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

/* ── Render task list ────────────────────────────────────── */
function renderTodos(newId = null) {
  const sorted = getSortedTodos();
  elTaskList.innerHTML = '';
  elTaskEmpty.hidden = sorted.length > 0;

  sorted.forEach((todo, idx) => {
    const li = document.createElement('li');
    li.className = 'task-item' + (todo.completed ? ' completed' : '');
    if (todo.id === newId) li.classList.add('is-new');
    li.dataset.id = todo.id;
    li.style.setProperty('--i', idx);

    li.innerHTML = `
      <input
        type="checkbox"
        class="task-check"
        id="chk-${todo.id}"
        ${todo.completed ? 'checked' : ''}
        aria-label="Mark complete"
      />
      <label class="task-text" for="chk-${todo.id}">${escHtml(todo.text)}</label>
      <div class="task-actions">
        <button class="task-action-btn edit"   data-id="${todo.id}" aria-label="Edit task">
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
            <path d="M9 1.5l2.5 2.5-7 7H2v-2.5l7-7z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
          </svg>
        </button>
        <button class="task-action-btn delete" data-id="${todo.id}" aria-label="Delete task">
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
            <path d="M2 3.5h9M5 3.5V2.5h3v1M4.5 3.5l.5 7h3l.5-7" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      </div>
    `;

    // checkbox toggle
    li.querySelector('.task-check').addEventListener('change', () => toggleTodo(todo.id));
    // double-click text to edit
    li.querySelector('.task-text').addEventListener('dblclick', () => openEditModal(todo.id));
    // action buttons
    li.querySelector('.edit').addEventListener('click',   () => openEditModal(todo.id));
    li.querySelector('.delete').addEventListener('click', () => deleteTodo(todo.id, li));

    elTaskList.appendChild(li);
  });
}

/* ── HTML escape ─────────────────────────────────────────── */
function escHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

/* ── Show/hide error ─────────────────────────────────────── */
function showError(el, msg) {
  el.textContent = msg;
  el.classList.add('visible');
}
function clearError(el) {
  el.textContent = '';
  el.classList.remove('visible');
}

/* ── CRUD operations ─────────────────────────────────────── */
function addTodo(text) {
  const norm = normalise(text);
  if (!norm) { showError(elTaskError, 'Task cannot be empty.'); return false; }

  const duplicate = todos.some(t => normalise(t.text) === norm);
  if (duplicate) { showError(elTaskError, 'That task already exists.'); return false; }

  const newId = uid();
  todos.unshift({ id: newId, text: text.trim(), completed: false, createdAt: new Date().toISOString() });
  save(KEY_TODOS, todos);
  clearError(elTaskError);
  renderTodos(newId);
  return true;
}

function toggleTodo(id) {
  const t = todos.find(t => t.id === id);
  if (!t) return;
  t.completed = !t.completed;
  save(KEY_TODOS, todos);
  renderTodos();
}

function deleteTodo(id, liEl) {
  liEl.classList.add('removing');
  liEl.addEventListener('animationend', () => {
    todos = todos.filter(t => t.id !== id);
    save(KEY_TODOS, todos);
    renderTodos();
  }, { once: true });
}

function updateTodo(id, newText) {
  const norm = normalise(newText);
  if (!norm) { showError(elEditError, 'Task cannot be empty.'); return false; }

  const duplicate = todos.some(t => normalise(t.text) === norm && t.id !== id);
  if (duplicate) { showError(elEditError, 'That task already exists.'); return false; }

  const t = todos.find(t => t.id === id);
  if (!t) return false;
  t.text = newText.trim();
  save(KEY_TODOS, todos);
  clearError(elEditError);
  renderTodos();
  return true;
}

/* ── Add form ────────────────────────────────────────────── */
elTaskForm.addEventListener('submit', e => {
  e.preventDefault();
  const val = elTaskInput.value;
  if (addTodo(val)) elTaskInput.value = '';
});

elTaskInput.addEventListener('input', () => clearError(elTaskError));

/* ── Sort buttons ────────────────────────────────────────── */
document.querySelectorAll('.sort-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.sort-btn').forEach(b => {
      b.classList.remove('active');
      b.setAttribute('aria-pressed', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-pressed', 'true');
    sortMode = btn.dataset.sort;
    renderTodos();
  });
});


/* ═══════════════════════════════════════════════════════════
   EDIT MODAL
═══════════════════════════════════════════════════════════ */
const elEditModal = document.getElementById('editModal');
const elEditForm  = document.getElementById('editForm');
const elEditInput = document.getElementById('editInput');
const elEditError = document.getElementById('editError');
const elCloseEdit = document.getElementById('closeEditModal');

function openEditModal(id) {
  const t = todos.find(t => t.id === id);
  if (!t) return;
  editId = id;
  elEditInput.value = t.text;
  clearError(elEditError);
  elEditModal.showModal();
  // focus input after open transition
  requestAnimationFrame(() => elEditInput.focus());
}

function closeEditModal() {
  editId = null;
  elEditModal.close();
}

elEditForm.addEventListener('submit', e => {
  e.preventDefault();
  if (updateTodo(editId, elEditInput.value)) closeEditModal();
});

elCloseEdit.addEventListener('click', closeEditModal);
elEditInput.addEventListener('input', () => clearError(elEditError));

// close on backdrop click
elEditModal.addEventListener('click', e => { if (e.target === elEditModal) closeEditModal(); });


/* ═══════════════════════════════════════════════════════════
   FEATURE 4 — Quick Links Manager
═══════════════════════════════════════════════════════════ */
const elLinksGrid      = document.getElementById('linksGrid');
const elLinksEmpty     = document.getElementById('linksEmpty');
const elOpenLinksModal = document.getElementById('openLinksModal');
const elLinksModal     = document.getElementById('linksModal');
const elCloseLinks     = document.getElementById('closeLinksModal');
const elLinkForm       = document.getElementById('linkForm');
const elLinkTitle      = document.getElementById('linkTitle');
const elLinkUrl        = document.getElementById('linkUrl');
const elLinkError      = document.getElementById('linkError');
const elModalLinkList  = document.getElementById('modalLinkList');

/* ── Render link grid ────────────────────────────────────── */
function renderLinks() {
  elLinksGrid.innerHTML = '';
  elLinksEmpty.hidden = links.length > 0;

  links.forEach((link, idx) => {
    const a = document.createElement('a');
    a.className = 'link-btn';
    a.href      = link.url;
    a.target    = '_blank';
    a.rel       = 'noopener noreferrer';
    a.setAttribute('role', 'listitem');
    a.style.setProperty('--li', idx);

    // try favicon, fallback to letter badge
    const letter = (link.title[0] || '?').toUpperCase();
    let iconHTML;
    try {
      const host = new URL(link.url).hostname;
      iconHTML = `<img class="link-favicon" src="https://www.google.com/s2/favicons?sz=32&domain=${host}" alt="" loading="lazy" onerror="this.replaceWith(makeFallback('${letter}'))" />`;
    } catch {
      iconHTML = `<span class="link-favicon-fallback">${escHtml(letter)}</span>`;
    }

    a.innerHTML = `${iconHTML}<span>${escHtml(link.title)}</span>`;
    elLinksGrid.appendChild(a);
  });

  renderModalLinkList();
}

/* fallback used inline via onerror — must be global */
window.makeFallback = function(letter) {
  const el = document.createElement('span');
  el.className = 'link-favicon-fallback';
  el.textContent = letter;
  return el;
};

/* ── Render modal link list ──────────────────────────────── */
function renderModalLinkList() {
  elModalLinkList.innerHTML = '';
  if (links.length === 0) {
    elModalLinkList.innerHTML = '<li style="color:var(--text-tertiary);font-size:.82rem;padding:10px 4px;">No links added yet.</li>';
    return;
  }

  links.forEach(link => {
    const li = document.createElement('li');
    li.className = 'modal-link-item';
    li.innerHTML = `
      <span class="modal-link-item__title">${escHtml(link.title)}</span>
      <span class="modal-link-item__url">${escHtml(link.url)}</span>
      <button class="task-action-btn delete" data-id="${link.id}" aria-label="Delete ${escHtml(link.title)}">
        <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
          <path d="M2 3.5h9M5 3.5V2.5h3v1M4.5 3.5l.5 7h3l.5-7" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>
    `;
    li.querySelector('.delete').addEventListener('click', () => deleteLink(link.id));
    elModalLinkList.appendChild(li);
  });
}

/* ── CRUD ────────────────────────────────────────────────── */
function addLink(title, url) {
  const t = title.trim();
  const u = url.trim();
  if (!t || !u) { showError(elLinkError, 'Both title and URL are required.'); return false; }

  try { new URL(u); } catch {
    showError(elLinkError, 'Enter a valid URL (include https://).'); return false;
  }

  links.push({ id: uid(), title: t, url: u });
  save(KEY_LINKS, links);
  clearError(elLinkError);
  renderLinks();
  return true;
}

function deleteLink(id) {
  links = links.filter(l => l.id !== id);
  save(KEY_LINKS, links);
  renderLinks();
}

/* ── Form / modal wiring ─────────────────────────────────── */
elLinkForm.addEventListener('submit', e => {
  e.preventDefault();
  if (addLink(elLinkTitle.value, elLinkUrl.value)) {
    elLinkTitle.value = '';
    elLinkUrl.value   = '';
  }
});

elLinkTitle.addEventListener('input', () => clearError(elLinkError));
elLinkUrl.addEventListener('input',   () => clearError(elLinkError));

elOpenLinksModal.addEventListener('click', () => {
  clearError(elLinkError);
  elLinksModal.showModal();
});

elCloseLinks.addEventListener('click', () => elLinksModal.close());

elLinksModal.addEventListener('click', e => {
  if (e.target === elLinksModal) elLinksModal.close();
});


/* ═══════════════════════════════════════════════════════════
   INIT — initial renders
═══════════════════════════════════════════════════════════ */
renderTodos();
renderLinks();
