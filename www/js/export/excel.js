/* ========================================================
   SmartPos — js/export/excel.js
   SheetJS Excel Export Module
   ======================================================== */
(function (global) {
  'use strict';

  const ExcelExport = (function () {

    /* ── Cell style helpers (SheetJS format) ── */
    function cellStyle(opts = {}) {
      return {
        font     : { bold: opts.bold || false, color: { rgb: (opts.color || '000000').replace('#','') }, sz: opts.sz || 11 },
        fill     : opts.bg ? { fgColor: { rgb: opts.bg.replace('#','') }, patternType: 'solid' } : undefined,
        alignment: { horizontal: opts.align || 'left', vertical: 'center', wrapText: opts.wrap || false },
        border   : opts.border ? {
          top   : { style: 'thin' }, bottom: { style: 'thin' },
          left  : { style: 'thin' }, right : { style: 'thin' }
        } : undefined
      };
    }

    function setCell(ws, cell, value, style) {
      if (!ws[cell]) ws[cell] = {};
      ws[cell].v = value;
      ws[cell].t = typeof value === 'number' ? 'n' : 's';
      if (style) ws[cell].s = style;
    }

    function mergeCells(ws, ref) {
      if (!ws['!merges']) ws['!merges'] = [];
      // ref: "A1:F1"
      const [start, end] = ref.split(':');
      ws['!merges'].push(XLSX.utils.decode_range(ref));
    }

    function colLetter(n) {
      let result = '';
      while (n >= 0) {
        result = String.fromCharCode(65 + (n % 26)) + result;
        n = Math.floor(n / 26) - 1;
      }
      return result;
    }

    /* ─────────────────────────────────────────────
       buildWorkbook — Main export function
    ───────────────────────────────────────────── */
    async function buildWorkbook({ tanggalMulai, tanggalAkhir, namaUsaha, periodeLabel }) {
      const wb = XLSX.utils.book_new();

      // Fetch data
      const [transaksi, kategoriList, jenisList] = await Promise.all([
        DB.getAllTransaksi({ tanggalMulai, tanggalAkhir }),
        DB.getKategori(),
        DB.getJenis()
      ]);

      const months = Utils.lastNMonths(6);
      const rekap  = await DB.getRekap(months);

      // Distribusi per kategori
      const distMap = {};
      transaksi.filter(t => t.tipe === 'pengeluaran').forEach(t => {
        distMap[t.kategori] = (distMap[t.kategori] || 0) + t.nominal;
      });
      const distribusi = Object.entries(distMap)
        .map(([k, v]) => ({ kategori: k, total: v }))
        .sort((a, b) => b.total - a.total);

      const totalPemasukan   = transaksi.filter(t=>t.tipe==='pemasukan').reduce((s,t)=>s+t.nominal,0);
      const totalPengeluaran = transaksi.filter(t=>t.tipe==='pengeluaran').reduce((s,t)=>s+t.nominal,0);
      const totalDistribusi  = distribusi.reduce((s,d)=>s+d.total,0) || 1;

      /* ── SHEET 1: Riwayat Transaksi ── */
      const ws1 = {};
      let r = 1; // 1-indexed row

      // Row 1: Judul
      setCell(ws1, `A${r}`, `RIWAYAT TRANSAKSI - ${namaUsaha}`,
        cellStyle({ bold: true, bg: '#1565C0', color: '#FFFFFF', align: 'center', sz: 13 }));
      mergeCells(ws1, `A${r}:F${r}`);
      r++;

      // Row 2: Sub-judul periode
      setCell(ws1, `A${r}`, periodeLabel,
        cellStyle({ bg: '#E3F2FD', align: 'center', color: '#1565C0' }));
      mergeCells(ws1, `A${r}:F${r}`);
      r++;

      // Row 3: Kosong
      r++;

      // Row 4: Header kolom
      const headers = ['Tipe', 'Tanggal', 'Waktu', 'Kategori/Jenis', 'Keterangan', 'Nominal (Rp)'];
      headers.forEach((h, i) => {
        setCell(ws1, `${colLetter(i)}${r}`, h,
          cellStyle({ bold: true, bg: '#ECEFF1', border: true, align: 'center' }));
      });
      r++;

      // Data rows
      transaksi.forEach(t => {
        const isIncome = t.tipe === 'pemasukan';
        const bg = isIncome ? '#E8F5E9' : '#FFEBEE';
        const kat = isIncome ? (t.jenis || t.kategori) : t.kategori;
        const rowData = [
          isIncome ? 'Pemasukan' : 'Pengeluaran',
          Utils.formatDate(t.tanggal),
          t.waktu,
          kat,
          t.keterangan || '-',
          t.nominal
        ];
        rowData.forEach((val, i) => {
          const cell = `${colLetter(i)}${r}`;
          ws1[cell] = {
            v: val,
            t: typeof val === 'number' ? 'n' : 's',
            s: cellStyle({ bg, border: true, align: i === 5 ? 'right' : 'left' })
          };
          if (i === 5) {
            ws1[cell].z = '#,##0';
          }
        });
        r++;
      });

      // Baris total
      r++;
      const totData = [
        ['Total Pemasukan', '', '', '', '', totalPemasukan],
        ['Total Pengeluaran', '', '', '', '', totalPengeluaran],
        ['Saldo Bersih', '', '', '', '', totalPemasukan - totalPengeluaran]
      ];
      totData.forEach(row => {
        row.forEach((val, i) => {
          const cell = `${colLetter(i)}${r}`;
          ws1[cell] = {
            v: val,
            t: typeof val === 'number' ? 'n' : 's',
            s: cellStyle({ bold: true, bg: '#FFF9C4', border: true, align: i === 5 ? 'right' : 'left' })
          };
          if (i === 5) ws1[cell].z = '#,##0';
        });
        r++;
      });

      // Pivot section
      r++;
      setCell(ws1, `A${r}`, 'PIVOT: PENGELUARAN PER KATEGORI',
        cellStyle({ bold: true, bg: '#1565C0', color: '#FFFFFF', align: 'center' }));
      mergeCells(ws1, `A${r}:F${r}`);
      r++;

      // Pivot header
      ['Kategori', 'Jumlah Transaksi', 'Total (Rp)', '% dari Total', '', ''].forEach((h, i) => {
        setCell(ws1, `${colLetter(i)}${r}`, h,
          cellStyle({ bold: true, bg: '#ECEFF1', border: true, align: 'center' }));
      });
      r++;

      // Pivot data
      distribusi.forEach(d => {
        const cnt = transaksi.filter(t => t.tipe === 'pengeluaran' && t.kategori === d.kategori).length;
        const pct = ((d.total / totalDistribusi) * 100).toFixed(1) + '%';
        [d.kategori, cnt, d.total, pct, '', ''].forEach((val, i) => {
          const cell = `${colLetter(i)}${r}`;
          ws1[cell] = {
            v: val,
            t: typeof val === 'number' ? 'n' : 's',
            s: cellStyle({ border: true, align: i === 2 ? 'right' : 'left' })
          };
          if (i === 2) ws1[cell].z = '#,##0';
        });
        r++;
      });

      // Sheet range & col widths
      ws1['!ref'] = `A1:F${r}`;
      ws1['!cols'] = [
        { wch: 14 }, { wch: 14 }, { wch: 10 }, { wch: 22 }, { wch: 28 }, { wch: 18 }
      ];

      XLSX.utils.book_append_sheet(wb, ws1, 'Riwayat Transaksi');

      /* ── SHEET 2: Laporan Keuangan ── */
      const ws2 = {};
      r = 1;

      // Header
      setCell(ws2, `A${r}`, 'LAPORAN KEUANGAN',
        cellStyle({ bold: true, bg: '#1565C0', color: '#FFFFFF', align: 'center', sz: 14 }));
      mergeCells(ws2, `A${r}:G${r}`);
      r++;

      setCell(ws2, `A${r}`, `${namaUsaha} | ${periodeLabel}`,
        cellStyle({ bg: '#E3F2FD', align: 'center', color: '#1565C0' }));
      mergeCells(ws2, `A${r}:G${r}`);
      r++;
      r++; // kosong

      // Summary cards
      const summaryData = [
        ['Total Pemasukan', totalPemasukan],
        ['Total Pengeluaran', totalPengeluaran],
        ['Saldo Akhir', totalPemasukan - totalPengeluaran],
        ['Jumlah Transaksi', transaksi.length]
      ];
      summaryData.forEach(([label, val]) => {
        setCell(ws2, `A${r}`, label, cellStyle({ bold: true, bg: '#E3F2FD' }));
        ws2[`B${r}`] = {
          v: val,
          t: 'n',
          s: cellStyle({ bold: true, align: 'right' }),
          z: typeof val === 'number' && val > 999 ? '#,##0' : '0'
        };
        r++;
      });
      r++;

      // Rekap bulanan
      setCell(ws2, `A${r}`, 'REKAP 6 BULAN TERAKHIR',
        cellStyle({ bold: true, bg: '#2E7D32', color: '#FFFFFF', align: 'center' }));
      mergeCells(ws2, `A${r}:D${r}`);
      r++;

      ['Bulan', 'Pemasukan', 'Pengeluaran', 'Selisih'].forEach((h, i) => {
        setCell(ws2, `${colLetter(i)}${r}`, h,
          cellStyle({ bold: true, bg: '#2E7D32', color: '#FFFFFF', align: 'center', border: true }));
      });
      r++;

      let totIn = 0, totOut = 0;
      rekap.forEach((row, idx) => {
        const bg = idx % 2 === 0 ? '#FFFFFF' : '#F5F5F5';
        [Utils.formatMonth(row.bulan), row.pemasukan, row.pengeluaran, row.selisih].forEach((val, i) => {
          const cell = `${colLetter(i)}${r}`;
          ws2[cell] = {
            v: val,
            t: typeof val === 'number' ? 'n' : 's',
            s: cellStyle({ bg, border: true, align: i === 0 ? 'left' : 'right' })
          };
          if (typeof val === 'number') ws2[cell].z = '#,##0';
        });
        totIn  += row.pemasukan;
        totOut += row.pengeluaran;
        r++;
      });

      // Total row rekap
      ['Total', totIn, totOut, totIn - totOut].forEach((val, i) => {
        const cell = `${colLetter(i)}${r}`;
        ws2[cell] = {
          v: val,
          t: typeof val === 'number' ? 'n' : 's',
          s: cellStyle({ bold: true, bg: '#FFF9C4', border: true, align: i === 0 ? 'left' : 'right' })
        };
        if (typeof val === 'number') ws2[cell].z = '#,##0';
      });
      r++;
      r++;

      // Distribusi Kategori (kolom H+)
      let dr = 4; // Start row distribusi
      setCell(ws2, `F${dr}`, 'Distribusi Kategori Pengeluaran',
        cellStyle({ bold: true, bg: '#FFCDD2', align: 'center' }));
      setCell(ws2, `G${dr}`, 'Nominal',
        cellStyle({ bold: true, bg: '#FFCDD2', align: 'center', border: true }));
      dr++;

      distribusi.forEach(d => {
        setCell(ws2, `F${dr}`, d.kategori, cellStyle({ border: true }));
        ws2[`G${dr}`] = {
          v: d.total,
          t: 'n',
          s: cellStyle({ border: true, align: 'right' }),
          z: '#,##0'
        };
        dr++;
      });

      ws2['!ref'] = `A1:G${Math.max(r, dr)}`;
      ws2['!cols'] = [
        { wch: 18 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 4 }, { wch: 26 }, { wch: 16 }
      ];

      XLSX.utils.book_append_sheet(wb, ws2, 'Laporan Keuangan');

      return wb;
    }

    /* ─────────────────────────────────────────────
       exportExcel — Main export handler
    ───────────────────────────────────────────── */
    async function exportExcel({ tanggalMulai, tanggalAkhir, namaUsaha, periodeLabel }) {
      const fileName = `SmartPos_Export_${Utils.fileTimestamp()}.xlsx`;

      Utils.showLoading();
      try {
        const wb = await buildWorkbook({ tanggalMulai, tanggalAkhir, namaUsaha, periodeLabel });

        // Generate binary array buffer
        const arrayBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });

        if (Utils.isCordova()) {
          // Minta permission dulu
          await FileManager.requestPermissions();

          const baseDir = FileManager.getBaseDir();
          const fileEntry = await FileManager.writeFile(
            baseDir,
            fileName,
            arrayBuffer,
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          );
          const url = FileManager.getFileURL(fileEntry);
          Utils.hideLoading();
          Utils.toast(`✅ Tersimpan: ${fileName}`, 'success', 4000);
          return { success: true, path: url, fileName };
        } else {
          // Browser fallback — Blob download
          const blob = new Blob([arrayBuffer], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          });
          const url = URL.createObjectURL(blob);
          const a   = document.createElement('a');
          a.href     = url;
          a.download = fileName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          Utils.hideLoading();
          Utils.toast(`✅ File diunduh: ${fileName}`, 'success', 3000);
          return { success: true, fileName };
        }
      } catch (err) {
        Utils.hideLoading();
        console.error('[Excel Export Error]', err);
        Utils.toast('❌ Gagal export: ' + (err.message || 'Unknown error'), 'error');
        return { success: false, error: err };
      }
    }

    return { exportExcel };

  })();

  global.ExcelExport = ExcelExport;

})(window);
