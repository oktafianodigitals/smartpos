/* ========================================================
   SmartPos — db.js
   SQLite Database Layer (Promise-wrapped)
   Fallback: localStorage untuk browser
   ======================================================== */
(function (global) {
  'use strict';

  const DB = (function () {
    let _db = null;
    let _useFallback = false;

    /* ── Default seed data ── */
    const DEFAULT_KATEGORI = [
      'Makan & Minum','Transportasi','Listrik & Air','Internet & Pulsa',
      'Belanja','Cicilan','Kesehatan','Hiburan','Pendidikan','Lainnya'
    ];
    const DEFAULT_JENIS = [
      'Gaji','Bonus','Penjualan','Freelance','Investasi','Transfer Masuk','Lainnya'
    ];

    /* ────────────────────────────────────────────
       LocalStorage fallback (browser)
    ──────────────────────────────────────────── */
    const LS = {
      get(key) {
        try { return JSON.parse(localStorage.getItem('sp_' + key) || 'null'); } catch { return null; }
      },
      set(key, val) {
        localStorage.setItem('sp_' + key, JSON.stringify(val));
      },
      init() {
        if (!LS.get('transaksi'))         LS.set('transaksi', []);
        if (!LS.get('kategori'))          LS.set('kategori', DEFAULT_KATEGORI.map((n,i)=>({id:i+1,nama:n})));
        if (!LS.get('jenis'))             LS.set('jenis',    DEFAULT_JENIS.map((n,i)=>({id:i+1,nama:n})));
        if (!LS.get('setting'))           LS.set('setting',  {});
        if (!LS.get('trx_seq'))           LS.set('trx_seq', 0);
      },
      nextId() {
        const id = (LS.get('trx_seq') || 0) + 1;
        LS.set('trx_seq', id);
        return id;
      }
    };

    /* ────────────────────────────────────────────
       SQLite exec helper
    ──────────────────────────────────────────── */
    function exec(sql, params = []) {
      return new Promise((resolve, reject) => {
        _db.transaction(
          tx => tx.executeSql(sql, params,
            (_, result) => resolve(result),
            (_, err)    => { reject(err); return true; }
          ),
          err => reject(err)
        );
      });
    }

    function execAll(queries) {
      return new Promise((resolve, reject) => {
        _db.transaction(
          tx => {
            queries.forEach(q => tx.executeSql(q.sql, q.params || [],
              null,
              (_, err) => { console.error('SQL error:', q.sql, err); return false; }
            ));
          },
          err => reject(err),
          () => resolve()
        );
      });
    }

    /* ────────────────────────────────────────────
       INIT
    ──────────────────────────────────────────── */
    function init() {
      return new Promise((resolve, reject) => {
        // cordova-sqlite-storage mengekspos window.sqlitePlugin
        // Fallback ke localStorage untuk browser/browser platform
        const hasSQLite = Utils.isCordova() && window.sqlitePlugin;
        if (!hasSQLite) {
          _useFallback = true;
          LS.init();
          console.log('[DB] Using localStorage fallback');
          resolve();
          return;
        }
        try {
          // cordova-sqlite-storage API: openDatabase({ name, location })
          _db = window.sqlitePlugin.openDatabase(
            { name: 'smartpos.db', location: 'default' },
            () => {
              // success callback
              createTables().then(seedData).then(resolve).catch(reject);
            },
            (err) => {
              console.error('[DB] SQLite open error, using fallback:', err);
              _useFallback = true;
              LS.init();
              resolve();
            }
          );
        } catch (e) {
          console.error('[DB] SQLite exception, using fallback:', e);
          _useFallback = true;
          LS.init();
          resolve();
        }
      });
    }

    function createTables() {
      return execAll([
        {
          sql: `CREATE TABLE IF NOT EXISTS transaksi (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            tipe       TEXT NOT NULL,
            nominal    REAL NOT NULL,
            kategori   TEXT NOT NULL,
            jenis      TEXT NOT NULL,
            keterangan TEXT,
            tanggal    TEXT NOT NULL,
            waktu      TEXT NOT NULL,
            created_at TEXT DEFAULT (datetime('now','localtime'))
          )`
        },
        {
          sql: `CREATE TABLE IF NOT EXISTS setting (
            key   TEXT PRIMARY KEY,
            value TEXT NOT NULL
          )`
        },
        {
          sql: `CREATE TABLE IF NOT EXISTS kategori_pengeluaran (
            id   INTEGER PRIMARY KEY AUTOINCREMENT,
            nama TEXT NOT NULL UNIQUE
          )`
        },
        {
          sql: `CREATE TABLE IF NOT EXISTS jenis_pemasukan (
            id   INTEGER PRIMARY KEY AUTOINCREMENT,
            nama TEXT NOT NULL UNIQUE
          )`
        }
      ]);
    }

    function seedData() {
      return new Promise((resolve, reject) => {
        Promise.all([
          exec('SELECT COUNT(*) as c FROM kategori_pengeluaran'),
          exec('SELECT COUNT(*) as c FROM jenis_pemasukan'),
          exec('SELECT COUNT(*) as c FROM setting WHERE key="seeded"')
        ]).then(([kr, jr, sr]) => {
          const queries = [];
          if (kr.rows.item(0).c === 0) {
            DEFAULT_KATEGORI.forEach(nama => {
              queries.push({ sql: 'INSERT OR IGNORE INTO kategori_pengeluaran (nama) VALUES (?)', params: [nama] });
            });
          }
          if (jr.rows.item(0).c === 0) {
            DEFAULT_JENIS.forEach(nama => {
              queries.push({ sql: 'INSERT OR IGNORE INTO jenis_pemasukan (nama) VALUES (?)', params: [nama] });
            });
          }
          if (sr.rows.item(0).c === 0) {
            queries.push({ sql: "INSERT OR IGNORE INTO setting (key, value) VALUES ('nama_usaha', 'Usaha Saya')" });
            queries.push({ sql: "INSERT OR IGNORE INTO setting (key, value) VALUES ('tema', 'system')" });
            queries.push({ sql: "INSERT OR IGNORE INTO setting (key, value) VALUES ('aksen', 'blue')" });
            queries.push({ sql: "INSERT OR IGNORE INTO setting (key, value) VALUES ('zona_waktu', 'WIB')" });
            queries.push({ sql: "INSERT OR REPLACE INTO setting (key, value) VALUES ('seeded', '1')" });
          }
          if (queries.length > 0) return execAll(queries);
        }).then(resolve).catch(reject);
      });
    }

    /* ────────────────────────────────────────────
       TRANSAKSI CRUD
    ──────────────────────────────────────────── */
    function tambahTransaksi(data) {
      if (_useFallback) {
        return new Promise(resolve => {
          const list = LS.get('transaksi') || [];
          const id = LS.nextId();
          list.push({ id, ...data });
          LS.set('transaksi', list);
          resolve({ insertId: id });
        });
      }
      return exec(
        `INSERT INTO transaksi (tipe, nominal, kategori, jenis, keterangan, tanggal, waktu)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [data.tipe, data.nominal, data.kategori, data.jenis, data.keterangan || '', data.tanggal, data.waktu]
      );
    }

    function hapusTransaksi(id) {
      if (_useFallback) {
        return new Promise(resolve => {
          const list = (LS.get('transaksi') || []).filter(t => t.id !== id);
          LS.set('transaksi', list);
          resolve();
        });
      }
      return exec('DELETE FROM transaksi WHERE id = ?', [id]);
    }

    function resetTransaksi() {
      if (_useFallback) {
        return new Promise(resolve => {
          LS.set('transaksi', []);
          LS.set('trx_seq', 0);
          resolve();
        });
      }
      return exec('DELETE FROM transaksi');
    }

    function getTransaksi({ tipe, bulan, kategori, jenis, limit, offset, tanggalMulai, tanggalAkhir }) {
      if (_useFallback) {
        return new Promise(resolve => {
          let list = LS.get('transaksi') || [];
          if (tipe && tipe !== 'semua') list = list.filter(t => t.tipe === tipe);
          if (bulan) list = list.filter(t => t.tanggal.startsWith(bulan));
          if (kategori) list = list.filter(t => t.kategori === kategori || t.jenis === kategori);
          if (tanggalMulai) list = list.filter(t => t.tanggal >= tanggalMulai);
          if (tanggalAkhir) list = list.filter(t => t.tanggal <= tanggalAkhir);
          list.sort((a, b) => (b.tanggal + b.waktu).localeCompare(a.tanggal + a.waktu));
          const total = list.length;
          if (limit) list = list.slice(offset || 0, (offset || 0) + limit);
          resolve({ rows: list, total });
        });
      }
      let sql = 'SELECT * FROM transaksi WHERE 1=1';
      const params = [];
      if (tipe && tipe !== 'semua') { sql += ' AND tipe = ?'; params.push(tipe); }
      if (bulan) { sql += " AND strftime('%Y-%m', tanggal) = ?"; params.push(bulan); }
      if (kategori) { sql += ' AND (kategori = ? OR jenis = ?)'; params.push(kategori, kategori); }
      if (tanggalMulai) { sql += ' AND tanggal >= ?'; params.push(tanggalMulai); }
      if (tanggalAkhir) { sql += ' AND tanggal <= ?'; params.push(tanggalAkhir); }
      sql += ' ORDER BY tanggal DESC, waktu DESC';

      return exec(sql, params).then(result => {
        const rows = [];
        for (let i = 0; i < result.rows.length; i++) rows.push(result.rows.item(i));
        const total = rows.length;
        const sliced = (limit !== undefined) ? rows.slice(offset || 0, (offset || 0) + limit) : rows;
        return { rows: sliced, total };
      });
    }

    /* ── Dashboard summary ── */
    function getSummaryBulanIni() {
      const bulan = Utils.currentYM();
      const hari  = Utils.todayISO();
      if (_useFallback) {
        return new Promise(resolve => {
          const list = LS.get('transaksi') || [];
          const bulanList = list.filter(t => t.tanggal.startsWith(bulan));
          const hariList  = list.filter(t => t.tanggal === hari);
          resolve({
            totalPemasukan  : bulanList.filter(t=>t.tipe==='pemasukan').reduce((s,t)=>s+t.nominal,0),
            totalPengeluaran: bulanList.filter(t=>t.tipe==='pengeluaran').reduce((s,t)=>s+t.nominal,0),
            jumlahHariIni   : hariList.length
          });
        });
      }
      return Promise.all([
        exec("SELECT COALESCE(SUM(nominal),0) as total FROM transaksi WHERE tipe='pemasukan' AND strftime('%Y-%m',tanggal)=?", [bulan]),
        exec("SELECT COALESCE(SUM(nominal),0) as total FROM transaksi WHERE tipe='pengeluaran' AND strftime('%Y-%m',tanggal)=?", [bulan]),
        exec("SELECT COUNT(*) as cnt FROM transaksi WHERE tanggal=?", [hari])
      ]).then(([p, k, h]) => ({
        totalPemasukan  : p.rows.item(0).total,
        totalPengeluaran: k.rows.item(0).total,
        jumlahHariIni   : h.rows.item(0).cnt
      }));
    }

    function getRecentTransaksi(n = 5) {
      if (_useFallback) {
        return new Promise(resolve => {
          const list = (LS.get('transaksi') || [])
            .sort((a, b) => (b.tanggal + b.waktu).localeCompare(a.tanggal + a.waktu))
            .slice(0, n);
          resolve(list);
        });
      }
      return exec('SELECT * FROM transaksi ORDER BY tanggal DESC, waktu DESC LIMIT ?', [n])
        .then(r => { const rows=[]; for(let i=0;i<r.rows.length;i++) rows.push(r.rows.item(i)); return rows; });
    }

    /* ── Chart data (6 months) ── */
    function getMonthlyChart(months) {
      const placeholders = months.map(() => '?').join(',');
      if (_useFallback) {
        return new Promise(resolve => {
          const list = LS.get('transaksi') || [];
          const result = months.map(m => {
            const items = list.filter(t => t.tanggal.startsWith(m));
            return {
              bulan: m,
              pemasukan  : items.filter(t=>t.tipe==='pemasukan').reduce((s,t)=>s+t.nominal,0),
              pengeluaran: items.filter(t=>t.tipe==='pengeluaran').reduce((s,t)=>s+t.nominal,0)
            };
          });
          resolve(result);
        });
      }
      return exec(
        `SELECT strftime('%Y-%m', tanggal) as bulan, tipe, SUM(nominal) as total
         FROM transaksi
         WHERE strftime('%Y-%m', tanggal) IN (${placeholders})
         GROUP BY bulan, tipe`,
        months
      ).then(r => {
        const map = {};
        months.forEach(m => { map[m] = { bulan: m, pemasukan: 0, pengeluaran: 0 }; });
        for (let i = 0; i < r.rows.length; i++) {
          const row = r.rows.item(i);
          if (map[row.bulan]) map[row.bulan][row.tipe] = row.total;
        }
        return months.map(m => map[m]);
      });
    }

    /* ── Doughnut chart (kategori bulan ini) ── */
    function getKategoriChart(bulan) {
      if (_useFallback) {
        return new Promise(resolve => {
          const list = (LS.get('transaksi')||[])
            .filter(t=>t.tipe==='pengeluaran' && t.tanggal.startsWith(bulan));
          const map = {};
          list.forEach(t => { map[t.kategori] = (map[t.kategori]||0) + t.nominal; });
          resolve(Object.entries(map).map(([kategori,total])=>({kategori,total})));
        });
      }
      return exec(
        `SELECT kategori, SUM(nominal) as total
         FROM transaksi
         WHERE tipe='pengeluaran' AND strftime('%Y-%m', tanggal) = ?
         GROUP BY kategori ORDER BY total DESC`,
        [bulan]
      ).then(r => { const rows=[]; for(let i=0;i<r.rows.length;i++) rows.push(r.rows.item(i)); return rows; });
    }

    /* ── Laporan summary ── */
    function getLaporanSummary({ tanggalMulai, tanggalAkhir }) {
      if (_useFallback) {
        return new Promise(resolve => {
          const list = (LS.get('transaksi')||[])
            .filter(t => t.tanggal >= tanggalMulai && t.tanggal <= tanggalAkhir);
          resolve({
            totalPemasukan  : list.filter(t=>t.tipe==='pemasukan').reduce((s,t)=>s+t.nominal,0),
            totalPengeluaran: list.filter(t=>t.tipe==='pengeluaran').reduce((s,t)=>s+t.nominal,0),
            jumlahTransaksi : list.length
          });
        });
      }
      return Promise.all([
        exec(`SELECT COALESCE(SUM(nominal),0) as t FROM transaksi WHERE tipe='pemasukan' AND tanggal BETWEEN ? AND ?`, [tanggalMulai, tanggalAkhir]),
        exec(`SELECT COALESCE(SUM(nominal),0) as t FROM transaksi WHERE tipe='pengeluaran' AND tanggal BETWEEN ? AND ?`, [tanggalMulai, tanggalAkhir]),
        exec(`SELECT COUNT(*) as c FROM transaksi WHERE tanggal BETWEEN ? AND ?`, [tanggalMulai, tanggalAkhir])
      ]).then(([p,k,c]) => ({
        totalPemasukan  : p.rows.item(0).t,
        totalPengeluaran: k.rows.item(0).t,
        jumlahTransaksi : c.rows.item(0).c
      }));
    }

    /* ── Dashboard summary keseluruhan (tanpa filter waktu) ── */
    function getSummaryKeseluruhan() {
      const hari = Utils.todayISO();
      if (_useFallback) {
        return new Promise(resolve => {
          const list = LS.get('transaksi') || [];
          const hariList = list.filter(t => t.tanggal === hari);
          resolve({
            totalPemasukan  : list.filter(t=>t.tipe==='pemasukan').reduce((s,t)=>s+t.nominal,0),
            totalPengeluaran: list.filter(t=>t.tipe==='pengeluaran').reduce((s,t)=>s+t.nominal,0),
            jumlahHariIni   : hariList.length
          });
        });
      }
      return Promise.all([
        exec("SELECT COALESCE(SUM(nominal),0) as total FROM transaksi WHERE tipe='pemasukan'"),
        exec("SELECT COALESCE(SUM(nominal),0) as total FROM transaksi WHERE tipe='pengeluaran'"),
        exec("SELECT COUNT(*) as cnt FROM transaksi WHERE tanggal=?", [hari])
      ]).then(([p, k, h]) => ({
        totalPemasukan  : p.rows.item(0).total,
        totalPengeluaran: k.rows.item(0).total,
        jumlahHariIni   : h.rows.item(0).cnt
      }));
    }

    /* ── Bar chart semua bulan yang ada data ── */
    function getMonthlyChartAll() {
      if (_useFallback) {
        return new Promise(resolve => {
          const list = LS.get('transaksi') || [];
          const map = {};
          list.forEach(t => {
            const m = t.tanggal.slice(0, 7);
            if (!map[m]) map[m] = { bulan: m, pemasukan: 0, pengeluaran: 0 };
            map[m][t.tipe] = (map[m][t.tipe] || 0) + t.nominal;
          });
          resolve(Object.values(map).sort((a,b) => a.bulan.localeCompare(b.bulan)));
        });
      }
      return exec(
        `SELECT strftime('%Y-%m', tanggal) as bulan, tipe, SUM(nominal) as total
         FROM transaksi
         GROUP BY bulan, tipe
         ORDER BY bulan ASC`
      ).then(r => {
        const map = {};
        for (let i = 0; i < r.rows.length; i++) {
          const row = r.rows.item(i);
          if (!map[row.bulan]) map[row.bulan] = { bulan: row.bulan, pemasukan: 0, pengeluaran: 0 };
          map[row.bulan][row.tipe] = row.total;
        }
        return Object.values(map).sort((a,b) => a.bulan.localeCompare(b.bulan));
      });
    }

    /* ── Donut chart pengeluaran semua waktu ── */
    function getKategoriChartAll() {
      if (_useFallback) {
        return new Promise(resolve => {
          const list = (LS.get('transaksi')||[]).filter(t=>t.tipe==='pengeluaran');
          const map = {};
          list.forEach(t => { map[t.kategori] = (map[t.kategori]||0) + t.nominal; });
          resolve(Object.entries(map).map(([kategori,total])=>({kategori,total}))
            .sort((a,b)=>b.total-a.total));
        });
      }
      return exec(
        `SELECT kategori, SUM(nominal) as total
         FROM transaksi
         WHERE tipe='pengeluaran'
         GROUP BY kategori ORDER BY total DESC`
      ).then(r => { const rows=[]; for(let i=0;i<r.rows.length;i++) rows.push(r.rows.item(i)); return rows; });
    }

    /* ── Monthly rekap table ── */
    function getRekap(months) {
      if (_useFallback) {
        return new Promise(resolve => {
          const list = LS.get('transaksi') || [];
          const result = months.map(m => {
            const items = list.filter(t => t.tanggal.startsWith(m));
            const pemasukan   = items.filter(t=>t.tipe==='pemasukan').reduce((s,t)=>s+t.nominal,0);
            const pengeluaran = items.filter(t=>t.tipe==='pengeluaran').reduce((s,t)=>s+t.nominal,0);
            return { bulan: m, pemasukan, pengeluaran, selisih: pemasukan - pengeluaran };
          });
          resolve(result);
        });
      }
      const ph = months.map(()=>'?').join(',');
      return exec(
        `SELECT strftime('%Y-%m', tanggal) as bulan, tipe, SUM(nominal) as total
         FROM transaksi WHERE strftime('%Y-%m', tanggal) IN (${ph})
         GROUP BY bulan, tipe`,
        months
      ).then(r => {
        const map = {};
        months.forEach(m => { map[m] = { bulan: m, pemasukan: 0, pengeluaran: 0 }; });
        for (let i = 0; i < r.rows.length; i++) {
          const row = r.rows.item(i);
          if (map[row.bulan]) map[row.bulan][row.tipe] = row.total;
        }
        return months.map(m => ({ ...map[m], selisih: map[m].pemasukan - map[m].pengeluaran }));
      });
    }

    /* ────────────────────────────────────────────
       KATEGORI & JENIS
    ──────────────────────────────────────────── */
    function getKategori() {
      if (_useFallback) return Promise.resolve(LS.get('kategori') || []);
      return exec('SELECT * FROM kategori_pengeluaran ORDER BY id').then(r => {
        const rows = []; for(let i=0;i<r.rows.length;i++) rows.push(r.rows.item(i)); return rows;
      });
    }

    function tambahKategori(nama) {
      if (_useFallback) {
        return new Promise((resolve, reject) => {
          const list = LS.get('kategori') || [];
          if (list.find(k=>k.nama===nama)) { reject(new Error('Sudah ada')); return; }
          const id = Math.max(0, ...list.map(k=>k.id)) + 1;
          list.push({ id, nama });
          LS.set('kategori', list);
          resolve();
        });
      }
      return exec('INSERT INTO kategori_pengeluaran (nama) VALUES (?)', [nama]);
    }

    function hapusKategori(id) {
      if (_useFallback) {
        return new Promise(resolve => {
          const list = (LS.get('kategori')||[]).filter(k=>k.id!==id);
          LS.set('kategori', list);
          resolve();
        });
      }
      return exec('DELETE FROM kategori_pengeluaran WHERE id = ?', [id]);
    }

    function getJenis() {
      if (_useFallback) return Promise.resolve(LS.get('jenis') || []);
      return exec('SELECT * FROM jenis_pemasukan ORDER BY id').then(r => {
        const rows = []; for(let i=0;i<r.rows.length;i++) rows.push(r.rows.item(i)); return rows;
      });
    }

    function tambahJenis(nama) {
      if (_useFallback) {
        return new Promise((resolve, reject) => {
          const list = LS.get('jenis') || [];
          if (list.find(k=>k.nama===nama)) { reject(new Error('Sudah ada')); return; }
          const id = Math.max(0, ...list.map(k=>k.id)) + 1;
          list.push({ id, nama });
          LS.set('jenis', list);
          resolve();
        });
      }
      return exec('INSERT INTO jenis_pemasukan (nama) VALUES (?)', [nama]);
    }

    function hapusJenis(id) {
      if (_useFallback) {
        return new Promise(resolve => {
          const list = (LS.get('jenis')||[]).filter(k=>k.id!==id);
          LS.set('jenis', list);
          resolve();
        });
      }
      return exec('DELETE FROM jenis_pemasukan WHERE id = ?', [id]);
    }

    /* ────────────────────────────────────────────
       SETTING
    ──────────────────────────────────────────── */
    function getSetting(key) {
      if (_useFallback) {
        return Promise.resolve((LS.get('setting') || {})[key] || null);
      }
      return exec('SELECT value FROM setting WHERE key = ?', [key]).then(r => {
        return r.rows.length > 0 ? r.rows.item(0).value : null;
      });
    }

    function getAllSettings() {
      if (_useFallback) {
        return Promise.resolve(LS.get('setting') || {});
      }
      return exec('SELECT key, value FROM setting').then(r => {
        const map = {};
        for (let i = 0; i < r.rows.length; i++) {
          const row = r.rows.item(i);
          map[row.key] = row.value;
        }
        return map;
      });
    }

    function setSetting(key, value) {
      if (_useFallback) {
        return new Promise(resolve => {
          const s = LS.get('setting') || {};
          s[key] = value;
          LS.set('setting', s);
          resolve();
        });
      }
      return exec('INSERT OR REPLACE INTO setting (key, value) VALUES (?, ?)', [key, String(value)]);
    }

    /* ── Export all data ── */
    function getAllTransaksi({ tanggalMulai, tanggalAkhir } = {}) {
      if (_useFallback) {
        return new Promise(resolve => {
          let list = LS.get('transaksi') || [];
          if (tanggalMulai) list = list.filter(t => t.tanggal >= tanggalMulai);
          if (tanggalAkhir) list = list.filter(t => t.tanggal <= tanggalAkhir);
          list.sort((a,b) => (b.tanggal+b.waktu).localeCompare(a.tanggal+a.waktu));
          resolve(list);
        });
      }
      let sql = 'SELECT * FROM transaksi WHERE 1=1';
      const params = [];
      if (tanggalMulai) { sql += ' AND tanggal >= ?'; params.push(tanggalMulai); }
      if (tanggalAkhir) { sql += ' AND tanggal <= ?'; params.push(tanggalAkhir); }
      sql += ' ORDER BY tanggal DESC, waktu DESC';
      return exec(sql, params).then(r => {
        const rows = []; for(let i=0;i<r.rows.length;i++) rows.push(r.rows.item(i)); return rows;
      });
    }

    /* Public API */
    return {
      init,
      tambahTransaksi,
      hapusTransaksi,
      resetTransaksi,
      getTransaksi,
      getSummaryBulanIni,
      getSummaryKeseluruhan,
      getRecentTransaksi,
      getMonthlyChart,
      getMonthlyChartAll,
      getKategoriChart,
      getKategoriChartAll,
      getLaporanSummary,
      getRekap,
      getKategori,
      tambahKategori,
      hapusKategori,
      getJenis,
      tambahJenis,
      hapusJenis,
      getSetting,
      getAllSettings,
      setSetting,
      getAllTransaksi
    };
  })();

  global.DB = DB;

})(window);
