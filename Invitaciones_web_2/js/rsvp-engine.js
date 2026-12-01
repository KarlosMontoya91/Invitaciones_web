/* ==========================================================================
   EVIA — Zero-Cost Live RSVP & Event CRM Storage Engine
   Supports:
   1. Instant localStorage + Cross-Tab BroadcastChannel (real-time live sync)
   2. Optional Free Google Sheets Apps Script Webhook (cloud sync at $0 cost)
   3. URL Base64 Config Encoding so customized invitations share as 1 link
   4. CSV (Excel) Export & Guestbook PDF Print
   ========================================================================== */

(function (global) {
  'use strict';

  const STORAGE_EVENTS_KEY = 'evia_crm_events_v1';
  const STORAGE_RSVP_PREFIX = 'evia_rsvp_list_v1_';
  const CHANNEL_NAME = 'evia_rsvp_live_channel';

  let broadcastChannel = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
    }
  } catch (_) {
    broadcastChannel = null;
  }

  // UTF-8 safe Base64 helpers for sharing customized template config via URL
  function encodeConfig(obj) {
    try {
      const json = JSON.stringify(obj);
      const bytes = new TextEncoder().encode(json);
      let bin = '';
      bytes.forEach((b) => { bin += String.fromCharCode(b); });
      return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    } catch (_) {
      return '';
    }
  }

  function decodeConfig(str) {
    try {
      let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      const bin = atob(b64);
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      const json = new TextDecoder().decode(bytes);
      return JSON.parse(json);
    } catch (_) {
      return null;
    }
  }

  // Default seed RSVPs for the landing demo event so it feels alive immediately
  const DEMO_SEED_RSVPS = [
    {
      id: 'seed-1',
      name: 'Tía Lupe y familia',
      status: 'yes',
      guests: 4,
      message: '¡Ahí estaremos felices celebrando con ustedes!',
      createdAt: new Date(Date.now() - 3600 * 1000 * 5).toISOString()
    },
    {
      id: 'seed-2',
      name: 'Ana y Leo',
      status: 'yes',
      guests: 2,
      message: '¡No nos lo perdemos por nada!',
      createdAt: new Date(Date.now() - 3600 * 1000 * 3).toISOString()
    },
    {
      id: 'seed-3',
      name: 'Primo Iván',
      status: 'maybe',
      guests: 2,
      message: 'Confirmando vuelos esta semana.',
      createdAt: new Date(Date.now() - 3600 * 1000 * 2).toISOString()
    },
    {
      id: 'seed-4',
      name: 'Sra. Martínez',
      status: 'no',
      guests: 0,
      message: 'Les mando un abrazo enorme desde Monterrey.',
      createdAt: new Date(Date.now() - 3600 * 1000).toISOString()
    }
  ];

  // CRM Events Management (localStorage, $0 cost)
  function getEvents() {
    try {
      const raw = localStorage.getItem(STORAGE_EVENTS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveEvent(eventObj) {
    const events = getEvents();
    const id = eventObj.id || ('evt-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6));
    const record = Object.assign({}, eventObj, {
      id,
      updatedAt: new Date().toISOString()
    });
    const idx = events.findIndex((e) => e.id === id);
    if (idx >= 0) {
      events[idx] = record;
    } else {
      events.unshift(record);
    }
    try {
      localStorage.setItem(STORAGE_EVENTS_KEY, JSON.stringify(events));
    } catch (_) {}
    notifyListeners({ type: 'EVENT_SAVED', eventId: id, record });
    return record;
  }

  function getEventById(id) {
    return getEvents().find((e) => e.id === id) || null;
  }

  function deleteEvent(id) {
    const events = getEvents().filter((e) => e.id !== id);
    try {
      localStorage.setItem(STORAGE_EVENTS_KEY, JSON.stringify(events));
    } catch (_) {}
    notifyListeners({ type: 'EVENT_DELETED', eventId: id });
  }

  // RSVP Storage per eventId
  function getRsvps(eventId, useDemoSeed) {
    const key = STORAGE_RSVP_PREFIX + (eventId || 'demo-evia');
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    if (useDemoSeed || eventId === 'demo-evia') {
      return DEMO_SEED_RSVPS.slice();
    }
    return [];
  }

  function saveRsvps(eventId, list) {
    const key = STORAGE_RSVP_PREFIX + (eventId || 'demo-evia');
    try {
      localStorage.setItem(key, JSON.stringify(list));
    } catch (_) {}
  }

  async function submitRsvp(eventId, entry, sheetUrl) {
    const cleanId = eventId || 'demo-evia';
    const current = getRsvps(cleanId, cleanId === 'demo-evia');
    const record = {
      id: 'rsvp-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      name: String(entry.name || 'Invitado').trim(),
      status: entry.status || 'yes', // 'yes' | 'maybe' | 'no'
      guests: entry.status === 'no' ? 0 : Math.max(1, Number(entry.guests) || 1),
      message: String(entry.message || '').trim(),
      createdAt: new Date().toISOString()
    };

    const next = [record, ...current];
    saveRsvps(cleanId, next);
    notifyListeners({ type: 'RSVP_ADDED', eventId: cleanId, record, list: next });

    // Optional Zero-Cost Cloud Sync via Google Apps Script Webhook
    if (sheetUrl && /^https:\/\/script\.google\.com\//.test(sheetUrl)) {
      try {
        await fetch(sheetUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(Object.assign({ eventId: cleanId }, record))
        });
      } catch (_) {
        // Silent fallback — already saved locally
      }
    }

    return { record, list: next };
  }

  async function fetchCloudRsvps(sheetUrl, eventId) {
    if (!sheetUrl || !/^https:\/\/script\.google\.com\//.test(sheetUrl)) return null;
    try {
      const sep = sheetUrl.includes('?') ? '&' : '?';
      const res = await fetch(`${sheetUrl}${sep}eventId=${encodeURIComponent(eventId || '')}`);
      if (!res.ok) return null;
      const data = await res.json();
      if (Array.isArray(data)) {
        saveRsvps(eventId, data);
        return data;
      }
    } catch (_) {}
    return null;
  }

  function clearRsvps(eventId) {
    saveRsvps(eventId, []);
    notifyListeners({ type: 'RSVP_CLEARED', eventId });
  }

  function summarizeRsvps(list) {
    let yesPeople = 0;
    let maybePeople = 0;
    let noCount = 0;
    let yesEntries = 0;
    let maybeEntries = 0;

    list.forEach((item) => {
      if (item.status === 'yes') {
        yesEntries++;
        yesPeople += Number(item.guests) || 1;
      } else if (item.status === 'maybe') {
        maybeEntries++;
        maybePeople += Number(item.guests) || 1;
      } else {
        noCount++;
      }
    });

    const totalResponses = Math.max(1, yesPeople + maybePeople + noCount);
    return {
      yesPeople,
      maybePeople,
      noCount,
      yesEntries,
      maybeEntries,
      totalResponses: list.length,
      yesPct: Math.round((yesPeople / totalResponses) * 100),
      maybePct: Math.round((maybePeople / totalResponses) * 100),
      noPct: Math.round((noCount / totalResponses) * 100)
    };
  }

  // Export CSV (opens directly in Excel & Google Sheets)
  function exportRsvpsToCSV(list, filename) {
    const header = ['Nombre', 'Asistencia', 'Personas', 'Mensaje', 'Fecha'];
    const statusMap = { yes: 'Sí asiste', maybe: 'Tal vez', no: 'No puede' };
    const rows = list.map((r) => [
      `"${(r.name || '').replace(/"/g, '""')}"`,
      `"${statusMap[r.status] || r.status}"`,
      r.guests || 0,
      `"${(r.message || '').replace(/"/g, '""')}"`,
      `"${new Date(r.createdAt).toLocaleString('es-MX')}"`
    ]);
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'confirmaciones-evia.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // Live Pub/Sub across same tab + other tabs/iframes
  const localListeners = new Set();

  function notifyListeners(payload) {
    localListeners.forEach((fn) => {
      try { fn(payload); } catch (_) {}
    });
    if (broadcastChannel) {
      try { broadcastChannel.postMessage(payload); } catch (_) {}
    }
  }

  if (broadcastChannel) {
    broadcastChannel.onmessage = (e) => {
      localListeners.forEach((fn) => {
        try { fn(e.data); } catch (_) {}
      });
    };
  }

  window.addEventListener('storage', (e) => {
    if (e.key && e.key.startsWith(STORAGE_RSVP_PREFIX)) {
      const eventId = e.key.replace(STORAGE_RSVP_PREFIX, '');
      localListeners.forEach((fn) => {
        try { fn({ type: 'STORAGE_SYNC', eventId }); } catch (_) {}
      });
    }
  });

  function subscribe(fn) {
    localListeners.add(fn);
    return () => localListeners.delete(fn);
  }

  // Ready-to-copy 100% Free Google Apps Script template for remote cloud RSVPs
  const GOOGLE_APPS_SCRIPT_TEMPLATE = `// Pega este código en script.google.com vinculado a una Hoja de Google (100% Gratis)
function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var data = JSON.parse(e.postData.contents);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['id','eventId','name','status','guests','message','createdAt']);
  }
  sheet.appendRow([data.id, data.eventId, data.name, data.status, data.guests, data.message, data.createdAt]);
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var rows = sheet.getDataRange().getValues();
  var eventId = e.parameter.eventId || '';
  var out = [];
  for (var i = rows.length - 1; i >= 1; i--) {
    if (!eventId || rows[i][1] === eventId) {
      out.push({ id: rows[i][0], eventId: rows[i][1], name: rows[i][2], status: rows[i][3], guests: Number(rows[i][4]), message: rows[i][5], createdAt: rows[i][6] });
    }
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}`;

  // IndexedDB Media Store for Custom Uploaded Audio Files (handles large MP3/WAV/M4A at $0 cost!)
  const MEDIA_DB_NAME = 'evia_media_store_v1';
  const MEDIA_STORE = 'audio_files';

  function openMediaDB() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') return reject(new Error('No IndexedDB'));
      const req = indexedDB.open(MEDIA_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(MEDIA_STORE)) {
          db.createObjectStore(MEDIA_STORE, { keyPath: 'eventId' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveAudio(eventId, blob, fileName) {
    if (!eventId || !blob) return false;
    try {
      const db = await openMediaDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(MEDIA_STORE, 'readwrite');
        tx.objectStore(MEDIA_STORE).put({
          eventId,
          blob,
          fileName: fileName || 'cancion-personalizada',
          type: blob.type || 'audio/mpeg',
          updatedAt: Date.now()
        });
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {
      return false;
    }
  }

  async function getAudio(eventId) {
    if (!eventId) return null;
    try {
      const db = await openMediaDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(MEDIA_STORE, 'readonly');
        const req = tx.objectStore(MEDIA_STORE).get(eventId);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      return null;
    }
  }

  async function deleteAudio(eventId) {
    if (!eventId) return false;
    try {
      const db = await openMediaDB();
      return await new Promise((resolve) => {
        const tx = db.transaction(MEDIA_STORE, 'readwrite');
        tx.objectStore(MEDIA_STORE).delete(eventId);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch (_) {
      return false;
    }
  }

  global.EviaRSVP = {
    encodeConfig,
    decodeConfig,
    getEvents,
    saveEvent,
    getEventById,
    deleteEvent,
    getRsvps,
    submitRsvp,
    fetchCloudRsvps,
    clearRsvps,
    summarizeRsvps,
    exportRsvpsToCSV,
    subscribe,
    saveAudio,
    getAudio,
    deleteAudio,
    GOOGLE_APPS_SCRIPT_TEMPLATE
  };
})(window);
