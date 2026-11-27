// Gives the game the same window.claude.use('db' | 'user') surface it has inside Claude,
// backed by Firebase (Firestore + anonymous sign-in) when a config is present.
(function () {
  window.KILLERS_WEB = true;
  const cfg = window.KILLERS_FIREBASE;
  let ready = null;
  function boot() {
    if (ready) return ready;
    ready = (async () => {
      if (!cfg || !window.firebase) return null;
      const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(cfg);
      const auth = firebase.auth();
      try { await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL); } catch (e) {}
      const user = auth.currentUser || (await new Promise(res => { const off = auth.onAuthStateChanged(u => { off(); res(u); }); }));
      const u = user || (await auth.signInAnonymously()).user;
      const fs = firebase.firestore();
      return { fs, uid: u.uid };
    })().catch(e => { console.warn('Firebase unavailable', e); return null; });
    return ready;
  }
  // Firestore can't store nested arrays, so each document body is kept as one JSON string.
  const enc = d => ({ json: JSON.stringify(d), at: Date.now() });
  const dec = s => { const v = s.data(); if (!v) return undefined; try { return JSON.parse(v.json); } catch (e) { return undefined; } };
  const wrapDoc = s => { const body = s.exists ? dec(s) : undefined; return { id: s.id, exists: s.exists && body !== undefined, data: () => body, metadata: { fromCache: s.metadata.fromCache, hasPendingWrites: s.metadata.hasPendingWrites } }; };
  const wrapQuery = q => { const docs = q.docs.map(wrapDoc).filter(d => d.exists); return { docs, size: docs.length, empty: !docs.length, docChanges: () => [], metadata: { fromCache: q.metadata.fromCache, hasPendingWrites: q.metadata.hasPendingWrites } }; };
  const err = e => ({ code: e && e.code === 'permission-denied' ? 'invalid_argument' : 'unavailable', message: String(e && e.message || e) });
  function makeDb(fs) {
    const docRef = path => {
      const r = fs.doc(path);
      return {
        id: r.id, path,
        get: () => r.get().then(wrapDoc).catch(e => { throw err(e); }),
        set: d => r.set(enc(d)).catch(e => { throw err(e); }),
        update: async d => { const cur = dec(await r.get()) || {}; return r.set(enc(Object.assign(cur, d))); },
        delete: () => r.delete(),
        onSnapshot: (next, onErr) => r.onSnapshot({ includeMetadataChanges: false }, s => next(wrapDoc(s)), e => onErr && onErr(err(e))),
        acquire: async ({ holder, ttlMs = 30000 }) => {
          const lease = fs.doc('leases/' + path.replace(/\//g, '~'));
          try {
            return await fs.runTransaction(async tx => {
              const s = await tx.get(lease); const now = Date.now(); const v = s.exists ? s.data() : null;
              if (v && v.expiresAt > now && v.holder !== holder) return { acquired: false, expiresAt: new Date(v.expiresAt).toISOString() };
              tx.set(lease, { holder, expiresAt: now + ttlMs });
              return { acquired: true, holder };
            });
          } catch (e) { return { acquired: false }; }
        },
        collection: sub => colRef(path + '/' + sub),
      };
    };
    const colRef = path => {
      const c = fs.collection(path);
      const q = (lim) => ({
        get: () => (lim ? c.limit(lim) : c).get().then(wrapQuery),
        onSnapshot: (next, onErr) => (lim ? c.limit(lim) : c).onSnapshot(s => next(wrapQuery(s)), e => onErr && onErr(err(e))),
      });
      return Object.assign({ path, doc: id => docRef(path + '/' + (id || c.doc().id)), limit: n => q(n), add: async d => { const ref = docRef(path + '/' + c.doc().id); await ref.set(d); return ref; } }, q(0));
    };
    return { doc: docRef, collection: colRef };
  }
  window.claude = {
    use: async name => {
      const b = await boot(); if (!b) return null;
      if (name === 'db') return makeDb(b.fs);
      if (name === 'user') return { id: async () => b.uid, can: async () => true, isOwner: async () => false, canEdit: async () => false };
      return null;
    },
  };
})();
