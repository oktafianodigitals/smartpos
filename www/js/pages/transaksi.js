/* ========================================================
   SmartPos — js/pages/transaksi.js
   Transaksi Input Page
   ======================================================== */
(function (global) {
  'use strict';

  const TransaksiPage = {
    _tipe: 'pengeluaran',
    _kategori: [],
    _jenis: [],

    async render() {
      return `
        <div class="page" id="page-transaksi">
          <div class="type-toggle">
            <button class="type-toggle-btn" data-type="pengeluaran" id="btn-pengeluaran">
              <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12l7 7 7-7"/></svg>
              Pengeluaran
            </button>
            <button class="type-toggle-btn active" data-type="pemasukan" id="btn-pemasukan">
              <svg viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
              Pemasukan
            </button>
          </div>

          <div class="card">

            <div id="form-pemasukan" style="display:none">
              <div class="form-group">
                <label class="form-label">Jumlah Pemasukan <span class="required">*</span></label>
                <div class="nominal-input-wrap">
                  <span class="nominal-prefix">Rp</span>
                  <input type="text" id="nominal-pemasukan" class="form-control"
                         inputmode="numeric" placeholder="0" autocomplete="off" />
                </div>
                <div class="form-error" id="err-nominal-m">Nominal harus lebih dari 0</div>
              </div>
              <div class="form-group">
                <label class="form-label">Jenis Transaksi <span class="required">*</span></label>
                <select id="jenis-select" class="form-control">
                  <option value="">Pilih jenis...</option>
                </select>
                <div class="form-error" id="err-jenis">Pilih jenis terlebih dahulu</div>
              </div>
              <div class="form-group">
                <label class="form-label">Keterangan</label>
                <input type="text" id="keterangan-pemasukan" class="form-control"
                       placeholder="Opsional..." maxlength="200" />
              </div>
              <div class="form-group">
                <label class="form-label">Tanggal <span class="required">*</span></label>
                <input type="date" id="tanggal-pemasukan" class="form-control" />
              </div>
              <button class="btn btn-income btn-full" id="btn-simpan-pemasukan">
                <svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 13l4 4L19 7"/></svg>
                Simpan Pemasukan
              </button>
            </div>
            
            <div id="form-pengeluaran">
              <div class="form-group">
                <label class="form-label">Jumlah Pengeluaran <span class="required">*</span></label>
                <div class="nominal-input-wrap">
                  <span class="nominal-prefix">Rp</span>
                  <input type="text" id="nominal-pengeluaran" class="form-control"
                         inputmode="numeric" placeholder="0" autocomplete="off" />
                </div>
                <div class="form-error" id="err-nominal-p">Nominal harus lebih dari 0</div>
              </div>
              <div class="form-group">
                <label class="form-label">Kategori Pengeluaran <span class="required">*</span></label>
                <select id="kategori-select" class="form-control">
                  <option value="">Pilih kategori...</option>
                </select>
                <div class="form-error" id="err-kategori">Pilih kategori terlebih dahulu</div>
              </div>
              <div class="form-group">
                <label class="form-label">Keterangan</label>
                <input type="text" id="keterangan-pengeluaran" class="form-control"
                       placeholder="Opsional..." maxlength="200" />
              </div>
              <div class="form-group">
                <label class="form-label">Tanggal <span class="required">*</span></label>
                <input type="date" id="tanggal-pengeluaran" class="form-control" />
              </div>
              <button class="btn btn-expense btn-full" id="btn-simpan-pengeluaran">
                <svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 13l4 4L19 7"/></svg>
                Simpan Pengeluaran
              </button>
            </div>
            
          </div>
        </div>
      `;
    },

    async init() {
      this._tipe = 'pemasukan';

      // Set default dates
      const today = Utils.todayISO();
      document.getElementById('tanggal-pengeluaran').value = today;
      document.getElementById('tanggal-pemasukan').value   = today;

      // Load kategori & jenis
      await this._loadOptions();

      // Bind type toggle
      document.getElementById('btn-pengeluaran').addEventListener('click', () => this._setTipe('pengeluaran'));
      document.getElementById('btn-pemasukan').addEventListener('click',   () => this._setTipe('pemasukan'));

      // Set default tampilan ke pemasukan
      this._setTipe('pemasukan');

      // Bind nominal inputs
      Utils.bindNominalInput(document.getElementById('nominal-pengeluaran'));
      Utils.bindNominalInput(document.getElementById('nominal-pemasukan'));

      // Bind submit buttons
      document.getElementById('btn-simpan-pengeluaran').addEventListener('click', () => this._simpan('pengeluaran'));
      document.getElementById('btn-simpan-pemasukan').addEventListener('click',   () => this._simpan('pemasukan'));
    },

    async _loadOptions() {
      const [kat, jen] = await Promise.all([DB.getKategori(), DB.getJenis()]);
      this._kategori = kat;
      this._jenis    = jen;

      const ks = document.getElementById('kategori-select');
      ks.innerHTML = '<option value="">Pilih kategori...</option>'
        + kat.map(k => `<option value="${k.nama}">${k.nama}</option>`).join('');

      const js = document.getElementById('jenis-select');
      js.innerHTML = '<option value="">Pilih jenis...</option>'
        + jen.map(j => `<option value="${j.nama}">${j.nama}</option>`).join('');
    },

    _setTipe(tipe) {
      this._tipe = tipe;
      const isP = tipe === 'pengeluaran';

      document.getElementById('btn-pengeluaran').classList.toggle('active', isP);
      document.getElementById('btn-pemasukan').classList.toggle('active', !isP);
      document.getElementById('form-pengeluaran').style.display = isP ? '' : 'none';
      document.getElementById('form-pemasukan').style.display   = isP ? 'none' : '';
    },

    _validate(tipe) {
      let ok = true;
      if (tipe === 'pengeluaran') {
        const n = Utils.parseNominal(document.getElementById('nominal-pengeluaran').value);
        const k = document.getElementById('kategori-select').value;
        const errN = document.getElementById('err-nominal-p');
        const errK = document.getElementById('err-kategori');
        errN.classList.toggle('visible', n <= 0);
        errK.classList.toggle('visible', !k);
        document.getElementById('nominal-pengeluaran').classList.toggle('error', n <= 0);
        document.getElementById('kategori-select').classList.toggle('error', !k);
        if (n <= 0 || !k) ok = false;
      } else {
        const n = Utils.parseNominal(document.getElementById('nominal-pemasukan').value);
        const j = document.getElementById('jenis-select').value;
        const errN = document.getElementById('err-nominal-m');
        const errJ = document.getElementById('err-jenis');
        errN.classList.toggle('visible', n <= 0);
        errJ.classList.toggle('visible', !j);
        document.getElementById('nominal-pemasukan').classList.toggle('error', n <= 0);
        document.getElementById('jenis-select').classList.toggle('error', !j);
        if (n <= 0 || !j) ok = false;
      }
      return ok;
    },

    async _simpan(tipe) {
      if (!this._validate(tipe)) return;

      const isP = tipe === 'pengeluaran';
      const nominal    = Utils.parseNominal(document.getElementById(isP ? 'nominal-pengeluaran' : 'nominal-pemasukan').value);
      const kategori   = isP ? document.getElementById('kategori-select').value : '';
      const jenis      = isP ? '' : document.getElementById('jenis-select').value;
      const keterangan = document.getElementById(isP ? 'keterangan-pengeluaran' : 'keterangan-pemasukan').value.trim();
      const tanggal    = document.getElementById(isP ? 'tanggal-pengeluaran' : 'tanggal-pemasukan').value || Utils.todayISO();
      const waktu      = Utils.nowTime();

      const btn = document.getElementById(isP ? 'btn-simpan-pengeluaran' : 'btn-simpan-pemasukan');
      btn.disabled = true;
      btn.textContent = 'Menyimpan...';

      try {
        await DB.tambahTransaksi({ tipe, nominal, kategori, jenis, keterangan, tanggal, waktu });
        Utils.toast(`✅ ${isP ? 'Pengeluaran' : 'Pemasukan'} ${Utils.formatRupiah(nominal)} berhasil dicatat`, 'success');
        this._resetForm(tipe);
      } catch (err) {
        console.error('[Transaksi] Simpan error:', err);
        Utils.toast('Gagal menyimpan transaksi', 'error');
      } finally {
        btn.disabled = false;
        btn.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 13l4 4L19 7"/></svg> Simpan ${isP ? 'Pengeluaran' : 'Pemasukan'}`;
      }
    },

    _resetForm(tipe) {
      const isP = tipe === 'pengeluaran';
      document.getElementById(isP ? 'nominal-pengeluaran' : 'nominal-pemasukan').value = '';
      document.getElementById(isP ? 'kategori-select'     : 'jenis-select').value      = '';
      document.getElementById(isP ? 'keterangan-pengeluaran' : 'keterangan-pemasukan').value = '';
      document.getElementById(isP ? 'tanggal-pengeluaran' : 'tanggal-pemasukan').value = Utils.todayISO();
      // Clear errors
      ['err-nominal-p','err-nominal-m','err-kategori','err-jenis'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.remove('visible');
      });
      ['nominal-pengeluaran','nominal-pemasukan','kategori-select','jenis-select'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.remove('error');
      });
    }
  };

  global.TransaksiPage = TransaksiPage;

})(window);