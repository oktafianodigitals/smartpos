/* ========================================================
   SmartPos — js/pages/setting.js
   Setting Page
   ======================================================== */
(function (global) {
  'use strict';

  const SettingPage = {

    async render() {
      return `
        <div class="page" id="page-setting">

          <!-- Grup 1: Profil Usaha -->
          <div class="setting-group">
            <div class="setting-group-title">Profil Usaha</div>
            <div class="setting-row">
              <div>
                <div class="setting-row-label">Nama Usaha / Toko</div>
                <div class="setting-row-sub">Digunakan pada laporan dan export</div>
              </div>
              <input type="text" id="input-nama-usaha" class="form-control"
                     style="max-width:180px" placeholder="Nama usaha..." maxlength="80" />
            </div>
            <div class="setting-row">
              <div class="setting-row-label">Zona Waktu</div>
              <select id="select-zona" class="form-control" style="width:auto">
                <option value="WIB">WIB (UTC+7)</option>
                <option value="WITA">WITA (UTC+8)</option>
                <option value="WIT">WIT (UTC+9)</option>
              </select>
            </div>
            <div class="setting-row" style="justify-content:flex-start;padding-top:8px;padding-bottom:14px">
              <button class="btn btn-primary btn-sm" id="btn-save-profil">
                <svg viewBox="0 0 24 24" width="15" height="15"><path d="M5 13l4 4L19 7"/></svg>
                Simpan Profil
              </button>
            </div>
          </div>

          <!-- Grup 2: Tampilan -->
          <div class="setting-group">
            <div class="setting-group-title">Tampilan</div>
            <div class="setting-row" style="flex-wrap:wrap;gap:10px">
              <div class="setting-row-label">Tema</div>
              <div class="theme-options">
                <button class="theme-btn active" data-theme="system">Sistem</button>
                <button class="theme-btn" data-theme="light">Terang</button>
                <button class="theme-btn" data-theme="dark">Gelap</button>
              </div>
            </div>
            <div class="setting-row" style="flex-wrap:wrap;gap:10px">
              <div class="setting-row-label">Warna Aksen</div>
              <div class="accent-options">
                <button class="accent-btn active" data-accent="blue"  style="background:#1976D2" title="Biru"></button>
                <button class="accent-btn"        data-accent="green" style="background:#2db973" title="Hijau"></button>
                <button class="accent-btn"        data-accent="purple"style="background:#ba30c7" title="Ungu"></button>
                <button class="accent-btn"        data-accent="orange"style="background:#5ebe32" title="Oranye"></button>
                <button class="accent-btn"        data-accent="red"   style="background:#C62828" title="Merah"></button>
              </div>
            </div>
          </div>

          <!-- Grup 3: Kategori Pengeluaran -->
          <div class="setting-group">
            <div class="setting-group-title">Kategori Pengeluaran</div>
            <div class="kategori-list" id="kategori-list"></div>
            <div class="add-chip-row">
              <input type="text" id="input-add-kat" class="add-chip-input"
                     placeholder="Tambah kategori..." maxlength="40" />
              <button class="add-chip-btn" id="btn-add-kat">Tambah</button>
            </div>
          </div>

          <!-- Grup 4: Jenis Pemasukan -->
          <div class="setting-group">
            <div class="setting-group-title">Jenis Pemasukan</div>
            <div class="kategori-list" id="jenis-list"></div>
            <div class="add-chip-row">
              <input type="text" id="input-add-jen" class="add-chip-input"
                     placeholder="Tambah jenis..." maxlength="40" />
              <button class="add-chip-btn" id="btn-add-jen">Tambah</button>
            </div>
          </div>

          <!-- Grup 5: Zona Berbahaya -->
          <div class="setting-group danger-zone">
            <div class="setting-group-title">⚠️ Zona Berbahaya</div>
            <div class="setting-row" style="flex-direction:column;align-items:flex-start">
              <div>
                <div class="setting-row-label">Reset Semua Data Transaksi</div>
                <div class="setting-row-sub">
                  Menghapus semua data transaksi secara permanen.<br>
                  Setting dan kategori tetap dipertahankan.
                </div>
              </div>
              <button class="btn btn-outline-danger btn-sm" id="btn-reset-data" style="margin-top:8px">
                <svg viewBox="0 0 24 24" width="15" height="15"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>
                Reset Semua Data
              </button>
            </div>
          </div>

          <!-- Grup 6: Tentang -->
          <div class="setting-group">
            <div class="setting-group-title">Tentang Aplikasi</div>
            <div class="about-section">
              <div class="about-logo">
                <svg width="36" height="36" viewBox="0 0 32 32" fill="none">
                  <rect width="32" height="32" rx="8" fill="var(--color-primary)"/>
                  <path d="M8 22L12 14L16 18L20 10L24 16" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                <span class="about-logo-text">SmartPos</span>
              </div>
              <div class="about-desc">
                Aplikasi pembukuan keuangan pribadi dan usaha yang simpel, cepat, dan andal.
                Catat pemasukan & pengeluaran, pantau laporan keuangan, dan export data ke Excel.
              </div>
              <div class="about-meta">
                Versi: 2.0.1<br>
                App ID: com.fiano.smartpos<br>
                Author: Fiano<br>
                Email: oktafiano.digitals@gmail.com
              </div>
            </div>
          </div>

        </div>
      `;
    },

    async init() {
      await this._loadSettings();
      this._bindEvents();
      await this._loadKategori();
      await this._loadJenis();
    },

    async _loadSettings() {
      const s = await DB.getAllSettings();
      const namaUsaha = s.nama_usaha || 'Usaha Saya';
      const tema      = s.tema      || 'system';
      const aksen     = s.aksen     || 'blue';
      const zona      = s.zona_waktu|| 'WIB';

      const el = document.getElementById('input-nama-usaha');
      if (el) el.value = namaUsaha;

      const zs = document.getElementById('select-zona');
      if (zs) zs.value = zona;

      // Theme buttons
      document.querySelectorAll('.theme-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.theme === tema);
      });

      // Accent buttons
      document.querySelectorAll('.accent-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.accent === aksen);
      });
    },

    _bindEvents() {
      // Save profil
      document.getElementById('btn-save-profil').addEventListener('click', async () => {
        const nama = document.getElementById('input-nama-usaha').value.trim();
        const zona = document.getElementById('select-zona').value;
        if (!nama) { Utils.toast('Nama usaha tidak boleh kosong', 'error'); return; }
        await Promise.all([
          DB.setSetting('nama_usaha', nama),
          DB.setSetting('zona_waktu', zona)
        ]);
        Utils.updateSidebarNama(nama);
        Utils.toast('Profil berhasil disimpan', 'success');
      });

      // Theme
      document.querySelectorAll('.theme-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          document.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          const t = btn.dataset.theme;
          Utils.applyTheme(t);
          await DB.setSetting('tema', t);
          Utils.toast('Tema diubah', 'success');
        });
      });

      // Accent
      document.querySelectorAll('.accent-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          document.querySelectorAll('.accent-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          const a = btn.dataset.accent;
          Utils.applyAccent(a);
          await DB.setSetting('aksen', a);
          Utils.toast('Warna aksen diubah', 'success');
        });
      });

      // Add kategori
      document.getElementById('btn-add-kat').addEventListener('click', () => this._addKategori());
      document.getElementById('input-add-kat').addEventListener('keydown', e => {
        if (e.key === 'Enter') this._addKategori();
      });

      // Add jenis
      document.getElementById('btn-add-jen').addEventListener('click', () => this._addJenis());
      document.getElementById('input-add-jen').addEventListener('keydown', e => {
        if (e.key === 'Enter') this._addJenis();
      });

      // Reset data
      document.getElementById('btn-reset-data').addEventListener('click', () => this._resetData());
    },

    async _loadKategori() {
      const list = await DB.getKategori();
      const el   = document.getElementById('kategori-list');
      if (!el) return;
      el.innerHTML = list.map(k => this._chipHtml(k, 'kat')).join('');
      el.querySelectorAll('.kategori-chip-del').forEach(btn => {
        btn.addEventListener('click', () => this._hapusKategori(parseInt(btn.dataset.id), btn.dataset.nama));
      });
    },

    async _loadJenis() {
      const list = await DB.getJenis();
      const el   = document.getElementById('jenis-list');
      if (!el) return;
      el.innerHTML = list.map(j => this._chipHtml(j, 'jen')).join('');
      el.querySelectorAll('.kategori-chip-del').forEach(btn => {
        btn.addEventListener('click', () => this._hapusJenis(parseInt(btn.dataset.id), btn.dataset.nama));
      });
    },

    _chipHtml(item, type) {
      const isProtected = item.nama === 'Lainnya';
      return `
        <span class="kategori-chip">
          ${item.nama}
          ${!isProtected
            ? `<button class="kategori-chip-del" data-id="${item.id}" data-nama="${item.nama}" title="Hapus">×</button>`
            : ''}
        </span>`;
    },

    async _addKategori() {
      const inp  = document.getElementById('input-add-kat');
      const nama = inp.value.trim();
      if (!nama) return;
      try {
        await DB.tambahKategori(nama);
        inp.value = '';
        await this._loadKategori();
        Utils.toast(`Kategori "${nama}" ditambahkan`, 'success');
      } catch (err) {
        Utils.toast('Kategori sudah ada atau gagal ditambahkan', 'error');
      }
    },

    async _hapusKategori(id, nama) {
      const ok = await Utils.confirm({
        title  : 'Hapus Kategori',
        message: `Hapus kategori "${nama}"?`,
        okText : 'Hapus',
        danger : true
      });
      if (!ok) return;
      await DB.hapusKategori(id);
      await this._loadKategori();
      Utils.toast(`Kategori "${nama}" dihapus`, 'success');
    },

    async _addJenis() {
      const inp  = document.getElementById('input-add-jen');
      const nama = inp.value.trim();
      if (!nama) return;
      try {
        await DB.tambahJenis(nama);
        inp.value = '';
        await this._loadJenis();
        Utils.toast(`Jenis "${nama}" ditambahkan`, 'success');
      } catch (err) {
        Utils.toast('Jenis sudah ada atau gagal ditambahkan', 'error');
      }
    },

    async _hapusJenis(id, nama) {
      const ok = await Utils.confirm({
        title  : 'Hapus Jenis',
        message: `Hapus jenis "${nama}"?`,
        okText : 'Hapus',
        danger : true
      });
      if (!ok) return;
      await DB.hapusJenis(id);
      await this._loadJenis();
      Utils.toast(`Jenis "${nama}" dihapus`, 'success');
    },

    async _resetData() {
      // Step 1
      const step1 = await Utils.confirm({
        title  : 'Reset Semua Data',
        message: 'Semua transaksi akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.',
        okText : 'Lanjutkan',
        danger : true
      });
      if (!step1) return;

      // Step 2: ketik RESET
      const step2 = await Utils.confirm({
        title       : 'Konfirmasi Akhir',
        message     : 'Ketik "RESET" untuk mengkonfirmasi penghapusan semua data transaksi.',
        requireInput: 'RESET',
        okText      : 'Hapus Semua Data',
        danger      : true
      });
      if (!step2) return;

      Utils.showLoading();
      try {
        await DB.resetTransaksi();

        // Hapus semua file export
        if (Utils.isCordova()) {
          const baseDir = FileManager.getBaseDir();
          if (baseDir) {
            await FileManager.deleteAllInDir(baseDir).catch(() => {});
          }
        }

        Utils.toast('✅ Semua data transaksi berhasil dihapus', 'success');
      } catch (err) {
        console.error('[Reset]', err);
        Utils.toast('Gagal mereset data', 'error');
      } finally {
        Utils.hideLoading();
      }
    }
  };

  global.SettingPage = SettingPage;

})(window);
