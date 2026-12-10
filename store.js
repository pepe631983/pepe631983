import { firebaseConfig } from './firebase-config.js';

const LOCAL_KEY = 'saurina-ledger-v1';
const SDK = 'https://www.gstatic.com/firebasejs/13.5.0/';
const EMULATOR_CONFIG = { apiKey: 'demo-key', authDomain: 'localhost', projectId: 'demo-saurina' };

const readLocal = () => {
  try {
    const list = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};
const writeLocal = list => localStorage.setItem(LOCAL_KEY, JSON.stringify(list));

function createLocalStore() {
  return {
    mode: 'local',
    start({ onRecords }) {
      onRecords(readLocal(), { pending: false });
    },
    async saveRecord(record) {
      const list = readLocal().filter(r => r.id !== record.id);
      list.push(record);
      writeLocal(list);
    },
    async addPayment(id, payment) {
      const list = readLocal();
      const record = list.find(r => r.id === id);
      if (!record) return;
      record.payments = (record.payments || []).concat(payment);
      writeLocal(list);
    }
  };
}

const isLocalHost = () => ['localhost', '127.0.0.1'].includes(location.hostname);
const useEmulator = () => isLocalHost() && new URLSearchParams(location.search).get('emulator') === '1';
const cloudConfigured = () => Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

async function createCloudStore() {
  const emulator = useEmulator();
  const config = emulator ? EMULATOR_CONFIG : firebaseConfig;
  const [{ initializeApp }, authSdk, fs] = await Promise.all([
    import(SDK + 'firebase-app.js'),
    import(SDK + 'firebase-auth.js'),
    import(SDK + 'firebase-firestore.js')
  ]);
  const app = initializeApp(config);
  const auth = authSdk.getAuth(app);
  const db = emulator
    ? fs.getFirestore(app)
    : fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) });
  if (emulator) {
    authSdk.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    fs.connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }

  let uid = null;
  let stopRecords = null;
  const creditDoc = id => fs.doc(db, 'users', uid, 'credits', id);
  const toDoc = ({ id, ...rest }) => rest;

  async function migrateLocal(handlers) {
    const flag = 'saurina-migrated-' + uid;
    const local = readLocal();
    if (localStorage.getItem(flag) || !local.length) return;
    for (let i = 0; i < local.length; i += 400) {
      const batch = fs.writeBatch(db);
      local.slice(i, i + 400).forEach(r => batch.set(creditDoc(r.id), toDoc(r)));
      await batch.commit();
    }
    localStorage.setItem(flag, '1');
    handlers.onMigrated?.(local.length);
  }

  return {
    mode: 'cloud',
    start(handlers) {
      authSdk.onAuthStateChanged(auth, user => {
        stopRecords?.();
        stopRecords = null;
        if (!user) {
          uid = null;
          handlers.onSignedOut();
          return;
        }
        uid = user.uid;
        handlers.onSignedIn(user);
        let checkedMigration = false;
        stopRecords = fs.onSnapshot(
          fs.collection(db, 'users', uid, 'credits'),
          { includeMetadataChanges: true },
          snap => {
            const records = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            handlers.onRecords(records, { pending: snap.metadata.hasPendingWrites, fromCache: snap.metadata.fromCache });
            if (!checkedMigration && !snap.metadata.fromCache) {
              checkedMigration = true;
              if (snap.empty) migrateLocal(handlers).catch(err => handlers.onError?.(err));
            }
          },
          err => handlers.onError?.(err)
        );
      });
    },
    signIn: (email, password) => authSdk.signInWithEmailAndPassword(auth, email, password),
    signOut: () => authSdk.signOut(auth),
    saveRecord: record => fs.setDoc(creditDoc(record.id), toDoc(record)),
    addPayment: (id, payment) => fs.updateDoc(creditDoc(id), { payments: fs.arrayUnion(payment) })
  };
}

export async function createStore() {
  if (cloudConfigured() || useEmulator()) return createCloudStore();
  return createLocalStore();
}
