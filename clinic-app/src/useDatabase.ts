import PouchDB from 'pouchdb';
import PouchDBAdapterIDB from 'pouchdb-adapter-idb';

PouchDB.plugin(PouchDBAdapterIDB);

const localDB = new PouchDB('afyaid_visits', { adapter: 'idb' });

export default localDB;