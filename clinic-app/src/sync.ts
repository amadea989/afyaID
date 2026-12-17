import PouchDB from 'pouchdb';
import localDB from './useDatabase';

const REMOTE_URL = 'https://localhost:5984/afyaid_visits';

let  syncHandler: PouchDB.Replication.Sync<object> | null = null;

export function startSync(
    onOnline: () => void,
    onOffline: () => void
) {
    const remoteDB = new PouchDB(REMOTE_URL);
    syncHandler = localDB.sync(remoteDB, {
    live: true,
    retry: true
    })
    .on('active', onOnline)
    .on('paused', onOnline)
    .on('error', onOffline)
    .on('denied', onOffline);
}

export function stopSync() {
    if (syncHandler) {
        syncHandler.cancel();
        syncHandler = null;
    }
}