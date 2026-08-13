/* ========================================================
   SmartPos — js/pages/dashboard.js
   Dashboard Page
   ======================================================== */
(function (global) {
  'use strict';

  let _barChart    = null;
  let _donutChart  = null;

  const DashboardPage = {

    async render() {
      return `
        <div class="page" id="page-dashboard">
          <div class="summary-grid" id="summary-grid">
            ${_skeletonCards()}
          </div>

          <div class="charts-row">
            <div class="chart-card">
              <div class="chart-title">
                <span>Pemasukan vs Pengeluaran</span>
              </div>
              <div class="chart-wrap">
                <canvas id="bar-chart"></canvas>
              </div>
            </div>
            <div class="chart-card">
              <div class="chart-title">
                <span>Distribusi Pengeluaran</span>
              </div>
              <div class="chart-wrap">
                <canvas id="donut-chart"></canvas>
              </div>
            </div>
          </div>

          <div class="card" style="margin-top:0">
            <div class="section-header">
              <span class="section-title">Transaksi Terbaru</span>
              <a href="#riwayat" class="btn btn-ghost btn-sm">Lihat Semua</a>
            </div>
            <div id="recent-list">
              <div class="empty-state">
                <div class="empty-icon">
                  <svg viewBox="0 0 24 24"><path d="M9 12h6M9 16h4M7 8h10M5 4h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1z"/></svg>
                </div>
                <p class="empty-sub">Memuat transaksi...</p>
              </div>
            </div>
          </div>
        </div>
      `;
    },

    async init() {
      await this.loadData();
    },

    async loadData() {
      try {
        const [summary, recent, chartMonths, donut] = await Promise.all([
          DB.getSummaryKeseluruhan(),
          DB.getRecentTransaksi(5),
          DB.getMonthlyChartAll(),
          DB.getKategoriChartAll()
        ]);

        this._renderSummary(summary);
        this._renderRecent(recent);
        this._renderBarChart(chartMonths);
        this._renderDonut(donut);
      } catch (err) {
        console.error('[Dashboard] Load error:', err);
        Utils.toast('Gagal memuat data dashboard', 'error');
      }
    },

    _renderSummary(s) {
      const saldo = s.totalPemasukan - s.totalPengeluaran;
      const grid  = document.getElementById('summary-grid');
      if (!grid) return;
      grid.innerHTML = `
        <div class="summary-card balance">
          <span class="summary-label">Saldo Bersih</span>
          <span class="summary-value balance">${Utils.formatRupiah(saldo)}</span>
          <span class="summary-sub">Total Pemasukan - Pengeluaran</span>
        </div>
        <div class="summary-card income">
          <span class="summary-label">Total Pemasukan</span>
          <span class="summary-value income">${Utils.formatRupiah(s.totalPemasukan)}</span>
          <span class="summary-sub">Keseluruhan transaksi masuk</span>
        </div>
        <div class="summary-card expense">
          <span class="summary-label">Total Pengeluaran</span>
          <span class="summary-value expense">${Utils.formatRupiah(s.totalPengeluaran)}</span>
          <span class="summary-sub">Keseluruhan transaksi keluar</span>
        </div>
        <div class="summary-card count">
          <span class="summary-label">Transaksi Hari Ini</span>
          <span class="summary-value count">${s.jumlahHariIni}</span>
          <span class="summary-sub">Transaksi tercatat</span>
        </div>
      `;
    },

    _renderRecent(list) {
      const el = document.getElementById('recent-list');
      if (!el) return;
      if (!list || list.length === 0) {
        el.innerHTML = `
          <div class="empty-state">
            <div class="empty-icon">
              <svg viewBox="0 0 24 24"><path d="M9 12h6M9 16h4M7 8h10M5 4h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1z"/></svg>
            </div>
            <p class="empty-title">Belum ada transaksi</p>
            <p class="empty-sub">Tambah transaksi pertama Anda</p>
          </div>`;
        return;
      }
      el.innerHTML = list.map(t => {
        const isIncome = t.tipe === 'pemasukan';
        const kat = isIncome ? (t.jenis || t.kategori) : t.kategori;
        const icon = isIncome ? Utils.incomeIcon() : Utils.expenseIcon();
        return `
          <div class="recent-item">
            <div class="recent-icon ${isIncome ? 'income' : 'expense'}">${icon}</div>
            <div class="recent-info">
              <div class="recent-kat">${Utils.truncate(kat, 20)}</div>
              <div class="recent-date">${Utils.formatDate(t.tanggal)} · ${t.waktu.slice(0,5)}</div>
            </div>
            <div class="recent-nominal ${isIncome ? 'income' : 'expense'}">
              ${isIncome ? '+' : '-'}${Utils.formatRupiah(t.nominal)}
            </div>
          </div>`;
      }).join('');
    },

    _renderBarChart(data) {
      const canvas = document.getElementById('bar-chart');
      if (!canvas || !window.Chart) return;
      if (_barChart) { _barChart.destroy(); _barChart = null; }

      const labels    = data.map(d => Utils.formatMonth(d.bulan));
      const pemasukan = data.map(d => d.pemasukan);
      const pengeluar = data.map(d => d.pengeluaran);

      _barChart = new Chart(canvas, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              label: 'Pemasukan',
              data : pemasukan,
              backgroundColor: 'rgba(46,125,50,.75)',
              borderRadius: 4,
              borderSkipped: false
            },
            {
              label: 'Pengeluaran',
              data : pengeluar,
              backgroundColor: 'rgba(198,40,40,.75)',
              borderRadius: 4,
              borderSkipped: false
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          plugins: {
            legend: { position: 'bottom', labels: { font: { family: 'Plus Jakarta Sans', size: 11 }, boxWidth: 12, padding: 12 } },
            tooltip: {
              callbacks: {
                label: ctx => `${ctx.dataset.label}: ${Utils.formatRupiah(ctx.raw)}`
              }
            }
          },
          scales: {
            x: { grid: { display: false }, ticks: { font: { family: 'Plus Jakarta Sans', size: 10 } } },
            y: {
              grid: { color: 'rgba(0,0,0,.05)' },
              ticks: {
                font: { family: 'Plus Jakarta Sans', size: 10 },
                callback: v => {
                  if (v >= 1000000) return 'Rp' + (v/1000000).toFixed(1) + 'jt';
                  if (v >= 1000) return 'Rp' + (v/1000).toFixed(0) + 'rb';
                  return 'Rp' + v;
                }
              }
            }
          }
        }
      });
    },

    _renderDonut(data) {
      const canvas = document.getElementById('donut-chart');
      if (!canvas || !window.Chart) return;
      if (_donutChart) { _donutChart.destroy(); _donutChart = null; }

      if (!data || data.length === 0) {
        canvas.parentElement.innerHTML = `
          <div class="empty-state" style="padding:24px 0">
            <div class="empty-icon"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5M12 16h.01"/></svg></div>
            <p class="empty-sub">Belum ada data pengeluaran</p>
          </div>`;
        return;
      }

      const COLORS = ['#1976D2','#C62828','#2E7D32','#E65100','#6A1B9A',
                      '#00695C','#F57F17','#283593','#558B2F','#4E342E'];
      _donutChart = new Chart(canvas, {
        type: 'doughnut',
        data: {
          labels: data.map(d => d.kategori),
          datasets: [{
            data: data.map(d => d.total),
            backgroundColor: data.map((_, i) => COLORS[i % COLORS.length]),
            borderWidth: 2,
            borderColor: 'var(--color-surface)'
          }]
        },
        options: {
          responsive: true,
          cutout: '65%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: { font: { family: 'Plus Jakarta Sans', size: 10 }, boxWidth: 10, padding: 8 }
            },
            tooltip: {
              callbacks: {
                label: ctx => `${ctx.label}: ${Utils.formatRupiah(ctx.raw)}`
              }
            }
          }
        }
      });
    }
  };

  function _skeletonCards() {
    return `
      <div class="summary-card income"><span class="summary-label">Pemasukan</span><span class="summary-value income">Rp 0</span></div>
      <div class="summary-card expense"><span class="summary-label">Pengeluaran</span><span class="summary-value expense">Rp 0</span></div>
      <div class="summary-card balance"><span class="summary-label">Saldo</span><span class="summary-value balance">Rp 0</span></div>
      <div class="summary-card count"><span class="summary-label">Hari Ini</span><span class="summary-value count">0</span></div>
    `;
  }

  global.DashboardPage = DashboardPage;

})(window);
