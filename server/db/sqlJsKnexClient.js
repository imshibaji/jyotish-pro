// =====================================================================
//  server/db/sqlJsKnexClient.js — Knex.js Dialect Client for sql.js
//  Subclasses Knex's built-in Client_SQLite3 so all Knex QueryBuilder,
//  SchemaBuilder, Migrations, and Seeders work seamlessly with sql.js.
// =====================================================================
const fs = require('fs');
const path = require('path');
const Client_SQLite3 = require('knex/lib/dialects/sqlite3');
const initSqlJs = require('sql.js');

function sanitizeBindings(bindings) {
  if (!Array.isArray(bindings)) return [];
  return bindings.map((v) => {
    if (v === undefined || v === null) return null;
    if (v instanceof Date) return v.toISOString();
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (typeof Buffer !== 'undefined' && Buffer.isBuffer(v)) return new Uint8Array(v);
    if (v instanceof Uint8Array) return v;
    if (typeof v === 'object') return JSON.stringify(v);
    return v;
  });
}

class Client_SqlJs extends Client_SQLite3 {
  constructor(config) {
    super(config);
    this._sqlPromise = null;
    this._dbInstance = null;
    this._inTransaction = false;
  }

  _driver() {
    return initSqlJs;
  }

  _getDbPath() {
    const conn = this.connectionSettings || {};
    return conn.filename || path.resolve(__dirname, '..', '..', 'data', 'tutorials.sqlite');
  }

  _persist(db) {
    const dbPath = this._getDbPath();
    if (!dbPath || dbPath === ':memory:') return;
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    const data = db.export();
    fs.writeFileSync(dbPath, Buffer.from(data));
  }

  async acquireRawConnection() {
    if (this._dbInstance) return this._dbInstance;
    if (!this._sqlPromise) {
      this._sqlPromise = initSqlJs();
    }
    const SQL = await this._sqlPromise;
    const dbPath = this._getDbPath();
    if (dbPath && dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
      if (fs.existsSync(dbPath)) {
        const buf = fs.readFileSync(dbPath);
        this._dbInstance = new SQL.Database(buf);
      } else {
        this._dbInstance = new SQL.Database();
      }
    } else {
      this._dbInstance = new SQL.Database();
    }
    return this._dbInstance;
  }

  async destroyRawConnection(connection) {
    if (connection && typeof connection.close === 'function') {
      try {
        this._persist(connection);
      } catch {}
    }
  }

  _query(connection, obj) {
    if (!obj || typeof obj === 'string') {
      obj = { sql: obj };
    }
    const sql = String(obj.sql || '').trim();
    const bindings = sanitizeBindings(obj.bindings);

    return new Promise((resolve, reject) => {
      try {
        if (/^BEGIN\b/i.test(sql)) {
          this._inTransaction = true;
          connection.run(sql);
          obj.response = [];
          return resolve(obj);
        }
        if (/^(COMMIT|END)\b/i.test(sql)) {
          this._inTransaction = false;
          connection.run(sql);
          this._persist(connection);
          obj.response = [];
          return resolve(obj);
        }
        if (/^ROLLBACK(\s+TRANSACTION)?\s*;?$/i.test(sql)) {
          this._inTransaction = false;
          connection.run(sql);
          obj.response = [];
          return resolve(obj);
        }

        const method = obj.method;
        const isSelect =
          method === 'select' ||
          method === 'first' ||
          method === 'pluck' ||
          /^(SELECT|PRAGMA|WITH|EXPLAIN)\b/i.test(sql) ||
          /\bRETURNING\b/i.test(sql);

        if (isSelect && !/^(CREATE|ALTER|DROP|INSERT|UPDATE|DELETE)\b/i.test(sql)) {
          const stmt = connection.prepare(sql);
          if (bindings.length) stmt.bind(bindings);
          const rows = [];
          while (stmt.step()) {
            rows.push(stmt.getAsObject());
          }
          stmt.free();
          obj.response = method === 'first' ? rows[0] : rows;
          obj.context = { lastID: 0, changes: 0 };
          return resolve(obj);
        }

        const rows = [];
        if (bindings.length === 0 && !/\bRETURNING\b/i.test(sql)) {
          connection.run(sql);
        } else {
          const stmt = connection.prepare(sql);
          if (bindings.length) stmt.bind(bindings);
          if (/\bRETURNING\b/i.test(sql)) {
            while (stmt.step()) {
              rows.push(stmt.getAsObject());
            }
          } else {
            stmt.step();
          }
          stmt.free();
        }

        let lastID = 0;
        let changes = 0;
        try {
          changes = typeof connection.getRowsModified === 'function' ? connection.getRowsModified() : 0;
          const idRes = connection.exec('SELECT last_insert_rowid() AS id, changes() AS ch');
          if (idRes.length && idRes[0].values.length) {
            lastID = Number(idRes[0].values[0][0] || 0);
            if (!changes) changes = Number(idRes[0].values[0][1] || 0);
          }
        } catch {}

        if (!this._inTransaction) {
          this._persist(connection);
        }

        if (/\bRETURNING\b/i.test(sql)) {
          obj.response = rows;
        } else if (method === 'insert') {
          obj.response = [lastID];
        } else if (method === 'update' || method === 'del' || method === 'delete') {
          obj.response = changes;
        } else {
          obj.response = rows;
        }
        obj.context = { lastID, changes };
        resolve(obj);
      } catch (err) {
        reject(err);
      }
    });
  }

  processResponse(obj, runner) {
    if (!obj) return;
    const { response, method } = obj;
    if (obj.output) return obj.output.call(runner, response, obj);
    switch (method) {
      case 'select':
      case 'pluck':
      case 'first': {
        if (method === 'pluck') return (response || []).map((row) => row[obj.pluck]);
        return response;
      }
      case 'insert':
        return response;
      case 'del':
      case 'update':
      case 'counter':
        return typeof response === 'number' ? response : 0;
      default:
        return response;
    }
  }
}

Client_SqlJs.prototype.dialect = 'sqlite3';
Client_SqlJs.prototype.driverName = 'sql.js';

module.exports = Client_SqlJs;
