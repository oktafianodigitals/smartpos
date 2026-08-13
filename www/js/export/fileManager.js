/* ========================================================
   SmartPos — js/export/fileManager.js
   File I/O Abstraction via cordova-plugin-file
   Semua operasi file di device wajib melalui modul ini
   ======================================================== */
(function (global) {
  'use strict';

  const FileManager = (function () {

    /* ── Base directory paths ── */
    function getBaseDir() {
      if (!Utils.isCordova()) return null;
      const platform = (window.device && window.device.platform) || '';
      if (platform.toLowerCase() === 'ios') {
        return (cordova.file.documentsDirectory || cordova.file.dataDirectory) + 'SmartPos/';
      }
      // Android & default
      return (cordova.file.externalRootDirectory || cordova.file.dataDirectory)
             + 'Android/Media/com.fiano.smartpos/files/';
    }

    /* ─────────────────────────────────────────
       ensureDir — Buat direktori bertingkat
    ───────────────────────────────────────── */
    function ensureDir(fullPath) {
      return new Promise((resolve, reject) => {
        if (!Utils.isCordova()) {
          reject(new Error('cordova-plugin-file tidak tersedia di browser'));
          return;
        }

        // Pisahkan path ke segmen-segmen
        // fullPath bisa berupa cdvfile:// atau path string biasa
        let rootUrl, subPath;

        // Deteksi root
        if (fullPath.startsWith(cordova.file.externalRootDirectory || '__never__')) {
          rootUrl = cordova.file.externalRootDirectory;
          subPath = fullPath.replace(rootUrl, '');
        } else if (fullPath.startsWith(cordova.file.documentsDirectory || '__never__')) {
          rootUrl = cordova.file.documentsDirectory;
          subPath = fullPath.replace(rootUrl, '');
        } else if (fullPath.startsWith(cordova.file.dataDirectory || '__never__')) {
          rootUrl = cordova.file.dataDirectory;
          subPath = fullPath.replace(rootUrl, '');
        } else {
          // Fallback: gunakan dataDirectory
          rootUrl = cordova.file.dataDirectory;
          subPath = 'SmartPos/';
        }

        // Hapus trailing slash dari subPath dan buat array segmen
        const segments = subPath.replace(/^\/|\/$/g, '').split('/').filter(Boolean);

        window.resolveLocalFileSystemURL(rootUrl, (rootEntry) => {
          _mkdirRecursive(rootEntry, segments, 0, resolve, reject);
        }, reject);
      });
    }

    function _mkdirRecursive(dirEntry, segments, idx, resolve, reject) {
      if (idx >= segments.length) {
        resolve(dirEntry);
        return;
      }
      dirEntry.getDirectory(segments[idx], { create: true, exclusive: false },
        (newDir) => _mkdirRecursive(newDir, segments, idx + 1, resolve, reject),
        reject
      );
    }

    /* ─────────────────────────────────────────
       writeFile — Tulis file ke direktori
    ───────────────────────────────────────── */
    function writeFile(dirPath, fileName, data, mimeType) {
      return ensureDir(dirPath).then(dirEntry => {
        return new Promise((resolve, reject) => {
          dirEntry.getFile(fileName, { create: true, exclusive: false }, (fileEntry) => {
            fileEntry.createWriter((writer) => {
              writer.onwriteend = () => resolve(fileEntry);
              writer.onerror   = (e) => reject(e);

              const blob = (data instanceof Blob)
                ? data
                : new Blob([data], { type: mimeType || 'application/octet-stream' });

              writer.write(blob);
            }, reject);
          }, reject);
        });
      });
    }

    /* ─────────────────────────────────────────
       readFile — Baca isi file
    ───────────────────────────────────────── */
    function readFile(fileEntry) {
      return new Promise((resolve, reject) => {
        fileEntry.file((f) => {
          const reader = new FileReader();
          reader.onloadend = function () { resolve(this.result); };
          reader.onerror   = reject;
          reader.readAsArrayBuffer(f);
        }, reject);
      });
    }

    /* ─────────────────────────────────────────
       listFiles — Daftar file dalam direktori
    ───────────────────────────────────────── */
    function listFiles(dirPath) {
      return ensureDir(dirPath).then(dirEntry => {
        return new Promise((resolve, reject) => {
          const reader = dirEntry.createReader();
          reader.readEntries((entries) => {
            resolve(entries.filter(e => e.isFile));
          }, reject);
        });
      });
    }

    /* ─────────────────────────────────────────
       deleteFile — Hapus file
    ───────────────────────────────────────── */
    function deleteFile(fileEntry) {
      return new Promise((resolve, reject) => {
        if (typeof fileEntry === 'string') {
          // Jika string path diberikan
          window.resolveLocalFileSystemURL(fileEntry,
            (entry) => entry.remove(resolve, reject),
            reject
          );
        } else {
          fileEntry.remove(resolve, reject);
        }
      });
    }

    /* ─────────────────────────────────────────
       deleteDir — Hapus semua file dalam dir
    ───────────────────────────────────────── */
    function deleteAllInDir(dirPath) {
      return listFiles(dirPath).then(files => {
        return Promise.all(files.map(f => deleteFile(f)));
      }).catch(() => Promise.resolve()); // Biarkan jika dir tidak ada
    }

    /* ─────────────────────────────────────────
       getFileURL — Dapatkan URL cdvfile://
    ───────────────────────────────────────── */
    function getFileURL(fileEntry) {
      return fileEntry.toURL ? fileEntry.toURL() : fileEntry.nativeURL || '';
    }

    /* ─────────────────────────────────────────
       requestPermissions — Android runtime perm
    ───────────────────────────────────────── */
    function requestPermissions() {
      return new Promise((resolve) => {
        if (!Utils.isCordova()) { resolve(true); return; }
        if (!window.AndroidPermissions) { resolve(true); return; }
        const perms = [
          AndroidPermissions.PERMISSION.READ_EXTERNAL_STORAGE,
          AndroidPermissions.PERMISSION.WRITE_EXTERNAL_STORAGE
        ];
        AndroidPermissions.requestPermissions(perms,
          () => resolve(true),
          () => resolve(false)
        );
      });
    }

    /* Public API */
    return {
      getBaseDir,
      ensureDir,
      writeFile,
      readFile,
      listFiles,
      deleteFile,
      deleteAllInDir,
      getFileURL,
      requestPermissions
    };

  })();

  global.FileManager = FileManager;

})(window);
