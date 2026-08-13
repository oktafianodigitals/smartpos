/* ========================================================
   SmartPos — js/pages/riwayat.js
   Riwayat Transaksi Page
   ======================================================== */
(function (global) {
  'use strict';

  const PAGE_SIZE = 20;

  const RiwayatPage = {
    _filter: { tipe: 'semua', bulan: '', kategori: '' },
    _page  : 1,
    _total : 0,
    _rows  : [],
    _kategoriAll: [],
    _jenisAll   : [],

    async render() {
      const bulan = Utils.currentYM();
      return `
        <div class="page" id="page-riwayat">
          <div class="filter-bar" id="riwayat-filter">
            <select id="filter-tipe" class="form-control" style="width:auto;padding:7px 32px 7px 10px">
              <option value="semua">Semua Tipe</option>
              <option value="pemasukan">Pemasukan</option>
              <option value="pengeluaran">Pengeluaran</option>
            </select>
            <input type="month" id="filter-bulan" value="${bulan}"
                   style="padding:7px 10px;border:1.5px solid var(--color-border);border-radius:var(--radius-md);background:var(--color-surface);color:var(--color-text);font-family:inherit;font-size:13px;outline:none" />
            <select id="filter-kat" class="form-control" style="width:auto;padding:7px 32px 7px 10px">
              <option value="">Semua Kategori</option>
            </select>
            <button class="btn btn-ghost btn-sm" id="btn-reset-filter">Reset</button>
          </div>

          <div id="riwayat-list"></div>
          <div id="riwayat-pagination"></div>

          <div class="rekap-bar" id="rekap-bar">
            <div class="rekap-item">
              <span class="rekap-label">Total Masuk</span>
              <span class="rekap-value income" id="rek-masuk">Rp 0</span>
            </div>
            <div class="rekap-item">
              <span class="rekap-label">Total Keluar</span>
              <span class="rekap-value expense" id="rek-keluar">Rp 0</span>
            </div>
            <div class="rekap-item">
              <span class="rekap-label">Saldo Periode</span>
              <span class="rekap-value balance" id="rek-saldo">Rp 0</span>
            </div>
          </div>
        </div>
      `;
    },

    async init() {
      this._filter = { tipe: 'semua', bulan: Utils.currentYM(), kategori: '' };
      this._page   = 1;

      // Load kategori options
      const [kat, jen] = await Promise.all([DB.getKategori(), DB.getJenis()]);
      this._kategoriAll = kat;
      this._jenisAll    = jen;
      this._populateKatFilter();

      // Bind filters
      document.getElementById('filter-tipe').addEventListener('change', () => {
        this._filter.tipe = document.getElementById('filter-tipe').value;
        this._populateKatFilter();
        this._page = 1;
        this.loadData();
      });
      document.getElementById('filter-bulan').addEventListener('change', () => {
        this._filter.bulan = document.getElementById('filter-bulan').value;
        this._page = 1;
        this.loadData();
      });
      document.getElementById('filter-kat').addEventListener('change', () => {
        this._filter.kategori = document.getElementById('filter-kat').value;
        this._page = 1;
        this.loadData();
      });
      document.getElementById('btn-reset-filter').addEventListener('click', () => {
        this._filter = { tipe: 'semua', bulan: Utils.currentYM(), kategori: '' };
        this._page = 1;
        document.getElementById('filter-tipe').value  = 'semua';
        document.getElementById('filter-bulan').value = Utils.currentYM();
        document.getElementById('filter-kat').value   = '';
        this._populateKatFilter();
        this.loadData();
      });

      await this.loadData();
    },

    _populateKatFilter() {
      const tipe = this._filter.tipe;
      const sel  = document.getElementById('filter-kat');
      if (!sel) return;
      let opts = '<option value="">Semua Kategori</option>';
      if (tipe === 'semua' || tipe === 'pengeluaran') {
        this._kategoriAll.forEach(k => { opts += `<option value="${k.nama}">${k.nama}</option>`; });
      }
      if (tipe === 'semua' || tipe === 'pemasukan') {
        if (tipe === 'semua') opts += '<option disabled>──────────</option>';
        this._jenisAll.forEach(j => { opts += `<option value="${j.nama}">${j.nama}</option>`; });
      }
      sel.innerHTML = opts;
    },

    async loadData() {
      Utils.showLoading();
      try {
        const offset = (this._page - 1) * PAGE_SIZE;
        const result = await DB.getTransaksi({
          tipe    : this._filter.tipe,
          bulan   : this._filter.bulan,
          kategori: this._filter.kategori,
          limit   : PAGE_SIZE,
          offset
        });
        this._rows  = result.rows;
        this._total = result.total;

        // Rekap keseluruhan (tanpa pagination)
        const all = await DB.getTransaksi({
          tipe    : this._filter.tipe,
          bulan   : this._filter.bulan,
          kategori: this._filter.kategori
        });
        this._renderRekap(all.rows);
        this._renderList(this._rows);
        this._renderPagination();
      } catch (err) {
        console.error('[Riwayat] Load error:', err);
        Utils.toast('Gagal memuat riwayat', 'error');
      } finally {
        Utils.hideLoading();
      }
    },

    _renderList(rows) {
      const el = document.getElementById('riwayat-list');
      if (!el) return;

      if (!rows || rows.length === 0) {
        el.innerHTML = `
          <div class="empty-state">
            <div class="empty-icon"><svg viewBox="0 0 24 24"><path d="M9 12h6M9 16h4M7 8h10M5 4h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1z"/></svg></div>
            <p class="empty-title">Tidak ada transaksi</p>
            <p class="empty-sub">Coba ubah filter atau tambah transaksi baru</p>
          </div>`;
        return;
      }

      // Group by tanggal
      const grouped = {};
      rows.forEach(t => {
        if (!grouped[t.tanggal]) grouped[t.tanggal] = [];
        grouped[t.tanggal].push(t);
      });

      let html = '';
      Object.keys(grouped).sort((a, b) => b.localeCompare(a)).forEach(tanggal => {
        const items   = grouped[tanggal];
        const subIn   = items.filter(t=>t.tipe==='pemasukan').reduce((s,t)=>s+t.nominal,0);
        const subOut  = items.filter(t=>t.tipe==='pengeluaran').reduce((s,t)=>s+t.nominal,0);
        const subStr  = (subIn > 0 ? `+${Utils.formatRupiah(subIn)} ` : '')
                      + (subOut > 0 ? `-${Utils.formatRupiah(subOut)}` : '');

        html += `
          <div class="trx-group">
            <div class="trx-date-header">
              <span class="trx-date-label">${Utils.formatDateLong(tanggal)}</span>
              <span class="trx-date-sub">${subStr}</span>
            </div>
            ${items.map(t => this._renderItem(t)).join('')}
          </div>`;
      });

      el.innerHTML = html;

      // Bind delete buttons
      el.querySelectorAll('.trx-delete-btn').forEach(btn => {
        btn.addEventListener('click', () => this._hapus(parseInt(btn.dataset.id)));
      });
    },

    _renderItem(t) {
      const isIncome = t.tipe === 'pemasukan';
      const kat  = isIncome ? (t.jenis || t.kategori) : t.kategori;
      const icon = isIncome ? Utils.incomeIcon() : Utils.expenseIcon();
      return `
        <div class="trx-item" data-id="${t.id}">
          <div class="trx-icon-wrap ${isIncome ? 'income' : 'expense'}">${icon}</div>
          <div class="trx-info">
            <div class="trx-kategori">${Utils.truncate(kat, 22)}</div>
            <div class="trx-keterangan">${t.keterangan || '—'}</div>
          </div>
          <div class="trx-meta">
            <span class="trx-nominal ${isIncome ? 'income' : 'expense'}">
              ${isIncome ? '+' : '-'}${Utils.formatRupiah(t.nominal)}
            </span>
            <span class="trx-time">${t.waktu.slice(0,5)}</span>
          </div>
          <button class="trx-delete-btn" data-id="${t.id}" title="Hapus">
            <svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>
          </button>
        </div>`;
    },

    _renderRekap(rows) {
      const masuk  = rows.filter(t=>t.tipe==='pemasukan').reduce((s,t)=>s+t.nominal,0);
      const keluar = rows.filter(t=>t.tipe==='pengeluaran').reduce((s,t)=>s+t.nominal,0);
      const saldo  = masuk - keluar;
      const rm = document.getElementById('rek-masuk');
      const rk = document.getElementById('rek-keluar');
      const rs = document.getElementById('rek-saldo');
      if (rm) rm.textContent = Utils.formatRupiah(masuk);
      if (rk) rk.textContent = Utils.formatRupiah(keluar);
      if (rs) rs.textContent = Utils.formatRupiah(saldo);
    },

    _renderPagination() {
      const el = document.getElementById('riwayat-pagination');
      if (!el) return;
      const totalPages = Math.ceil(this._total / PAGE_SIZE);
      if (totalPages <= 1) { el.innerHTML = ''; return; }

      let html = '<div class="pagination">';
      html += `<button class="page-btn" id="pag-prev" ${this._page === 1 ? 'disabled' : ''}>
                 <svg viewBox="0 0 24 24" width="16" height="16"><path d="M15 18l-6-6 6-6"/></svg>
               </button>`;

      // Show limited range
      const start = Math.max(1, this._page - 2);
      const end   = Math.min(totalPages, this._page + 2);
      if (start > 1) html += `<button class="page-btn" data-p="1">1</button>${start > 2 ? '<span style="padding:0 4px;color:var(--color-muted)">…</span>' : ''}`;
      for (let i = start; i <= end; i++) {
        html += `<button class="page-btn ${i===this._page?'active':''}" data-p="${i}">${i}</button>`;
      }
      if (end < totalPages) html += `${end < totalPages-1 ? '<span style="padding:0 4px;color:var(--color-muted)">…</span>' : ''}<button class="page-btn" data-p="${totalPages}">${totalPages}</button>`;

      html += `<button class="page-btn" id="pag-next" ${this._page === totalPages ? 'disabled' : ''}>
                 <svg viewBox="0 0 24 24" width="16" height="16"><path d="M9 18l6-6-6-6"/></svg>
               </button>`;
      html += '</div>';
      el.innerHTML = html;

      el.querySelectorAll('.page-btn[data-p]').forEach(btn => {
        btn.addEventListener('click', () => {
          this._page = parseInt(btn.dataset.p);
          this.loadData();
          document.getElementById('page-container').scrollTop = 0;
        });
      });
      const prev = document.getElementById('pag-prev');
      const next = document.getElementById('pag-next');
      if (prev) prev.addEventListener('click', () => { if (this._page > 1) { this._page--; this.loadData(); } });
      if (next) next.addEventListener('click', () => { if (this._page < totalPages) { this._page++; this.loadData(); } });
    },

    async _hapus(id) {
      const ok = await Utils.confirm({
        title  : 'Hapus Transaksi',
        message: 'Transaksi ini akan dihapus permanen. Yakin?',
        okText : 'Hapus',
        danger : true
      });
      if (!ok) return;
      try {
        await DB.hapusTransaksi(id);
        Utils.toast('Transaksi dihapus', 'success');
        if (this._rows.length === 1 && this._page > 1) this._page--;
        await this.loadData();
      } catch (err) {
        Utils.toast('Gagal menghapus transaksi', 'error');
      }
    }
  };

  global.RiwayatPage = RiwayatPage;

})(window);
