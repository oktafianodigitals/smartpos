/* ========================================================
   SmartPos — js/router.js
   Hash-based SPA Router + App Bootstrap
   ======================================================== */
(function (global) {
  'use strict';

  /* ── Page map ── */
  const PAGES = {
    dashboard: { module: () => DashboardPage, title: 'Dashboard'  },
    transaksi: { module: () => TransaksiPage, title: 'Transaksi'  },
    riwayat  : { module: () => RiwayatPage,   title: 'Riwayat'    },
    laporan  : { module: () => LaporanPage,   title: 'Laporan'    },
    setting  : { module: () => SettingPage,   title: 'Setting'    }
  };

  /* ── Router ── */
  const Router = {
    _current: null,

    getHash() {
      const hash = location.hash.replace('#', '').split('?')[0];
      return PAGES[hash] ? hash : 'dashboard';
    },

    async navigate(page) {
      const def = PAGES[page];
      if (!def) { this.navigate('dashboard'); return; }
      if (this._current === page) return;

      const container = document.getElementById('page-container');
      if (!container) return;

      this._current = page;

      // Update nav active states
      document.querySelectorAll('[data-page]').forEach(el => {
        el.classList.toggle('active', el.dataset.page === page);
      });

      // Update topbar title
      const titleEl = document.getElementById('page-title');
      if (titleEl) titleEl.textContent = def.title;

      // Topbar actions (export button only on laporan via desktop)
      const actionsEl = document.getElementById('topbar-actions');
      if (actionsEl) actionsEl.innerHTML = '';

      // Render page
      Utils.showLoading();
      try {
        const mod  = def.module();
        const html = await mod.render();
        container.innerHTML = html;
        await mod.init();
      } catch (err) {
        console.error('[Router] Page render error:', err);
        container.innerHTML = `
          <div class="page">
            <div class="empty-state">
              <div class="empty-icon"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/></svg></div>
              <p class="empty-title">Halaman tidak dapat dimuat</p>
              <p class="empty-sub">${err.message || 'Terjadi kesalahan'}</p>
            </div>
          </div>`;
      } finally {
        Utils.hideLoading();
      }
    },

    listen() {
      window.addEventListener('hashchange', () => {
        this.navigate(this.getHash());
      });
    }
  };

  /* ── App ── */
  const App = {
    async init() {
      console.log('[SmartPos] Initializing...');

      try {
        // Init DB
        await DB.init();
        console.log('[SmartPos] DB ready');

        // Apply saved theme + accent + nama usaha
        const [tema, aksen, namaUsaha] = await Promise.all([
          DB.getSetting('tema'),
          DB.getSetting('aksen'),
          DB.getSetting('nama_usaha')
        ]);
        Utils.applyTheme(tema  || 'system');
        Utils.applyAccent(aksen || 'blue');
        Utils.updateSidebarNama(namaUsaha || 'SmartPos');

        // Nav link clicks
        document.querySelectorAll('[data-page]').forEach(el => {
          el.addEventListener('click', e => {
            e.preventDefault();
            const page = el.dataset.page;
            location.hash = '#' + page;
          });
        });

        // Start router
        Router.listen();
        await Router.navigate(Router.getHash());

        console.log('[SmartPos] Ready');
      } catch (err) {
        console.error('[SmartPos] Init error:', err);
        Utils.toast('Gagal menginisialisasi aplikasi: ' + (err.message || ''), 'error');
      }
    }
  };

  global.App    = App;
  global.Router = Router;

})(window);
