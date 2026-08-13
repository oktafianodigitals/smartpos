/* ========================================================
   SmartPos — js/pages/laporan.js
   Laporan Keuangan Page
   ======================================================== */
(function (global) {
  'use strict';

  let _barChart   = null;
  let _donutChart = null;
  let _lineChart  = null;

  const LaporanPage = {
    _period: 'bulan',
    _custom: { mulai: '', akhir: '' },

    async render() {
      return `
        <div class="page" id="page-laporan">

          <div class="page-header">
            <h2>Laporan Keuangan</h2>
            <button class="btn btn-primary btn-sm" id="btn-export-excel">
              <svg viewBox="0 0 24 24" width="16" height="16"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              Export Excel
            </button>
          </div>

          <div class="period-tabs" id="period-tabs">
            <button class="period-tab active" data-period="tahun">Tahun Ini</button>
            <button class="period-tab" data-period="bulan">Bulan Ini</button>
            <button class="period-tab" data-period="3bulan">3 Bulan</button>
            <button class="period-tab" data-period="6bulan">6 Bulan</button>
            <button class="period-tab" data-period="custom">Custom</button>
          </div>

          <div id="custom-range-wrap" style="display:none">
            <div class="custom-range">
              <label>Dari:</label>
              <input type="date" id="custom-mulai" />
              <label>Sampai:</label>
              <input type="date" id="custom-akhir" />
              <button class="btn btn-primary btn-sm" id="btn-apply-custom">Terapkan</button>
            </div>
          </div>

          <div class="period-display" id="period-display"></div>

          <div class="laporan-summary" id="laporan-summary">
            <div class="laporan-card"><div class="laporan-card-label">Total Pemasukan</div><div class="laporan-card-value income" id="lsum-in">Rp 0</div></div>
            <div class="laporan-card"><div class="laporan-card-label">Total Pengeluaran</div><div class="laporan-card-value expense" id="lsum-out">Rp 0</div></div>
            <div class="laporan-card"><div class="laporan-card-label">Saldo Akhir</div><div class="laporan-card-value balance" id="lsum-bal">Rp 0</div></div>
            <div class="laporan-card"><div class="laporan-card-label">Jumlah Transaksi</div><div class="laporan-card-value neutral" id="lsum-cnt">0</div></div>
          </div>

          <div class="charts-row">
            <div class="chart-card">
              <div class="chart-title">Pemasukan vs Pengeluaran per Bulan</div>
              <div class="chart-wrap"><canvas id="lap-bar-chart"></canvas></div>
            </div>
            <div class="chart-card">
              <div class="chart-title">Distribusi Pengeluaran per Kategori</div>
              <div class="chart-wrap"><canvas id="lap-donut-chart"></canvas></div>
            </div>
          </div>

          <div class="chart-card">
            <div class="chart-title">Tren Saldo Kumulatif</div>
            <div class="chart-wrap"><canvas id="lap-line-chart"></canvas></div>
          </div>

          <div class="card">
            <div class="section-title" style="margin-bottom:12px">Rekap per Bulan</div>
            <div class="table-wrap">
              <table class="data-table" id="rekap-table">
                <thead>
                  <tr>
                    <th>Bulan</th><th>Pemasukan</th><th>Pengeluaran</th><th>Selisih</th>
                  </tr>
                </thead>
                <tbody id="rekap-tbody"></tbody>
              </table>
            </div>
          </div>

        </div>
      `;
    },

    async init() {
      this._period = 'tahun';

      // Period tabs
      document.getElementById('period-tabs').addEventListener('click', e => {
        const btn = e.target.closest('.period-tab');
        if (!btn) return;
        document.querySelectorAll('.period-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this._period = btn.dataset.period;
        const customWrap = document.getElementById('custom-range-wrap');
        customWrap.style.display = this._period === 'custom' ? '' : 'none';
        if (this._period !== 'custom') this.loadData();
      });

      document.getElementById('btn-apply-custom').addEventListener('click', () => {
        this._custom.mulai = document.getElementById('custom-mulai').value;
        this._custom.akhir = document.getElementById('custom-akhir').value;
        if (!this._custom.mulai || !this._custom.akhir) {
          Utils.toast('Pilih tanggal mulai dan akhir', 'error'); return;
        }
        if (this._custom.mulai > this._custom.akhir) {
          Utils.toast('Tanggal mulai harus sebelum tanggal akhir', 'error'); return;
        }
        this.loadData();
      });

      document.getElementById('btn-export-excel').addEventListener('click', () => this._doExport());

      // Set custom default
      const today = Utils.todayISO();
      const firstDOM = today.slice(0,7) + '-01';
      document.getElementById('custom-mulai').value = firstDOM;
      document.getElementById('custom-akhir').value = today;

      await this.loadData();
    },

    _getRange() {
      const today = Utils.todayISO();
      const ym    = Utils.currentYM();
      const year  = today.slice(0, 4);

      switch (this._period) {
        case 'bulan':
          return { mulai: ym + '-01', akhir: today, label: 'Bulan: ' + Utils.formatMonth(ym) };
        case '3bulan': {
          const months = Utils.lastNMonths(3);
          return { mulai: months[0] + '-01', akhir: today, label: '3 Bulan Terakhir' };
        }
        case '6bulan': {
          const months = Utils.lastNMonths(6);
          return { mulai: months[0] + '-01', akhir: today, label: '6 Bulan Terakhir' };
        }
        case 'tahun':
          return { mulai: year + '-01-01', akhir: today, label: 'Tahun ' + year };
        case 'custom':
          return {
            mulai: this._custom.mulai,
            akhir: this._custom.akhir,
            label: `${Utils.formatDate(this._custom.mulai)} s/d ${Utils.formatDate(this._custom.akhir)}`
          };
        default:
          return { mulai: ym + '-01', akhir: today, label: '' };
      }
    },

    _getMonths() {
      const range = this._getRange();
      if (!range.mulai || !range.akhir) return [];
      const months = [];
      const start = new Date(range.mulai.slice(0,7) + '-01');
      const end   = new Date(range.akhir.slice(0,7) + '-01');
      while (start <= end) {
        months.push(`${start.getFullYear()}-${String(start.getMonth()+1).padStart(2,'0')}`);
        start.setMonth(start.getMonth() + 1);
      }
      return months;
    },

    async loadData() {
      const range = this._getRange();
      if (!range.mulai || !range.akhir) return;

      Utils.showLoading();
      try {
        const months = this._getMonths();
        const [summary, rekap] = await Promise.all([
          DB.getLaporanSummary({ tanggalMulai: range.mulai, tanggalAkhir: range.akhir }),
          DB.getRekap(months)
        ]);

        // Distribusi kategori
        const allTrx = await DB.getAllTransaksi({ tanggalMulai: range.mulai, tanggalAkhir: range.akhir });
        const distMap = {};
        allTrx.filter(t=>t.tipe==='pengeluaran').forEach(t => {
          distMap[t.kategori] = (distMap[t.kategori]||0) + t.nominal;
        });
        const distribusi = Object.entries(distMap)
          .map(([k,v])=>({kategori:k,total:v}))
          .sort((a,b)=>b.total-a.total);

        // Period display
        const pd = document.getElementById('period-display');
        if (pd) pd.textContent = range.label;

        this._renderSummary(summary);
        this._renderBarChart(rekap);
        this._renderDonut(distribusi);
        this._renderLine(rekap);
        this._renderRekapTable(rekap);

        this._lastRange = range;
      } catch (err) {
        console.error('[Laporan] Load error:', err);
        Utils.toast('Gagal memuat laporan', 'error');
      } finally {
        Utils.hideLoading();
      }
    },

    _renderSummary(s) {
      const saldo = s.totalPemasukan - s.totalPengeluaran;
      const avgMonths = this._getMonths().length || 1;
      document.getElementById('lsum-in').textContent  = Utils.formatRupiah(s.totalPemasukan);
      document.getElementById('lsum-out').textContent = Utils.formatRupiah(s.totalPengeluaran);
      document.getElementById('lsum-bal').textContent = Utils.formatRupiah(saldo);
      document.getElementById('lsum-cnt').textContent = s.jumlahTransaksi;
    },

    _renderBarChart(rekap) {
      const canvas = document.getElementById('lap-bar-chart');
      if (!canvas || !window.Chart) return;
      if (_barChart) { _barChart.destroy(); _barChart = null; }

      _barChart = new Chart(canvas, {
        type: 'bar',
        data: {
          labels  : rekap.map(r => Utils.formatMonth(r.bulan)),
          datasets: [
            { label: 'Pemasukan',   data: rekap.map(r=>r.pemasukan),   backgroundColor:'rgba(46,125,50,.75)',  borderRadius:4, borderSkipped:false },
            { label: 'Pengeluaran', data: rekap.map(r=>r.pengeluaran), backgroundColor:'rgba(198,40,40,.75)', borderRadius:4, borderSkipped:false }
          ]
        },
        options: {
          responsive: true,
          plugins: {
            legend: { position:'bottom', labels:{ font:{family:'Plus Jakarta Sans',size:11}, boxWidth:12, padding:10 } },
            tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${Utils.formatRupiah(ctx.raw)}` } }
          },
          scales: {
            x: { grid:{display:false}, ticks:{font:{family:'Plus Jakarta Sans',size:10}} },
            y: { grid:{color:'rgba(0,0,0,.05)'}, ticks:{ font:{family:'Plus Jakarta Sans',size:10}, callback: v => v >= 1000000 ? 'Rp'+(v/1000000).toFixed(1)+'jt' : v >= 1000 ? 'Rp'+(v/1000).toFixed(0)+'rb' : 'Rp'+v } }
          }
        }
      });
    },

    _renderDonut(distribusi) {
      const canvas = document.getElementById('lap-donut-chart');
      if (!canvas || !window.Chart) return;
      if (_donutChart) { _donutChart.destroy(); _donutChart = null; }
      if (!distribusi.length) { canvas.parentElement.innerHTML = '<div class="no-data-wrap"><div class="no-data-text">Belum ada data pengeluaran</div></div>'; return; }

      const COLORS = ['#1976D2','#C62828','#2E7D32','#E65100','#6A1B9A','#00695C','#F57F17','#283593','#558B2F','#4E342E'];
      _donutChart = new Chart(canvas, {
        type: 'doughnut',
        data: {
          labels: distribusi.map(d=>d.kategori),
          datasets: [{ data: distribusi.map(d=>d.total), backgroundColor: distribusi.map((_,i)=>COLORS[i%COLORS.length]), borderWidth:2, borderColor:'var(--color-surface)' }]
        },
        options: {
          responsive:true, cutout:'65%',
          plugins: {
            legend:{ position:'bottom', labels:{font:{family:'Plus Jakarta Sans',size:10},boxWidth:10,padding:8} },
            tooltip:{ callbacks:{ label: ctx => `${ctx.label}: ${Utils.formatRupiah(ctx.raw)}` } }
          }
        }
      });
    },

    _renderLine(rekap) {
      const canvas = document.getElementById('lap-line-chart');
      if (!canvas || !window.Chart) return;
      if (_lineChart) { _lineChart.destroy(); _lineChart = null; }

      // Kumulatif saldo
      let kum = 0;
      const kumData = rekap.map(r => { kum += r.selisih; return kum; });

      _lineChart = new Chart(canvas, {
        type: 'line',
        data: {
          labels  : rekap.map(r => Utils.formatMonth(r.bulan)),
          datasets: [{
            label          : 'Saldo Kumulatif',
            data           : kumData,
            borderColor    : 'var(--color-primary)',
            backgroundColor: 'rgba(25,118,210,.08)',
            borderWidth    : 2.5,
            fill           : true,
            tension        : 0.4,
            pointBackgroundColor: 'var(--color-primary)',
            pointRadius    : 4
          }]
        },
        options: {
          responsive:true,
          plugins: {
            legend:{ position:'bottom', labels:{font:{family:'Plus Jakarta Sans',size:11},boxWidth:12} },
            tooltip:{ callbacks:{ label: ctx => `Saldo: ${Utils.formatRupiah(ctx.raw)}` } }
          },
          scales: {
            x: { grid:{display:false}, ticks:{font:{family:'Plus Jakarta Sans',size:10}} },
            y: { grid:{color:'rgba(0,0,0,.05)'}, ticks:{ font:{family:'Plus Jakarta Sans',size:10}, callback: v => v >= 1000000 ? 'Rp'+(v/1000000).toFixed(1)+'jt' : 'Rp'+(v/1000).toFixed(0)+'rb' } }
          }
        }
      });
    },

    _renderRekapTable(rekap) {
      const tbody = document.getElementById('rekap-tbody');
      if (!tbody) return;
      let totIn=0, totOut=0;
      let html = rekap.map((r, i) => {
        totIn  += r.pemasukan;
        totOut += r.pengeluaran;
        const bg = i % 2 === 0 ? '' : 'style="background:var(--color-bg)"';
        return `<tr ${bg}>
          <td>${Utils.formatMonth(r.bulan)}</td>
          <td class="td-income">${Utils.formatRupiah(r.pemasukan)}</td>
          <td class="td-expense">${Utils.formatRupiah(r.pengeluaran)}</td>
          <td class="${r.selisih >= 0 ? 'td-income' : 'td-expense'}">${Utils.formatRupiah(r.selisih)}</td>
        </tr>`;
      }).join('');
      html += `<tr class="row-total">
        <td>Total</td>
        <td class="td-income">${Utils.formatRupiah(totIn)}</td>
        <td class="td-expense">${Utils.formatRupiah(totOut)}</td>
        <td class="${(totIn-totOut)>=0?'td-income':'td-expense'}">${Utils.formatRupiah(totIn-totOut)}</td>
      </tr>`;
      tbody.innerHTML = html;
    },

    async _doExport() {
      const range = this._getRange();
      if (!range.mulai || !range.akhir) { Utils.toast('Pilih periode terlebih dahulu', 'error'); return; }

      const namaUsaha = (await DB.getSetting('nama_usaha')) || 'Usaha Saya';
      await ExcelExport.exportExcel({
        tanggalMulai: range.mulai,
        tanggalAkhir: range.akhir,
        namaUsaha,
        periodeLabel: range.label
      });
    }
  };

  global.LaporanPage = LaporanPage;

})(window);
