export const PROTOCOL_VERSION = 2;

export const MAX_PUSH_NOTES_BATCH = 10;

export function parseIncomingSyncNotes(payload) {
  if (!payload || typeof payload !== 'object') return [];
  if (Array.isArray(payload.notes)) {
    return payload.notes.slice(0, MAX_PUSH_NOTES_BATCH);
  }
  if (typeof payload.body === 'string' || typeof payload.title === 'string' || typeof payload.text === 'string') {
    return [
      {
        syncId: payload.syncId || payload.id || `push_${Date.now()}`,
        title: payload.title || '',
        body: typeof payload.body === 'string' ? payload.body : String(payload.text || ''),
        category: payload.category || 'note',
        pinned: Boolean(payload.pinned),
      },
    ];
  }
  return [];
}

export function createInterconnectSyncClient({ interconnectApi, store, onSynced }) {
  let connection = null;
  let seq = 0;
  let readyState = 0;
  let started = false;
  const pending = Object.create(null);

  function resetConnection() {
    if (connection) {
      try {
        connection.onmessage = null;
        connection.onopen = null;
        connection.onclose = null;
        connection.onerror = null;
      } catch (_) {}
    }
    connection = null;
    readyState = 0;
    started = false;
  }

  function sendJson(obj) {
    if (!connection || typeof connection.send !== 'function') {
      return Promise.reject(new Error('未连接 AstroBox'));
    }
    return new Promise((resolve, reject) => {
      try {
        connection.send({
          data: JSON.stringify(obj),
          success: () => resolve(true),
          fail: (data, code) => reject(new Error(`发送失败(${code || data || 'ERR'})`)),
        });
      } catch (e) {
        reject(e);
      }
    });
  }

  async function handleRequest(msg) {
    const id = String(msg.id || '');
    const action = String(msg.action || '');
    const payload = msg.payload || {};

    try {
      let result = {};
      if (action === 'ping') {
        const snap = await store.getState();
        result = { pong: true, plugin: 'Band Notes Sync', notesCount: snap.notes.length };
      } else if (action === 'push_note') {
        const incoming = parseIncomingSyncNotes(payload);
        if (incoming.length === 0) {
          throw new Error('推送内容为空');
        }
        result = await store.upsertSyncedNotes(incoming);
        if (typeof onSynced === 'function') {
          onSynced(result);
        }
      } else if (action === 'pull_notes') {
        result = await store.exportSnapshot(5600);
      } else {
        throw new Error(`未知指令: ${action}`);
      }

      if (id) {
        await sendJson({ v: PROTOCOL_VERSION, type: 'response', id, ok: true, result });
      }
    } catch (err) {
      if (id) {
        await sendJson({
          v: PROTOCOL_VERSION,
          type: 'response',
          id,
          ok: false,
          error: err && err.message ? err.message : '处理失败',
        }).catch(() => {});
      }
    }
  }

  function handleIncoming(event) {
    let msg = event && Object.prototype.hasOwnProperty.call(event, 'data') ? event.data : event;
    if (typeof msg === 'string') {
      try {
        msg = JSON.parse(msg);
      } catch (_) {
        return;
      }
    }
    if (!msg || typeof msg !== 'object' || msg.v !== PROTOCOL_VERSION) return;

    if (msg.type === 'request') {
      handleRequest(msg);
      return;
    }

    if (msg.type === 'response' && typeof msg.id === 'string') {
      const entry = pending[msg.id];
      if (!entry) return;
      delete pending[msg.id];
      if (entry.timer) clearTimeout(entry.timer);
      if (msg.ok === true) {
        entry.resolve(msg.result || {});
      } else {
        entry.reject(new Error(String(msg.error || 'AstroBox 同步失败')));
      }
    }
  }

  function ensureStarted() {
    if (started && connection) return true;
    if (!interconnectApi || typeof interconnectApi.instance !== 'function') return false;
    try {
      connection = interconnectApi.instance();
    } catch (_) {
      connection = null;
      return false;
    }
    if (!connection) return false;
    started = true;
    connection.onmessage = handleIncoming;
    connection.onopen = () => {
      readyState = 1;
    };
    connection.onclose = () => {
      resetConnection();
      Object.keys(pending).forEach((k) => {
        const entry = pending[k];
        delete pending[k];
        if (entry.timer) clearTimeout(entry.timer);
        entry.reject(new Error('与 AstroBox 连接已断开'));
      });
    };
    connection.onerror = () => {
      readyState = 0;
    };
    return true;
  }

  function sendRequest(action, payload = {}, timeoutMs = 8000) {
    if (!ensureStarted()) {
      return Promise.reject(new Error('互联模块不可用'));
    }
    seq += 1;
    const id = `bn_${Date.now().toString(36)}_${seq}`;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        delete pending[id];
        reject(new Error('AstroBox 插件未响应，请确认已在桌面端启用《腕上便签同步助手》'));
      }, timeoutMs);
      pending[id] = { resolve, reject, timer };
      sendJson({ v: PROTOCOL_VERSION, type: 'request', id, action, payload }).catch((err) => {
        clearTimeout(timer);
        delete pending[id];
        reject(err);
      });
    });
  }

  async function pushBackupToHost() {
    const snapshot = await store.exportSnapshot(5600);
    return sendRequest('backup_notes', snapshot, 9000);
  }

  return {
    ensureStarted,
    handleIncoming,
    sendRequest,
    pushBackupToHost,
    isReady: () => readyState === 1,
  };
}
