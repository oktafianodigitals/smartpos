/* ========================================================
   SmartPos — utils.js
   Utility Functions
   ======================================================== */
(function (global) {
  'use strict';

  const Utils = {

    /* ── Format Rupiah ── */
    formatRupiah(nominal) {
      return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
      }).format(nominal || 0);
    },

    /* ── Format number with thousands separator (no symbol) ── */
    formatNumber(num) {
      return new Intl.NumberFormat('id-ID').format(num || 0);
    },

    /* ── Parse nominal from formatted string ── */
    parseNominal(str) {
      return parseInt(String(str).replace(/\D/g, ''), 10) || 0;
    },

    /* ── Auto-format input nominal on keyup ── */
    bindNominalInput(el) {
      el.addEventListener('keyup', function (e) {
        const digits = this.value.replace(/\D/g, '');
        const num = parseInt(digits, 10) || 0;
        if (num > 0) {
          this.value = new Intl.NumberFormat('id-ID').format(num);
        } else {
          this.value = '';
        }
        // Place cursor at end
        const len = this.value.length;
        this.setSelectionRange(len, len);
      });
      el.addEventListener('focus', function () {
        const digits = this.value.replace(/\D/g, '');
        if (digits === '0') this.value = '';
      });
    },

    /* ── Format date display "DD MMM YYYY" ── */
    formatDate(dateStr) {
      if (!dateStr) return '-';
      const bulan = ['Jan','Feb','Mar','Apr','Mei','Jun',
                     'Jul','Ags','Sep','Okt','Nov','Des'];
      const [y, m, d] = dateStr.split('-');
      return `${parseInt(d)} ${bulan[parseInt(m)-1]} ${y}`;
    },

    /* ── Format date for header "Senin, 12 Jan 2025" ── */
    formatDateLong(dateStr) {
      if (!dateStr) return '-';
      const hari  = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
      const bulan = ['Januari','Februari','Maret','April','Mei','Juni',
                     'Juli','Agustus','September','Oktober','November','Desember'];
      const d = new Date(dateStr + 'T00:00:00');
      return `${hari[d.getDay()]}, ${d.getDate()} ${bulan[d.getMonth()]} ${d.getFullYear()}`;
    },

    /* ── Format month label "Jan 2025" ── */
    formatMonth(yyyyMM) {
      const bulan = ['Jan','Feb','Mar','Apr','Mei','Jun',
                     'Jul','Ags','Sep','Okt','Nov','Des'];
      const [y, m] = yyyyMM.split('-');
      return `${bulan[parseInt(m)-1]} ${y}`;
    },

    /* ── Today ISO ── */
    todayISO() {
      const d = new Date();
      const pad = n => String(n).padStart(2,'0');
      return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
    },

    /* ── Now time HH:MM:SS ── */
    nowTime() {
      const d = new Date();
      const pad = n => String(n).padStart(2,'0');
      return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    },

    /* ── Timestamp for filename YYYYMMDD_HHmmss ── */
    fileTimestamp() {
      const d = new Date();
      const pad = n => String(n).padStart(2,'0');
      return `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}_`
           + `${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
    },

    /* ── Get YYYY-MM for current month ── */
    currentYM() {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
    },

    /* ── Get last N months as YYYY-MM array ── */
    lastNMonths(n) {
      const result = [];
      const d = new Date();
      for (let i = n-1; i >= 0; i--) {
        const t = new Date(d.getFullYear(), d.getMonth() - i, 1);
        result.push(`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}`);
      }
      return result;
    },

    /* ── Toast ── */
    toast(msg, type = 'info', duration = 3000) {
      const container = document.getElementById('toast-container');
      if (!container) return;

      const icons = {
        success: '<svg viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" stroke-width="2.5"/></svg>',
        error  : '<svg viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12"/></svg>',
        info   : '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/></svg>'
      };

      const t = document.createElement('div');
      t.className = `toast toast-${type}`;
      t.innerHTML = (icons[type] || icons.info) + `<span>${msg}</span>`;
      container.appendChild(t);

      setTimeout(() => {
        t.classList.add('toast-out');
        t.addEventListener('animationend', () => t.remove(), { once: true });
      }, duration);
    },

    /* ── Loading overlay ── */
    showLoading() {
      const el = document.getElementById('loading-overlay');
      if (el) { el.classList.remove('hidden'); el.setAttribute('aria-hidden','false'); }
    },
    hideLoading() {
      const el = document.getElementById('loading-overlay');
      if (el) { el.classList.add('hidden'); el.setAttribute('aria-hidden','true'); }
    },

    /* ── Confirmation dialog ── */
    confirm({ title = 'Konfirmasi', message = '', requireInput = null, okText = 'Ya, Lanjutkan', danger = true }) {
      return new Promise((resolve) => {
        const overlay  = document.getElementById('confirm-overlay');
        const titleEl  = document.getElementById('confirm-title');
        const msgEl    = document.getElementById('confirm-message');
        const inputWrap= document.getElementById('confirm-input-wrap');
        const inputEl  = document.getElementById('confirm-input');
        const okBtn    = document.getElementById('confirm-ok');
        const cancelBtn= document.getElementById('confirm-cancel');
        const iconEl   = document.getElementById('confirm-icon');

        titleEl.textContent  = title;
        msgEl.textContent    = message;
        okBtn.textContent    = okText;

        iconEl.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M12 9v4M12 17h.01"/><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg>';

        if (requireInput) {
          inputWrap.classList.remove('hidden');
          inputEl.placeholder = `Ketik "${requireInput}"`;
          inputEl.value = '';
          okBtn.disabled = true;
          const onInput = () => {
            okBtn.disabled = (inputEl.value.trim() !== requireInput);
          };
          inputEl.addEventListener('input', onInput);
          inputEl._onInput = onInput;
        } else {
          inputWrap.classList.add('hidden');
          okBtn.disabled = false;
        }

        overlay.classList.remove('hidden');

        function cleanup() {
          overlay.classList.add('hidden');
          if (inputEl._onInput) {
            inputEl.removeEventListener('input', inputEl._onInput);
            delete inputEl._onInput;
          }
          okBtn.onclick = null;
          cancelBtn.onclick = null;
        }

        okBtn.onclick = () => { cleanup(); resolve(true); };
        cancelBtn.onclick = () => { cleanup(); resolve(false); };
      });
    },

    /* ── Debounce ── */
    debounce(fn, delay = 300) {
      let timer;
      return function (...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), delay);
      };
    },

    /* ── Truncate text ── */
    truncate(str, max = 30) {
      return str && str.length > max ? str.slice(0, max) + '…' : str;
    },

    /* ── Income/Expense icons ── */
    incomeIcon() {
      return '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
    },
    expenseIcon() {
      return '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 5v14M5 12l7 7 7-7"/></svg>';
    },

    /* ── Check if Cordova available ── */
    isCordova() {
      return typeof window.cordova !== 'undefined';
    },

    /* ── Apply theme ── */
    applyTheme(theme) {
      const body = document.body;
      body.classList.remove('dark','light');
      body.removeAttribute('data-theme');
      if (theme === 'dark') {
        body.classList.add('dark');
        body.setAttribute('data-theme','dark');
      } else if (theme === 'light') {
        body.classList.add('light');
        body.setAttribute('data-theme','light');
      } else {
        // follow system
        const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        if (dark) { body.classList.add('dark'); body.setAttribute('data-theme','dark'); }
      }
    },

    /* ── Apply accent color ── */
    updateSidebarNama(nama) {
      const el = document.querySelector('.sidebar-title');
      if (el) el.textContent = nama || 'SmartPos';
    },

    applyAccent(accent) {
      const colors = {
        blue  : '#1976D2',
        green : '#2db973',
        purple: '#ba30c7',
        orange: '#5ebe32',
        red   : '#C62828'
      };
      const c = colors[accent] || colors.blue;
      document.documentElement.style.setProperty('--color-primary', c);
      document.documentElement.style.setProperty('--color-accent',  c);
    }
  };

  global.Utils = Utils;

})(window);
