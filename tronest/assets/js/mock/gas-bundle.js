/* AUTO-GENERATED bởi tools/build-mock.mjs – KHÔNG sửa tay. Nguồn: backend/*.gs */
(function (root) {
/**
 * gas-shim.js – giả lập tối thiểu các dịch vụ Google Apps Script để chạy NGUYÊN mã backend/*.gs
 * trong Node (kiểm thử) và trong trình duyệt (mock API ?mock=1).
 * store = { sheets: { TEN_SHEET: [[...hàng]] }, props: {}, cache: {} } – đối tượng JSON thuần, lưu được.
 */
function makeGas_(store) {
  store.sheets = store.sheets || {};
  store.props = store.props || {};
  store.cache = store.cache || {};

  /* ---- SHA-256 đồng bộ (thay Utilities.computeDigest) ---- */
  function utf8(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) { c = 0x10000 + ((c - 0xd800) << 10) + (str.charCodeAt(++i) - 0xdc00); }
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return out;
  }
  var K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  function sha256(bytes) {
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var l = bytes.length, m = bytes.slice();
    m.push(0x80);
    while (m.length % 64 !== 56) m.push(0);
    var bits = l * 8;
    for (var s = 7; s >= 0; s--) m.push(s >= 4 ? 0 : (bits >>> (s * 8)) & 255);
    var W = new Array(64);
    for (var o = 0; o < m.length; o += 64) {
      for (var t = 0; t < 16; t++) W[t] = (m[o + t * 4] << 24) | (m[o + t * 4 + 1] << 16) | (m[o + t * 4 + 2] << 8) | m[o + t * 4 + 3];
      for (t = 16; t < 64; t++) {
        var x = W[t - 15], y = W[t - 2];
        var s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
        var s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
        W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K[t] + W[t]) | 0;
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        var mj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + mj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var out = [];
    H.forEach(function (v) { for (var i = 3; i >= 0; i--) { var bt = (v >>> (i * 8)) & 255; out.push(bt > 127 ? bt - 256 : bt); } });
    return out;
  }

  function uuid() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (ch) {
      var r = Math.random() * 16 | 0; return (ch === 'x' ? r : (r & 3 | 8)).toString(16);
    });
  }

  function fmtDate(d, tz, pat) {
    var t = new Date(d.getTime() + 7 * 3600000);   // Asia/Ho_Chi_Minh = UTC+7, không DST
    var p2 = function (n) { return (n < 10 ? '0' : '') + n; };
    return pat.replace('yyyy', t.getUTCFullYear()).replace('MM', p2(t.getUTCMonth() + 1)).replace('dd', p2(t.getUTCDate()))
      .replace('HH', p2(t.getUTCHours())).replace('mm', p2(t.getUTCMinutes())).replace('ss', p2(t.getUTCSeconds()));
  }

  /* ---- Spreadsheet ---- */
  function chain() { var o = {}; ['setFontWeight', 'setBackground', 'setFontColor', 'setNumberFormat', 'setDataValidation'].forEach(function (k) { o[k] = function () { return o; }; }); return o; }
  function makeSheet(name) {
    var data = function () { return store.sheets[name]; };
    return {
      getName: function () { return name; },
      getLastRow: function () { var d = data(), n = d.length; while (n > 0 && d[n - 1].every(function (v) { return v === '' || v == null; })) n--; return n; },
      getMaxRows: function () { return Math.max(data().length, 1000); },
      insertRowsAfter: function () { },
      setFrozenRows: function () { },
      getDataRange: function () {
        return { getValues: function () { var d = data(); if (!d.length) return [[]]; return d.map(function (r) { return r.slice(); }); } };
      },
      getRange: function (r, c, nr, nc) {
        nr = nr || 1; nc = nc || 1;
        var rg = chain();
        rg.setValues = function (vals) {
          var d = data();
          for (var i = 0; i < nr; i++) {
            var row = r - 1 + i;
            while (d.length <= row) d.push([]);
            for (var j = 0; j < nc; j++) {
              var v = vals[i][j];
              if (typeof v === 'string' && v.charAt(0) === "'") v = v.slice(1);
              d[row][c - 1 + j] = v;
            }
          }
          return rg;
        };
        rg.clearContent = function () {
          var d = data();
          for (var i = 0; i < nr; i++) { var row = d[r - 1 + i]; if (row) for (var j = 0; j < nc; j++) row[c - 1 + j] = ''; }
          while (d.length > 1 && d[d.length - 1].every(function (v) { return v === '' || v == null; })) d.pop();
          return rg;
        };
        rg.getValues = function () {
          var d = data(), out = [];
          for (var i = 0; i < nr; i++) { var row = []; for (var j = 0; j < nc; j++) row.push(((d[r - 1 + i] || [])[c - 1 + j]) ?? ''); out.push(row); }
          return out;
        };
        return rg;
      }
    };
  }
  var ss = {
    getId: function () { return 'MOCK_SHEET'; },
    getUrl: function () { return 'mock://sheet'; },
    getSheetByName: function (n) { return store.sheets[n] ? makeSheet(n) : null; },
    insertSheet: function (n) { store.sheets[n] = store.sheets[n] || []; return makeSheet(n); },
    getSheets: function () { return Object.keys(store.sheets).map(makeSheet); },
    deleteSheet: function (sh) { delete store.sheets[sh.getName()]; }
  };
  var validationBuilder = function () {
    var b = {}; ['requireValueInList', 'requireCheckbox', 'setAllowInvalid'].forEach(function (k) { b[k] = function () { return b; }; });
    b.build = function () { return {}; };
    return b;
  };

  var now = function () { return Date.now(); };
  var cache = {
    get: function (k) { var e = store.cache[k]; if (!e) return null; if (e.exp < now()) { delete store.cache[k]; return null; } return e.v; },
    put: function (k, v, ttl) { store.cache[k] = { v: String(v), exp: now() + (ttl || 600) * 1000 }; },
    remove: function (k) { delete store.cache[k]; },
    removeAll: function (keys) { keys.forEach(function (k) { delete store.cache[k]; }); },
    getAll: function (keys) { var o = {}; keys.forEach(function (k) { var v = cache.get(k); if (v != null) o[k] = v; }); return o; },
    putAll: function (obj, ttl) { Object.keys(obj).forEach(function (k) { if (k.indexOf('t_') !== 0) cache.put(k, obj[k], ttl); }); }   // mock: không cần cache bảng (dữ liệu đã ở RAM)
  };

  return {
    SpreadsheetApp: {
      getActiveSpreadsheet: function () { return ss; },
      openById: function () { return ss; },
      create: function () { return ss; },
      newDataValidation: validationBuilder
    },
    CacheService: { getScriptCache: function () { return cache; } },
    LockService: { getScriptLock: function () { return { waitLock: function () { }, tryLock: function () { return true; }, releaseLock: function () { } }; } },
    PropertiesService: {
      getScriptProperties: function () {
        return { getProperty: function (k) { return store.props[k] || null; }, setProperty: function (k, v) { store.props[k] = String(v); } };
      }
    },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'SHA_256' }, Charset: { UTF_8: 'UTF_8' },
      computeDigest: function (alg, str) { return sha256(utf8(String(str))); },
      getUuid: uuid,
      formatDate: fmtDate
    },
    ContentService: {
      MimeType: { JSON: 'JSON' },
      createTextOutput: function (s) { return { setMimeType: function () { return this; }, getContent: function () { return s; } }; }
    },
    ScriptApp: {
      getProjectTriggers: function () { return []; },
      deleteTrigger: function () { },
      newTrigger: function () { var t = {}; ['timeBased', 'everyDays', 'atHour', 'inTimezone'].forEach(function (k) { t[k] = function () { return t; }; }); t.create = function () { return {}; }; return t; }
    },
    Logger: { log: function (m) { if (typeof console !== 'undefined') console.log(m); } }
  };
}

root.TroNestGAS = function (store) {
  var G = makeGas_(store);
  var SpreadsheetApp = G.SpreadsheetApp, CacheService = G.CacheService, LockService = G.LockService,
    PropertiesService = G.PropertiesService, Utilities = G.Utilities, ContentService = G.ContentService,
    ScriptApp = G.ScriptApp, Logger = G.Logger;
/* ===== backend/Util.gs ===== */
/**
 * Util.gs – hàm tiện ích dùng chung (ngày tháng, lỗi nghiệp vụ, chuỗi).
 * Ngày lưu ISO 'YYYY-MM-DD', kỳ 'YYYY-MM', thời điểm 'YYYY-MM-DD HH:mm' (giờ VN).
 */
var TZ = 'Asia/Ho_Chi_Minh';

function bizErr(code, message) {
  var e = new Error(message);
  e.code = code;
  return e;
}

function today_() {
  return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
}

function now_() {
  return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
}

/** 'YYYY-MM-DD HH:mm' -> ms (quy ước UTC, chỉ dùng để so sánh/hiệu). */
function dtMs_(s) {
  var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
  if (!m) return NaN;
  return Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
}

function msDt_(ms) {
  var d = new Date(ms);
  return utc2d_(ms) + ' ' + pad_(d.getUTCHours()) + ':' + pad_(d.getUTCMinutes());
}

function isIso_(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
}

function isKy_(s) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(String(s || ''));
}

function d2utc_(iso) {
  var p = String(iso).split('-');
  return Date.UTC(+p[0], +p[1] - 1, +p[2]);
}

function utc2d_(ms) {
  var d = new Date(ms);
  return d.getUTCFullYear() + '-' + pad_(d.getUTCMonth() + 1) + '-' + pad_(d.getUTCDate());
}

function pad_(n, w) {
  var s = String(n);
  while (s.length < (w || 2)) s = '0' + s;
  return s;
}

function addDays_(iso, n) {
  return utc2d_(d2utc_(iso) + n * 86400000);
}

/** Số ngày từ b đến a (a - b). */
function diffDays_(a, b) {
  return Math.round((d2utc_(a) - d2utc_(b)) / 86400000);
}

function addMonthsKy_(ky, n) {
  var y = +ky.slice(0, 4), m = +ky.slice(5, 7) - 1 + n;
  y += Math.floor(m / 12);
  m = ((m % 12) + 12) % 12;
  return y + '-' + pad_(m + 1);
}

/** Cộng tháng cho ngày ISO, giữ ngày (kẹp về cuối tháng nếu cần). */
function addMonths_(iso, n) {
  var ky = addMonthsKy_(iso.slice(0, 7), n);
  var day = Math.min(+iso.slice(8, 10), +monthEnd_(ky).slice(8, 10));
  return ky + '-' + pad_(day);
}

function monthStart_(ky) {
  return ky + '-01';
}

function monthEnd_(ky) {
  return addDays_(addMonthsKy_(ky, 1) + '-01', -1);
}

/** Bỏ dấu tiếng Việt, chữ thường – dùng cho tìm kiếm. */
function fold_(s) {
  return String(s == null ? '' : s)
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}

function int_(v, def) {
  if (v === '' || v == null) return def === undefined ? 0 : def;
  var n = Math.round(Number(v));
  return isNaN(n) ? (def === undefined ? 0 : def) : n;
}

function fmtDate_(iso) {
  if (!isIso_(iso)) return iso || '';
  return iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4);
}

function fmtMoney_(n) {
  return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đ';
}

function pick_(obj, keys) {
  var o = {};
  keys.forEach(function (k) { if (obj[k] !== undefined) o[k] = obj[k]; });
  return o;
}

function sum_(arr, fn) {
  var s = 0;
  for (var i = 0; i < arr.length; i++) s += fn ? fn(arr[i]) : arr[i];
  return s;
}

function groupBy_(arr, fn) {
  var g = {};
  arr.forEach(function (x) { var k = fn(x); (g[k] = g[k] || []).push(x); });
  return g;
}

/** Bỏ các trường kỹ thuật (_r, _new) trước khi trả về client. */
function clean_(o) {
  if (Array.isArray(o)) return o.map(clean_);
  var r = {};
  for (var k in o) if (k.charAt(0) !== '_') r[k] = o[k];
  return r;
}

/** PRNG xác định (mulberry32) – seed dữ liệu mẫu giống nhau ở GAS và mock. */
function rng_(seed) {
  var a = seed >>> 0;
  var f = function () {
    a = (a + 0x6D2B79F5) >>> 0;
    var t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.int = function (lo, hi) { return lo + Math.floor(f() * (hi - lo + 1)); };
  f.pick = function (arr) { return arr[Math.floor(f() * arr.length)]; };
  f.shuffle = function (arr) {
    var a2 = arr.slice();
    for (var i = a2.length - 1; i > 0; i--) { var j = Math.floor(f() * (i + 1)); var t = a2[i]; a2[i] = a2[j]; a2[j] = t; }
    return a2;
  };
  return f;
}

/* ===== backend/Db.gs ===== */
/**
 * Db.gs – lớp truy cập Google Sheets.
 * - Mỗi bảng = 1 sheet, dòng 1 là header đúng tên cột.
 * - Đọc: getDataRange().getValues() MỘT lần / request rồi lọc trong bộ nhớ.
 * - Ghi: gom lại, cuối request flush() bằng setValues theo batch (lỗi giữa chừng => không ghi gì).
 * - Cache danh mục ít đổi (TOA_NHA, DICH_VU, DON_GIA) bằng CacheService 5 phút, xóa khi ghi.
 * - BR10: mọi insert/update tự sinh dòng NHAT_KY_THAO_TAC; đổi TrangThai ghi LICH_SU_TRANG_THAI.
 */
var SCHEMA = {
  TOA_NHA: ['MaToa', 'TenToa', 'DiaChi', 'QuanHuyen', 'SoTang', 'NgayVanHanh', 'TrangThai'],
  NHAN_VIEN: ['MaNV', 'HoTen', 'VaiTro', 'MaToa', 'SoDienThoai', 'Email', 'TenDangNhap', 'MatKhauHash', 'TrangThai'],
  PHONG: ['MaPhong', 'MaToa', 'SoPhong', 'Tang', 'LoaiPhong', 'DienTich', 'GiaNiemYet', 'SoNguoiToiDa', 'TrangThai', 'MoTa', 'AnhUrl'],
  THIET_BI: ['MaTB', 'MaPhong', 'TenTB', 'LoaiTB', 'SoSerial', 'NgayLapDat', 'GiaTri', 'ChuKyBaoDuong', 'NgayBaoDuongCuoi', 'TinhTrang'],
  KHACH_THUE: ['MaKT', 'HoTen', 'NgaySinh', 'GioiTinh', 'LoaiGiayTo', 'SoGiayTo', 'QuocTich', 'SoDienThoai', 'Email', 'DiaChiThuongTru', 'TenDangNhap', 'MatKhauHash'],
  HOP_DONG: ['MaHopDong', 'MaPhong', 'MaKT', 'MaNVLap', 'MaHopDongGoc', 'NgayKy', 'NgayBatDau', 'NgayKetThuc', 'GiaThue', 'TienCoc', 'NgayHanTT', 'TrangThai', 'NgayTraPhong', 'GhiChu'],
  NGUOI_O_CUNG: ['MaHopDong', 'MaKT', 'QuanHe', 'NgayVao', 'NgayRa'],
  DICH_VU: ['MaDV', 'TenDV', 'LoaiDV', 'DonViTinh', 'DangApDung'],
  DON_GIA: ['MaDonGia', 'MaDV', 'DonGia', 'NgayHieuLuc', 'NgayHetHieuLuc', 'MaNVDuyet'],
  CHI_SO_DIEN_NUOC: ['MaChiSo', 'MaPhong', 'MaDV', 'KyThang', 'ChiSoDau', 'ChiSoCuoi', 'LaThayCongTo', 'NgayGhi', 'MaNVGhi', 'MaHoaDon', 'TrangThai'],
  HOA_DON: ['MaHoaDon', 'MaHopDong', 'KyThang', 'LoaiHoaDon', 'MaHoaDonGoc', 'NgayLap', 'NgayPhatHanh', 'HanThanhToan', 'TongTien', 'TrangThai', 'MaNVLap'],
  CHI_TIET_HOA_DON: ['MaHoaDon', 'STT', 'MaDV', 'DienGiai', 'SoLuong', 'DonGia', 'ThanhTien'],
  PHIEU_THU: ['MaPhieuThu', 'MaHoaDon', 'MaHopDong', 'LoaiPhieu', 'SoTien', 'NgayThu', 'PhuongThuc', 'SoChungTu', 'MaNVThu', 'GhiChu'],
  YEU_CAU_BAO_TRI: ['MaYC', 'MaPhong', 'MaTB', 'MaKTBao', 'MaNVTao', 'LoaiSuCo', 'MoTa', 'MucUuTien', 'ThoiDiemTao', 'HanXuLy', 'MaKTV', 'TrangThai', 'ThoiDiemHoanThanh', 'ChiPhi', 'KetQua', 'MaYCTrung', 'LaBaoDuong'],
  NHAT_KY_THAO_TAC: ['MaNK', 'ThoiDiem', 'MaNguoiDung', 'HanhDong', 'Bang', 'MaBanGhi', 'NoiDung'],
  THONG_BAO: ['MaTB_TB', 'ThoiDiem', 'NguoiNhan', 'Loai', 'NoiDung', 'DaDoc', 'LienKet'],
  LICH_SU_TRANG_THAI: ['MaLS', 'Bang', 'MaBanGhi', 'TuTrangThai', 'SangTrangThai', 'ThoiDiem', 'MaNguoiDung']
};

var ENUMS = {
  'TOA_NHA.TrangThai': ['HOAT_DONG', 'TAM_NGUNG'],
  'NHAN_VIEN.VaiTro': ['BGD', 'QLTN', 'KD', 'KT', 'KTV'],
  'NHAN_VIEN.TrangThai': ['DANG_LAM', 'NGHI_VIEC'],
  'PHONG.LoaiPhong': ['PHONG_DON', 'STUDIO', '1PN', '2PN'],
  'PHONG.TrangThai': ['TRONG', 'DA_THUE', 'DANG_SUA', 'SAP_TRONG'],
  'THIET_BI.LoaiTB': ['DIEU_HOA', 'NUOC_NONG', 'BEP', 'TU_LANH', 'MAY_GIAT', 'KHAC'],
  'THIET_BI.TinhTrang': ['TOT', 'CAN_SUA', 'HONG'],
  'KHACH_THUE.GioiTinh': ['NAM', 'NU', 'KHAC'],
  'KHACH_THUE.LoaiGiayTo': ['CCCD', 'HO_CHIEU'],
  'HOP_DONG.TrangThai': ['DU_THAO', 'CHO_BAN_GIAO', 'HIEU_LUC', 'CHO_THANH_LY', 'DA_THANH_LY', 'HUY'],
  'DICH_VU.LoaiDV': ['TIEN_PHONG', 'THEO_CHI_SO', 'CO_DINH', 'PHAT_SINH', 'GIAM_TRU'],
  'CHI_SO_DIEN_NUOC.TrangThai': ['NHAP', 'DA_XAC_NHAN'],
  'HOA_DON.LoaiHoaDon': ['THANG', 'DIEU_CHINH', 'THANH_LY'],
  'HOA_DON.TrangThai': ['DU_THAO', 'DA_PHAT_HANH', 'TT_MOT_PHAN', 'DA_THANH_TOAN', 'HUY'],
  'PHIEU_THU.LoaiPhieu': ['THU_HOA_DON', 'THU_COC', 'HOAN_COC', 'CAN_TRU_COC'],
  'PHIEU_THU.PhuongThuc': ['TIEN_MAT', 'CHUYEN_KHOAN'],
  'YEU_CAU_BAO_TRI.LoaiSuCo': ['DIEN', 'NUOC', 'THIET_BI', 'KHAC'],
  'YEU_CAU_BAO_TRI.MucUuTien': ['THAP', 'TRUNG_BINH', 'CAO', 'KHAN_CAP'],
  'YEU_CAU_BAO_TRI.TrangThai': ['MOI', 'DA_NHAN', 'DANG_XU_LY', 'HOAN_THANH', 'DONG'],
  'THONG_BAO.Loai': ['HD_SAP_HET_HAN', 'NO_QUA_HAN', 'BAO_TRI']
};

var NUM_COLS = ['SoTang', 'Tang', 'DienTich', 'GiaNiemYet', 'SoNguoiToiDa', 'GiaTri', 'ChuKyBaoDuong', 'GiaThue', 'TienCoc',
  'NgayHanTT', 'MaDonGia', 'DonGia', 'MaChiSo', 'ChiSoDau', 'ChiSoCuoi', 'TongTien', 'STT', 'SoLuong', 'ThanhTien', 'SoTien',
  'ChiPhi', 'MaNK', 'MaTB_TB', 'MaLS'];
var BOOL_COLS = ['LaThayCongTo', 'DangApDung', 'DaDoc', 'LaBaoDuong'];
var NO_LOG_TABLES = ['NHAT_KY_THAO_TAC', 'LICH_SU_TRANG_THAI', 'THONG_BAO', 'CHI_TIET_HOA_DON'];
var PK = {
  TOA_NHA: 'MaToa', NHAN_VIEN: 'MaNV', PHONG: 'MaPhong', THIET_BI: 'MaTB', KHACH_THUE: 'MaKT', HOP_DONG: 'MaHopDong',
  NGUOI_O_CUNG: ['MaHopDong', 'MaKT'], DICH_VU: 'MaDV', DON_GIA: 'MaDonGia', CHI_SO_DIEN_NUOC: 'MaChiSo', HOA_DON: 'MaHoaDon',
  CHI_TIET_HOA_DON: ['MaHoaDon', 'STT'], PHIEU_THU: 'MaPhieuThu', YEU_CAU_BAO_TRI: 'MaYC', NHAT_KY_THAO_TAC: 'MaNK',
  THONG_BAO: 'MaTB_TB', LICH_SU_TRANG_THAI: 'MaLS'
};

function isNumCol_(c) { return NUM_COLS.indexOf(c) >= 0; }
function isBoolCol_(c) { return BOOL_COLS.indexOf(c) >= 0; }

/** Chuyển giá trị ô -> giá trị JS chuẩn. */
function fromCell_(col, v) {
  if (isBoolCol_(col)) return v === true || String(v).toUpperCase() === 'TRUE';
  if (isNumCol_(col)) return v === '' || v == null ? (col === 'NgayHanTT' ? '' : 0) : Number(v);
  if (v instanceof Date) {
    if (col === 'KyThang') return Utilities.formatDate(v, TZ, 'yyyy-MM');
    var hasTime = v.getHours() || v.getMinutes();
    return Utilities.formatDate(v, TZ, hasTime ? 'yyyy-MM-dd HH:mm' : 'yyyy-MM-dd');
  }
  return v == null ? '' : String(v);
}

function toCell_(col, v) {
  if (isBoolCol_(col)) return v === true || String(v).toUpperCase() === 'TRUE';
  if (isNumCol_(col)) return v === '' || v == null ? '' : Number(v);
  var s = v == null ? '' : String(v);
  // Ép kiểu text: tránh Sheets tự đổi '2026-11' thành ngày, '0901...' thành số, '=' thành công thức
  if (/^[\d+\-=.]/.test(s)) s = "'" + s;
  return s;
}

var Db = {
  _t: {}, _ins: {}, _dirty: {}, _log: [], _ctx: null, _ss: null,
  dryRun: false,   // Tests: chạy đủ quy tắc nhưng không ghi xuống sheet
  silent: false,   // Seed: không sinh nhật ký

  reset: function () {
    this._t = {}; this._ins = {}; this._dirty = {}; this._log = []; this._ctx = null; this.memo = {}; this._v = null;
  },
  memo: {},

  ss: function () {
    if (this._ss) return this._ss;
    var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
    var ss = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) throw bizErr('NO_SHEET', 'Chưa cấu hình Google Sheet. Hãy chạy setupSheets() trước.');
    this._ss = ss;
    return ss;
  },

  sheet: function (name) {
    var sh = this.ss().getSheetByName(name);
    if (!sh) throw bizErr('NO_SHEET', 'Thiếu sheet ' + name + '. Hãy chạy setupSheets().');
    return sh;
  },

  load: function (name) {
    if (this._t[name]) return this._t[name];
    if (!SCHEMA[name]) throw bizErr('NO_TABLE', 'Bảng không tồn tại: ' + name);
    var rows = this._cacheGet(name);
    if (!rows) {
      var vals = this.sheet(name).getDataRange().getValues();
      var hdr = vals[0] || [];
      rows = [];
      for (var i = 1; i < vals.length; i++) {
        var row = vals[i], empty = true;
        for (var j = 0; j < row.length; j++) if (row[j] !== '' && row[j] !== null) { empty = false; break; }
        if (empty) continue;
        var o = { _r: i + 1 };
        for (var c2 = 0; c2 < hdr.length; c2++) if (hdr[c2]) o[hdr[c2]] = fromCell_(hdr[c2], row[c2]);
        rows.push(o);
      }
      this._cachePut(name, rows);
    }
    this._t[name] = { rows: rows, idx: null };
    return this._t[name];
  },

  /* ---- Cache theo phiên bản dữ liệu: mọi bảng được cache (chia mảnh ≤ 30k ký tự) dưới khóa gắn
     'dbver'. Mỗi lần ghi (flush) đổi dbver => cache cũ tự vô hiệu. Sửa tay trên Sheet: chạy clearCache(). ---- */
  _ver: function () {
    if (this._v == null) { try { this._v = CacheService.getScriptCache().get('dbver') || '0'; } catch (e) { this._v = '0'; } }
    return this._v;
  },
  _cacheGet: function (name) {
    if (this.dryRun) return null;
    try {
      var cache = CacheService.getScriptCache(), base = 't_' + name + '_' + this._ver();
      var n = cache.get(base);
      if (!n) return null;
      var keys = [];
      for (var i = 0; i < +n; i++) keys.push(base + '_' + i);
      var got = cache.getAll(keys), parts = [];
      for (var k = 0; k < keys.length; k++) { if (got[keys[k]] == null) return null; parts.push(got[keys[k]]); }
      return JSON.parse(parts.join(''));
    } catch (e) { return null; }
  },
  _cachePut: function (name, rows) {
    if (this.dryRun) return;
    try {
      var s = JSON.stringify(rows), base = 't_' + name + '_' + this._ver(), obj = {}, n = 0;
      for (var i = 0; i < s.length; i += 30000) obj[base + '_' + (n++)] = s.slice(i, i + 30000);
      if (n > 40) return;
      obj[base] = String(n);
      CacheService.getScriptCache().putAll(obj, 600);
    } catch (e) { /* cache đầy: bỏ qua */ }
  },
  bumpVersion: function () {
    this._v = String(Date.now());
    try { CacheService.getScriptCache().put('dbver', this._v, 21600); } catch (e) { /* bỏ qua */ }
  },

  all: function (name) { return this.load(name).rows; },

  where: function (name, pred) { return this.all(name).filter(pred); },

  pkOf: function (name, o) {
    var k = PK[name];
    return Array.isArray(k) ? k.map(function (x) { return o[x]; }).join('|') : o[k];
  },

  find: function (name, id) {
    var t = this.load(name);
    if (!t.idx) {
      t.idx = {};
      var self = this;
      t.rows.forEach(function (r) { t.idx[self.pkOf(name, r)] = r; });
    }
    return t.idx[id] || null;
  },

  get: function (name, id, label) {
    var r = this.find(name, id);
    if (!r) throw bizErr('NOT_FOUND', 'Không tìm thấy ' + (label || name) + ' "' + id + '"');
    return r;
  },

  insert: function (name, obj) {
    var t = this.load(name);
    var o = { _new: true };
    SCHEMA[name].forEach(function (c) { o[c] = obj[c] === undefined ? (isBoolCol_(c) ? false : (isNumCol_(c) && c !== 'NgayHanTT' ? 0 : '')) : obj[c]; });
    ENUM_CHECK_(name, o);
    t.rows.push(o);
    if (t.idx) t.idx[this.pkOf(name, o)] = o;
    (this._ins[name] = this._ins[name] || []).push(o);
    this._audit(name, o, 'THEM', null);
    if (name !== 'LICH_SU_TRANG_THAI' && o.TrangThai && SCHEMA[name].indexOf('TrangThai') >= 0) this._status(name, o, '', o.TrangThai);
    return o;
  },

  update: function (name, o, patch) {
    var old = o.TrangThai, changed = {};
    for (var k in patch) {
      if (SCHEMA[name].indexOf(k) < 0) continue;
      if (o[k] !== patch[k]) { changed[k] = patch[k]; o[k] = patch[k]; }
    }
    if (!Object.keys(changed).length) return o;
    ENUM_CHECK_(name, o);
    if (!o._new) (this._dirty[name] = this._dirty[name] || {})[o._r] = o;
    if ('TrangThai' in changed && old !== o.TrangThai) this._status(name, o, old, o.TrangThai);
    this._audit(name, o, 'SUA', changed);
    return o;
  },

  /** Mã dạng tiền tố + số thứ tự (vd HD-2026-0001). */
  nextCode: function (name, prefix, width) {
    var pk = PK[name], max = 0;
    this.all(name).forEach(function (r) {
      var s = String(r[pk]);
      if (s.indexOf(prefix) === 0) { var n = parseInt(s.slice(prefix.length), 10); if (n > max) max = n; }
    });
    return prefix + pad_(max + 1, width || 4);
  },

  /** Số tự tăng (MaDonGia, MaChiSo, MaNK...). */
  nextNum: function (name) {
    var t = this.load(name), pk = PK[name];
    if (!t.seq) {
      var max = 0;
      t.rows.forEach(function (r) { if (+r[pk] > max) max = +r[pk]; });
      t.seq = max;
    }
    t.seq += 1;
    return t.seq;
  },

  _uid: function () { return this._ctx && this._ctx.user ? this._ctx.user.id : 'SYSTEM'; },

  _status: function (name, o, from, to) {
    if (this.silent || name === 'LICH_SU_TRANG_THAI') return;
    this.insert('LICH_SU_TRANG_THAI', {
      MaLS: this.nextNum('LICH_SU_TRANG_THAI'), Bang: name, MaBanGhi: String(this.pkOf(name, o)),
      TuTrangThai: from || '', SangTrangThai: to, ThoiDiem: now_(), MaNguoiDung: this._uid()
    });
  },

  _audit: function (name, o, kind, changed) {
    if (this.silent || NO_LOG_TABLES.indexOf(name) >= 0) return;
    this._log.push({ name: name, id: String(this.pkOf(name, o)), kind: kind, changed: changed });
  },

  /** Ghi mọi thay đổi xuống Sheet (batch). Gọi 1 lần cuối mỗi request ghi. */
  flush: function () {
    var self = this;
    // BR10 – nhật ký thao tác: gộp theo (bảng, mã bản ghi)
    var seen = {}, act = this._ctx ? this._ctx.action : 'system';
    this._log.forEach(function (l) {
      var key = l.name + '|' + l.id;
      if (seen[key]) return;
      seen[key] = true;
      var content = l.kind === 'THEM' ? 'Thêm mới' : 'Cập nhật ' + JSON.stringify(l.changed);
      if (content.length > 300) content = content.slice(0, 297) + '...';
      self.insert('NHAT_KY_THAO_TAC', {
        MaNK: self.nextNum('NHAT_KY_THAO_TAC'), ThoiDiem: now_(), MaNguoiDung: self._uid(),
        HanhDong: act + ' · ' + l.kind, Bang: l.name, MaBanGhi: l.id, NoiDung: content
      });
    });
    this._log = [];
    if (this.dryRun) { this._ins = {}; this._dirty = {}; return; }
    var wrote = false;
    Object.keys(SCHEMA).forEach(function (name) {
      var cols = SCHEMA[name], ins = self._ins[name] || [], dirty = self._dirty[name] || {};
      var dkeys = Object.keys(dirty);
      if (!ins.length && !dkeys.length) return;
      var sh = self.sheet(name);
      var toRow = function (o) { return cols.map(function (c) { return toCell_(c, o[c]); }); };
      if (dkeys.length > 25) {
        // ghi lại cả vùng dữ liệu một lần
        var rows = self._t[name].rows.filter(function (o) { return !o._new; });
        var maxR = 1;
        rows.forEach(function (o) { if (o._r > maxR) maxR = o._r; });
        var mat = [];
        for (var i = 2; i <= maxR; i++) mat.push(cols.map(function () { return ''; }));
        rows.forEach(function (o) { mat[o._r - 2] = toRow(o); });
        if (mat.length) sh.getRange(2, 1, mat.length, cols.length).setValues(mat);
      } else {
        dkeys.forEach(function (r) { sh.getRange(+r, 1, 1, cols.length).setValues([toRow(dirty[r])]); });
      }
      if (ins.length) {
        var start = sh.getLastRow() + 1;
        var need = start + ins.length - 1 - sh.getMaxRows();
        if (need > 0) sh.insertRowsAfter(sh.getMaxRows(), need);
        sh.getRange(start, 1, ins.length, cols.length).setValues(ins.map(toRow));
        ins.forEach(function (o, k) { o._r = start + k; delete o._new; });
      }
      wrote = true;
    });
    this._ins = {}; this._dirty = {};
    if (wrote) this.bumpVersion();
  }
};

function ENUM_CHECK_(name, o) {
  SCHEMA[name].forEach(function (c) {
    var en = ENUMS[name + '.' + c];
    if (en && o[c] !== '' && en.indexOf(o[c]) < 0) {
      throw bizErr('INVALID_ENUM', 'Giá trị "' + o[c] + '" không hợp lệ cho ' + name + '.' + c + ' (cho phép: ' + en.join(', ') + ')');
    }
  });
}

/** Xóa cache dữ liệu (dùng khi sửa tay trực tiếp trên Google Sheet). */
function clearCache() {
  Db.bumpVersion();
  return 'Đã làm mới cache dữ liệu';
}

/* ===== backend/Auth.gs ===== */
/**
 * Auth.gs – đăng nhập, token, phân quyền theo vai trò & phạm vi tòa nhà.
 * MatKhauHash = salt + '$' + SHA-256(salt + matkhau) (hex). Token lưu CacheService 6 giờ.
 */
var TOKEN_TTL = 6 * 60 * 60;

var Auth = {
  hash: function (pw, salt) {
    var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + pw, Utilities.Charset.UTF_8);
    return bytes.map(function (b) { var v = b < 0 ? b + 256 : b; return (v < 16 ? '0' : '') + v.toString(16); }).join('');
  },

  make: function (pw) {
    var salt = Utilities.getUuid().replace(/-/g, '').slice(0, 16);
    return salt + '$' + this.hash(pw, salt);
  },

  verify: function (pw, stored) {
    var p = String(stored || '').split('$');
    return p.length === 2 && this.hash(String(pw), p[0]) === p[1];
  },

  login: function (p) {
    var u = String(p.TenDangNhap || '').trim().toLowerCase(), pw = String(p.MatKhau || '');
    if (!u || !pw) throw bizErr('AUTH_INVALID', 'Vui lòng nhập tên đăng nhập và mật khẩu');
    var user = null;
    var nv = Db.all('NHAN_VIEN').filter(function (r) { return String(r.TenDangNhap).toLowerCase() === u; })[0];
    if (nv) {
      if (nv.TrangThai !== 'DANG_LAM') throw bizErr('AUTH_LOCKED', 'Tài khoản đã ngừng hoạt động');
      if (!this.verify(pw, nv.MatKhauHash)) throw bizErr('AUTH_INVALID', 'Sai tên đăng nhập hoặc mật khẩu');
      user = { id: nv.MaNV, ten: nv.HoTen, vaiTro: nv.VaiTro, maToa: nv.MaToa || '', loai: 'NV', tenDangNhap: nv.TenDangNhap };
    } else {
      var kt = Db.all('KHACH_THUE').filter(function (r) { return r.TenDangNhap && String(r.TenDangNhap).toLowerCase() === u; })[0];
      if (!kt || !this.verify(pw, kt.MatKhauHash)) throw bizErr('AUTH_INVALID', 'Sai tên đăng nhập hoặc mật khẩu');
      user = { id: kt.MaKT, ten: kt.HoTen, vaiTro: 'KHACH', maToa: '', loai: 'KH', tenDangNhap: kt.TenDangNhap };
    }
    var token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8);
    CacheService.getScriptCache().put('tok_' + token, JSON.stringify(user), TOKEN_TTL);
    return { token: token, user: user };
  },

  check: function (token) {
    if (!token) throw bizErr('AUTH_REQUIRED', 'Bạn cần đăng nhập');
    var s = CacheService.getScriptCache().get('tok_' + token);
    if (!s) throw bizErr('AUTH_EXPIRED', 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại');
    return JSON.parse(s);
  },

  logout: function (token) {
    if (token) CacheService.getScriptCache().remove('tok_' + token);
    return true;
  }
};

/** Phạm vi dữ liệu: QLTN, KTV chỉ thấy tòa của mình; BGD, KT, KD thấy toàn chuỗi. */
function scopeToa_(ctx) {
  var u = ctx.user;
  if (!u) return null;
  if (u.vaiTro === 'QLTN' || u.vaiTro === 'KTV') return u.maToa || '__NONE__';
  return null;
}

function assertToa_(ctx, maToa) {
  var s = scopeToa_(ctx);
  if (s && s !== maToa) throw bizErr('FORBIDDEN_SCOPE', 'Bạn chỉ được thao tác dữ liệu của tòa ' + s);
}

function isKhach_(ctx) { return ctx.user && ctx.user.vaiTro === 'KHACH'; }

/* ===== backend/Rules.gs ===== */
/**
 * Rules.gs – quy tắc nghiệp vụ BR01–BR10 (kiểm tra bắt buộc ở backend).
 * Mỗi hàm ném bizErr(<mã BR>, <thông báo tiếng Việt>) khi vi phạm.
 * BR10 (nhật ký + lịch sử trạng thái) được cài đặt tự động trong Db.insert/update/flush.
 */
var HD_ACTIVE = ['CHO_BAN_GIAO', 'HIEU_LUC', 'CHO_THANH_LY'];

var HD_FLOW = {               // vòng đời hợp đồng
  DU_THAO: ['CHO_BAN_GIAO', 'HUY'],
  CHO_BAN_GIAO: ['HIEU_LUC', 'HUY'],
  HIEU_LUC: ['CHO_THANH_LY'],
  CHO_THANH_LY: ['DA_THANH_LY', 'HIEU_LUC'],
  DA_THANH_LY: [],
  HUY: []
};

var YC_FLOW = {               // BR08 – luồng phiếu bảo trì
  MOI: ['DA_NHAN', 'DONG'],
  DA_NHAN: ['DANG_XU_LY'],
  DANG_XU_LY: ['HOAN_THANH'],
  HOAN_THANH: ['DONG', 'DANG_XU_LY'],
  DONG: []
};

var Rules = {
  /** BR01 – không chồng lấn thời gian hợp đồng trên cùng phòng. */
  br01: function (maPhong, batDau, ketThuc, exceptId) {
    var clash = Db.all('HOP_DONG').filter(function (h) {
      if (h.MaPhong !== maPhong || h.MaHopDong === exceptId || HD_ACTIVE.indexOf(h.TrangThai) < 0) return false;
      var end = h.TrangThai === 'CHO_THANH_LY' && h.NgayTraPhong ? h.NgayTraPhong : h.NgayKetThuc;
      return h.NgayBatDau <= ketThuc && batDau <= end;
    })[0];
    if (clash) {
      throw bizErr('BR01_OVERLAP', 'BR01 – Phòng ' + maPhong + ' đã có hợp đồng ' + clash.MaHopDong + ' (' +
        fmtDate_(clash.NgayBatDau) + ' – ' + fmtDate_(clash.NgayKetThuc) + ') giao với khoảng ' +
        fmtDate_(batDau) + ' – ' + fmtDate_(ketThuc) + '.');
    }
  },

  /** BR02 – ràng buộc dữ liệu hợp đồng. */
  br02: function (h) {
    var p = Db.find('PHONG', h.MaPhong);
    if (!p) throw bizErr('BR02_PHONG', 'BR02 – Mã phòng không hợp lệ');
    if (!Db.find('KHACH_THUE', h.MaKT)) throw bizErr('BR02_KHACH', 'BR02 – Mã khách thuê không hợp lệ');
    if (!(int_(h.GiaThue) > 0)) throw bizErr('BR02_GIA', 'BR02 – Giá thuê phải lớn hơn 0');
    if (h.TienCoc === '' || h.TienCoc == null || int_(h.TienCoc, -1) < 0) throw bizErr('BR02_COC', 'BR02 – Tiền cọc phải ≥ 0');
    if (!isIso_(h.NgayBatDau) || !isIso_(h.NgayKetThuc)) throw bizErr('BR02_NGAY', 'BR02 – Ngày bắt đầu/kết thúc không hợp lệ');
    if (h.NgayKetThuc <= h.NgayBatDau) throw bizErr('BR02_NGAY', 'BR02 – Ngày kết thúc phải sau ngày bắt đầu');
    var n = int_(h.NgayHanTT, -1);
    if (n < 1 || n > 28 || String(n) !== String(h.NgayHanTT).trim()) throw bizErr('BR02_HAN_TT', 'BR02 – Ngày hạn thanh toán phải từ 1 đến 28');
    if (p.TrangThai === 'DANG_SUA') throw bizErr('BR02_PHONG', 'BR02 – Phòng ' + p.MaPhong + ' đang sửa chữa, chưa cho thuê được');
  },

  hdTransition: function (h, to) {
    if ((HD_FLOW[h.TrangThai] || []).indexOf(to) < 0) {
      throw bizErr('HD_SAI_LUONG', 'Không thể chuyển hợp đồng từ ' + h.TrangThai + ' sang ' + to);
    }
  },

  /** BR03 – chỉ số điện nước. Trả về cảnh báo (nếu có) khi tiêu thụ > 150% TB 3 kỳ trước. */
  br03Reading: function (r, avg3) {
    var dau = Number(r.ChiSoDau), cuoi = Number(r.ChiSoCuoi);
    if (isNaN(dau) || isNaN(cuoi) || dau < 0 || cuoi < 0) throw bizErr('BR03_KHONG_HOP_LE', 'BR03 – Chỉ số phòng ' + r.MaPhong + ' không hợp lệ');
    if (cuoi < dau && !r.LaThayCongTo) {
      throw bizErr('BR03_CHI_SO_GIAM', 'BR03 – Phòng ' + r.MaPhong + ': chỉ số cuối (' + cuoi + ') nhỏ hơn chỉ số đầu (' + dau + '). Đánh dấu "Thay công tơ" nếu đã thay.');
    }
    var q = tieuThu_(r);
    if (avg3 > 0 && q > 1.5 * avg3) return 'Tiêu thụ ' + q + ' vượt 150% trung bình 3 kỳ (' + Math.round(avg3) + ')';
    return '';
  },

  br03Editable: function (cs) {
    if (cs.MaHoaDon) throw bizErr('BR03_DA_LAP_HD', 'BR03 – Chỉ số phòng ' + cs.MaPhong + ' kỳ ' + cs.KyThang + ' đã lập hóa đơn ' + cs.MaHoaDon + ', không được sửa');
    if (cs.TrangThai === 'DA_XAC_NHAN') throw bizErr('BR03_DA_KHOA', 'BR03 – Chỉ số phòng ' + cs.MaPhong + ' kỳ ' + cs.KyThang + ' đã khóa sổ');
  },

  /** BR04 – không trùng hóa đơn THANG cho (hợp đồng, kỳ); điều chỉnh phải có hóa đơn gốc. */
  br04: function (maHD, ky, loai, maGoc) {
    if (loai === 'THANG') {
      var dup = Db.all('HOA_DON').filter(function (h) {
        return h.MaHopDong === maHD && h.KyThang === ky && h.LoaiHoaDon === 'THANG' && h.TrangThai !== 'HUY';
      })[0];
      if (dup) throw bizErr('BR04_TRUNG_KY', 'BR04 – Hợp đồng ' + maHD + ' đã có hóa đơn tháng ' + ky + ' (' + dup.MaHoaDon + ')');
    }
    if (loai === 'DIEU_CHINH') {
      var g = maGoc && Db.find('HOA_DON', maGoc);
      if (!g) throw bizErr('BR04_THIEU_GOC', 'BR04 – Hóa đơn điều chỉnh bắt buộc có hóa đơn gốc hợp lệ');
      if (g.TrangThai === 'DU_THAO' || g.TrangThai === 'HUY') throw bizErr('BR04_GOC_KHONG_HOP_LE', 'BR04 – Chỉ điều chỉnh hóa đơn đã phát hành');
    }
  },

  br04Editable: function (h) {
    if (h.TrangThai !== 'DU_THAO') throw bizErr('BR04_DA_PHAT_HANH', 'BR04 – Hóa đơn ' + h.MaHoaDon + ' đã phát hành, không được sửa. Hãy lập hóa đơn điều chỉnh.');
  },

  /** BR05 – phiếu thu. */
  br05: function (pt, conNo) {
    if (!(int_(pt.SoTien) > 0)) throw bizErr('BR05_SO_TIEN', 'BR05 – Số tiền phải lớn hơn 0');
    if (pt.LoaiPhieu === 'THU_HOA_DON') {
      if (!pt.MaHoaDon || pt.MaHopDong) throw bizErr('BR05_LIEN_KET', 'BR05 – Phiếu thu hóa đơn chỉ gắn Mã hóa đơn');
    } else if (!pt.MaHopDong || pt.MaHoaDon) {
      throw bizErr('BR05_LIEN_KET', 'BR05 – Phiếu cọc chỉ gắn Mã hợp đồng');
    }
    if (pt.SoChungTu) {
      var dup = Db.all('PHIEU_THU').filter(function (p) { return p.SoChungTu && String(p.SoChungTu).toUpperCase() === String(pt.SoChungTu).toUpperCase(); })[0];
      if (dup) throw bizErr('BR05_TRUNG_CHUNG_TU', 'BR05 – Số chứng từ ' + pt.SoChungTu + ' đã được ghi ở phiếu ' + dup.MaPhieuThu + ' (chống ghi trùng)');
    }
    if (pt.LoaiPhieu === 'THU_HOA_DON' && conNo != null && int_(pt.SoTien) > conNo) {
      throw bizErr('BR05_VUOT_NO', 'BR05 – Số tiền thu (' + fmtMoney_(pt.SoTien) + ') vượt số còn nợ (' + fmtMoney_(conNo) + ')');
    }
  },

  /** BR05 – trạng thái hóa đơn theo số đã thu. */
  br05Status: function (h, daTra) {
    if (h.TrangThai === 'HUY' || h.TrangThai === 'DU_THAO') return h.TrangThai;
    if (daTra >= h.TongTien) return 'DA_THANH_TOAN';
    if (daTra > 0) return 'TT_MOT_PHAN';
    return 'DA_PHAT_HANH';
  },

  /** BR06 – đổi giá chỉ BGD, khoảng hiệu lực không chồng nhau. */
  br06: function (ctx, maDV, ngay) {
    if (!ctx.user || ctx.user.vaiTro !== 'BGD') throw bizErr('BR06_KHONG_QUYEN', 'BR06 – Chỉ Ban giám đốc được duyệt đổi giá');
    if (!isIso_(ngay)) throw bizErr('BR06_NGAY', 'BR06 – Ngày hiệu lực không hợp lệ');
    var rows = Db.all('DON_GIA').filter(function (d) { return d.MaDV === maDV; });
    rows.forEach(function (d) {
      if (d.NgayHieuLuc >= ngay) throw bizErr('BR06_CHONG_LAN', 'BR06 – Đã có đơn giá hiệu lực từ ' + fmtDate_(d.NgayHieuLuc) + ', ngày hiệu lực mới phải sau ngày này');
      if (d.NgayHetHieuLuc && d.NgayHetHieuLuc >= ngay) throw bizErr('BR06_CHONG_LAN', 'BR06 – Khoảng hiệu lực chồng với đơn giá #' + d.MaDonGia);
    });
  },

  /** BR08 – luồng & ràng buộc phiếu bảo trì. */
  br08: function (yc, to, ctx) {
    if ((YC_FLOW[yc.TrangThai] || []).indexOf(to) < 0) {
      throw bizErr('BR08_SAI_LUONG', 'BR08 – Không thể chuyển phiếu từ ' + yc.TrangThai + ' sang ' + to);
    }
    if (to === 'DONG' && (!ctx.user || ctx.user.vaiTro !== 'QLTN')) throw bizErr('BR08_CHI_QLTN', 'BR08 – Chỉ Quản lý tòa nhà được nghiệm thu đóng phiếu');
    if (yc.TrangThai === 'HOAN_THANH' && to === 'DANG_XU_LY' && ctx.user.vaiTro !== 'QLTN') throw bizErr('BR08_CHI_QLTN', 'BR08 – Chỉ Quản lý tòa nhà được trả phiếu về xử lý lại');
    if (to === 'DONG' && yc.TrangThai === 'MOI' && !yc.MaYCTrung) throw bizErr('BR08_SAI_LUONG', 'BR08 – Chỉ đóng phiếu mới khi trùng với phiếu khác');
  },

  br08Check: function (yc) {
    var idx = ['MOI', 'DA_NHAN', 'DANG_XU_LY', 'HOAN_THANH', 'DONG'].indexOf(yc.TrangThai);
    if (idx >= 1 && !yc.MaKTV && !(yc.TrangThai === 'DONG' && yc.MaYCTrung)) throw bizErr('BR08_THIEU_KTV', 'BR08 – Phiếu từ trạng thái Đã nhận trở đi bắt buộc có kỹ thuật viên');
    if ((yc.TrangThai === 'HOAN_THANH' || yc.TrangThai === 'DONG') && !yc.ThoiDiemHoanThanh) throw bizErr('BR08_THIEU_TG', 'BR08 – Phiếu hoàn thành/đóng bắt buộc có thời điểm hoàn thành');
  },

  /** BR09 – chỉ thanh lý khi có hóa đơn THANH_LY và công nợ = 0. */
  br09: function (h) {
    if (h.TrangThai !== 'CHO_THANH_LY') throw bizErr('BR09_SAI_TRANG_THAI', 'BR09 – Hợp đồng phải ở trạng thái Chờ thanh lý');
    var hdTL = Db.all('HOA_DON').filter(function (x) { return x.MaHopDong === h.MaHopDong && x.LoaiHoaDon === 'THANH_LY' && x.TrangThai !== 'HUY' && x.TrangThai !== 'DU_THAO'; });
    if (!hdTL.length) throw bizErr('BR09_CHUA_HD_THANH_LY', 'BR09 – Chưa có hóa đơn thanh lý đã phát hành cho hợp đồng ' + h.MaHopDong);
    var no = sum_(congNo_({ maHopDong: h.MaHopDong }), function (r) { return r.ConNo > 0 ? r.ConNo : 0; });
    if (no > 0) throw bizErr('BR09_CON_NO', 'BR09 – Hợp đồng ' + h.MaHopDong + ' còn nợ ' + fmtMoney_(no) + ', chưa thể thanh lý');
  }
};

/** Lượng tiêu thụ của 1 dòng chỉ số. Khi thay công tơ: Q = chỉ số công tơ mới (bắt đầu từ 0). */
function tieuThu_(r) {
  var dau = Number(r.ChiSoDau) || 0, cuoi = Number(r.ChiSoCuoi) || 0;
  if (r.LaThayCongTo && cuoi < dau) return cuoi;
  return Math.max(cuoi - dau, 0);
}

/* ===== backend/Services.gs ===== */
/**
 * Services.gs – danh mục (CRUD chung), danh sách có phân trang/tìm kiếm, chi tiết, hợp đồng.
 */

/* ---------- tra cứu nhanh (memo theo request) ---------- */
function phongToa_(maPhong) {
  var p = Db.find('PHONG', maPhong);
  return p ? p.MaToa : '';
}

function tenKT_(maKT) {
  var k = Db.find('KHACH_THUE', maKT);
  return k ? k.HoTen : '';
}

function tenNV_(maNV) {
  var n = Db.find('NHAN_VIEN', maNV);
  return n ? n.HoTen : '';
}

function hdInfo_(maHD) {
  var m = Db.memo.hdInfo;
  if (!m) {
    m = Db.memo.hdInfo = {};
    Db.all('HOP_DONG').forEach(function (h) {
      var p = Db.find('PHONG', h.MaPhong) || {};
      m[h.MaHopDong] = { MaPhong: h.MaPhong, SoPhong: p.SoPhong || '', MaToa: p.MaToa || '', MaKT: h.MaKT, TenKT: tenKT_(h.MaKT) };
    });
  }
  if (!m[maHD]) {
    var h2 = Db.find('HOP_DONG', maHD);
    if (!h2) return {};
    var p2 = Db.find('PHONG', h2.MaPhong) || {};
    m[maHD] = { MaPhong: h2.MaPhong, SoPhong: p2.SoPhong || '', MaToa: p2.MaToa || '', MaKT: h2.MaKT, TenKT: tenKT_(h2.MaKT) };
  }
  return m[maHD];
}

/** Hợp đồng đang chiếm phòng (HIEU_LUC/CHO_THANH_LY, mới nhất), kèm HĐ chờ bàn giao. */
function roomHD_() {
  if (Db.memo.roomHD) return Db.memo.roomHD;
  var m = {}, t = today_();
  Db.all('HOP_DONG').forEach(function (h) {
    if (h.TrangThai !== 'HIEU_LUC' && h.TrangThai !== 'CHO_THANH_LY' && h.TrangThai !== 'CHO_BAN_GIAO') return;
    var cur = m[h.MaPhong];
    var score = function (x) { return (x.TrangThai === 'CHO_BAN_GIAO' ? 0 : 1) * 1e9 + (x.NgayBatDau <= t ? 1 : 0) * 1e8 - Math.abs(diffDays_(x.NgayBatDau, t)); };
    if (!cur || score(h) > score(cur)) m[h.MaPhong] = h;
  });
  Db.memo.roomHD = m;
  return m;
}

function hasRenewal_(maHD) {
  var m = Db.memo.renew;
  if (!m) {
    m = Db.memo.renew = {};
    Db.all('HOP_DONG').forEach(function (h) { if (h.MaHopDongGoc && h.TrangThai !== 'HUY') m[h.MaHopDongGoc] = h.MaHopDong; });
  }
  return m[maHD] || '';
}

/* ---------- danh sách chung ---------- */
function list_(rows, p, opt) {
  opt = opt || {};
  var f = p.filter || {};
  Object.keys(f).forEach(function (k) {
    var v = f[k];
    if (v === '' || v == null || (Array.isArray(v) && !v.length)) return;
    if (opt.filters && opt.filters[k]) { rows = rows.filter(function (r) { return opt.filters[k](r, v); }); return; }
    var vs = Array.isArray(v) ? v.map(String) : String(v).split(',');
    rows = rows.filter(function (r) { return vs.indexOf(String(r[k])) >= 0; });
  });
  if (p.q) {
    var q = fold_(p.q).trim(), cols = opt.search || [];
    if (q) rows = rows.filter(function (r) { return cols.some(function (c) { return fold_(r[c]).indexOf(q) >= 0; }); });
  }
  var sort = p.sort || opt.sort;
  if (sort) {
    var desc = sort.charAt(0) === '-', key = desc ? sort.slice(1) : sort;
    rows = rows.slice().sort(function (a, b) {
      var x = a[key], y = b[key];
      if (x === y) return 0;
      return (x > y ? 1 : -1) * (desc ? -1 : 1);
    });
  }
  var total = rows.length;
  var pageSize = Math.min(Math.max(int_(p.pageSize, 20), 1), 1000);
  var page = Math.max(int_(p.page, 1), 1);
  var data = rows.slice((page - 1) * pageSize, page * pageSize);
  if (opt.hide) data = data.map(function (r) { var c = clean_(r); opt.hide.forEach(function (h) { delete c[h]; }); return c; });
  return { __list: true, data: clean_(data), meta: { page: page, pageSize: pageSize, total: total } };
}

var STAFF = ['BGD', 'QLTN', 'KD', 'KT', 'KTV'];

/** Cấu hình thực thể cho action chung <entity>.list/get/create/update. */
function entities_() {
  if (Db.memo.ent) return Db.memo.ent;
  var E = {
    toanha: {
      table: 'TOA_NHA', toa: function (r) { return r.MaToa; }, search: ['MaToa', 'TenToa', 'DiaChi', 'QuanHuyen'], sort: 'MaToa',
      write: ['BGD'], enrich: enrichToa_, create: function (p) { return { MaToa: String(p.MaToa || '').toUpperCase(), TrangThai: p.TrangThai || 'HOAT_DONG' }; }
    },
    nhanvien: {
      table: 'NHAN_VIEN', search: ['MaNV', 'HoTen', 'TenDangNhap', 'SoDienThoai', 'Email'], sort: 'MaNV', hide: ['MatKhauHash'],
      read: ['BGD', 'QLTN', 'KT', 'KD'], write: ['BGD'],
      create: function (p) {
        if (!p.TenDangNhap || !p.MatKhau) throw bizErr('VALIDATION', 'Nhân viên mới cần tên đăng nhập và mật khẩu');
        if (Db.all('NHAN_VIEN').some(function (n) { return String(n.TenDangNhap).toLowerCase() === String(p.TenDangNhap).toLowerCase(); }))
          throw bizErr('VALIDATION', 'Tên đăng nhập đã tồn tại');
        return { MaNV: Db.nextCode('NHAN_VIEN', 'NV', 3), MatKhauHash: Auth.make(p.MatKhau), TrangThai: 'DANG_LAM' };
      }
    },
    phong: {
      table: 'PHONG', toa: function (r) { return r.MaToa; }, search: ['MaPhong', 'SoPhong', 'MoTa', 'TenKT'], sort: 'MaPhong',
      write: ['BGD', 'QLTN'], enrich: enrichPhong_,
      create: function (p) { return { MaPhong: p.MaToa + '-' + p.SoPhong, TrangThai: 'TRONG' }; }
    },
    thietbi: {
      table: 'THIET_BI', toa: function (r) { return phongToa_(r.MaPhong); }, search: ['MaTB', 'TenTB', 'SoSerial', 'MaPhong'], sort: 'MaTB',
      write: ['BGD', 'QLTN', 'KTV'], create: function () { return { MaTB: Db.nextCode('THIET_BI', 'TB', 4) }; }
    },
    khachthue: {
      table: 'KHACH_THUE', search: ['MaKT', 'HoTen', 'SoGiayTo', 'SoDienThoai', 'Email', 'MaPhong'], sort: 'MaKT', hide: ['MatKhauHash'],
      read: ['BGD', 'QLTN', 'KD', 'KT'], write: ['BGD', 'KD', 'QLTN'], enrich: enrichKhach_,
      toa: function (r) { return r.MaToa || ''; }, toaLoose: true,
      create: function (p) { return { MaKT: Db.nextCode('KHACH_THUE', 'KH', 4), QuocTich: p.QuocTich || 'Việt Nam', MatKhauHash: p.MatKhau ? Auth.make(p.MatKhau) : '' }; }
    },
    hopdong: {
      table: 'HOP_DONG', toa: function (r) { return phongToa_(r.MaPhong); }, search: ['MaHopDong', 'MaPhong', 'TenKT', 'MaKT'], sort: '-NgayKy',
      enrich: enrichHD_, updatable: ['GhiChu'], write: ['BGD', 'KD', 'QLTN'],
      filters: {
        MaToa: function (r, v) { return r.MaToa === v; },
        SapHetHan: function (r, v) { return r.TrangThai === 'HIEU_LUC' && !r.MaHopDongMoi && r.ConLaiNgay >= 0 && r.ConLaiNgay <= int_(v, 45); }
      }
    },
    nguoiocung: {
      table: 'NGUOI_O_CUNG', write: ['BGD', 'KD', 'QLTN'], sort: 'MaHopDong',
      enrich: function (r) { return Object.assign({}, r, { HoTen: tenKT_(r.MaKT) }); }
    },
    dichvu: {
      table: 'DICH_VU', sort: 'MaDV', search: ['MaDV', 'TenDV'], write: ['BGD'],
      enrich: function (r) { return Object.assign({}, r, { DonGiaHienTai: donGiaAt_(r.MaDV, today_()) }); },
      create: function () { return { MaDV: Db.nextCode('DICH_VU', 'DV', 2), DangApDung: true }; }
    },
    dongia: {
      table: 'DON_GIA', sort: '-NgayHieuLuc', write: [],
      enrich: function (r) { var d = Db.find('DICH_VU', r.MaDV) || {}; return Object.assign({}, r, { TenDV: d.TenDV || '', DonViTinh: d.DonViTinh || '', TenNVDuyet: tenNV_(r.MaNVDuyet) }); }
    },
    chiso: {
      table: 'CHI_SO_DIEN_NUOC', toa: function (r) { return phongToa_(r.MaPhong); }, sort: '-KyThang', search: ['MaPhong'], write: [],
      filters: { MaToa: function (r, v) { return phongToa_(r.MaPhong) === v; } }
    },
    hoadon: {
      table: 'HOA_DON', toa: function (r) { return hdInfo_(r.MaHopDong).MaToa; }, mine: function (r) { return hdInfo_(r.MaHopDong).MaKT; },
      search: ['MaHoaDon', 'MaHopDong', 'MaPhong', 'TenKT'], sort: '-NgayLap', enrich: enrichHoaDon_, write: [],
      filters: {
        MaToa: function (r, v) { return r.MaToa === v; },
        TuoiNo: function (r, v) { return String(v).split(',').indexOf(r.TuoiNo) >= 0; },
        ConNo: function (r, v) { return v ? r.ConNo > 0 : true; }
      }
    },
    phieuthu: {
      table: 'PHIEU_THU', toa: function (r) { return hdInfo_(r.MaHopDong || (Db.find('HOA_DON', r.MaHoaDon) || {}).MaHopDong).MaToa; },
      mine: function (r) { return hdInfo_(r.MaHopDong || (Db.find('HOA_DON', r.MaHoaDon) || {}).MaHopDong).MaKT; },
      search: ['MaPhieuThu', 'MaHoaDon', 'MaHopDong', 'SoChungTu'], sort: '-NgayThu', write: [],
      enrich: function (r) { return Object.assign({}, r, { TenNVThu: tenNV_(r.MaNVThu) }); }
    },
    baotri: {
      table: 'YEU_CAU_BAO_TRI', toa: function (r) { return phongToa_(r.MaPhong); }, mine: function (r) { return r.MaKTBao; },
      search: ['MaYC', 'MaPhong', 'MoTa'], sort: '-ThoiDiemTao', enrich: enrichYC_, write: [],
      filters: {
        MaToa: function (r, v) { return r.MaToa === v; },
        Mo: function (r, v) { return v ? ['MOI', 'DA_NHAN', 'DANG_XU_LY'].indexOf(r.TrangThai) >= 0 : true; },
        CuaToi: function (r, v) { return v ? r.MaKTV === v : true; }
      }
    },
    nhatky: {
      table: 'NHAT_KY_THAO_TAC', read: ['BGD'], sort: '-MaNK', search: ['MaNguoiDung', 'HanhDong', 'Bang', 'MaBanGhi', 'NoiDung', 'TenNguoiDung'], write: [],
      enrich: function (r) { return Object.assign({}, r, { TenNguoiDung: tenNV_(r.MaNguoiDung) || tenKT_(r.MaNguoiDung) || r.MaNguoiDung }); }
    },
    lichsu: { table: 'LICH_SU_TRANG_THAI', sort: '-MaLS', write: [], search: ['MaBanGhi', 'Bang'] }
  };
  Db.memo.ent = E;
  return E;
}

function enrichToa_(r) {
  var rooms = Db.all('PHONG').filter(function (p) { return p.MaToa === r.MaToa; });
  var c = { TRONG: 0, DA_THUE: 0, DANG_SUA: 0, SAP_TRONG: 0 };
  rooms.forEach(function (p) { c[p.TrangThai] = (c[p.TrangThai] || 0) + 1; });
  var ql = Db.all('NHAN_VIEN').filter(function (n) { return n.MaToa === r.MaToa && n.VaiTro === 'QLTN' && n.TrangThai === 'DANG_LAM'; })[0];
  return Object.assign({}, r, {
    TongPhong: rooms.length, DemTrangThai: c, TyLeLapDay: rooms.length ? Math.round((c.DA_THUE + c.SAP_TRONG) * 1000 / rooms.length) / 10 : 0,
    QuanLy: ql ? ql.HoTen : '', SdtQuanLy: ql ? ql.SoDienThoai : ''
  });
}

function enrichPhong_(r) {
  var h = roomHD_()[r.MaPhong];
  return Object.assign({}, r, {
    MaHopDong: h ? h.MaHopDong : '', TenKT: h ? tenKT_(h.MaKT) : '', NgayKetThuc: h ? h.NgayKetThuc : '',
    TrangThaiHD: h ? h.TrangThai : ''
  });
}

function enrichKhach_(r) {
  var hs = Db.all('HOP_DONG').filter(function (h) { return h.MaKT === r.MaKT; });
  var cur = hs.filter(function (h) { return HD_ACTIVE.indexOf(h.TrangThai) >= 0; })[0];
  var o = Object.assign({}, r, { SoHopDong: hs.length, MaPhong: cur ? cur.MaPhong : '', MaToa: cur ? phongToa_(cur.MaPhong) : '', HopDongHienTai: cur ? cur.MaHopDong : '' });
  if (!cur) {
    var oc = Db.all('NGUOI_O_CUNG').filter(function (n) { return n.MaKT === r.MaKT && !n.NgayRa; })[0];
    if (oc) { var h2 = Db.find('HOP_DONG', oc.MaHopDong); if (h2 && HD_ACTIVE.indexOf(h2.TrangThai) >= 0) { o.MaPhong = h2.MaPhong; o.MaToa = phongToa_(h2.MaPhong); o.OCung = true; } }
  }
  o.CoTaiKhoan = !!r.TenDangNhap;
  delete o.MatKhauHash;
  return o;
}

function enrichHD_(r) {
  var i = hdInfo_(r.MaHopDong), p = Db.find('PHONG', r.MaPhong) || {};
  return Object.assign({}, r, {
    TenKT: i.TenKT, SoPhong: p.SoPhong || '', MaToa: p.MaToa || '', LoaiPhong: p.LoaiPhong || '',
    ConLaiNgay: diffDays_(r.NgayKetThuc, today_()), MaHopDongMoi: hasRenewal_(r.MaHopDong), TenNVLap: tenNV_(r.MaNVLap)
  });
}

function enrichHoaDon_(r) {
  var c = congNoMap_()[r.MaHoaDon] || { DaTra: 0, ConNo: r.TrangThai === 'DU_THAO' || r.TrangThai === 'HUY' ? 0 : r.TongTien, TuoiNo: '', SoNgayQuaHan: 0 };
  var i = hdInfo_(r.MaHopDong);
  return Object.assign({}, r, { DaTra: c.DaTra, ConNo: c.ConNo, TuoiNo: c.TuoiNo, SoNgayQuaHan: c.SoNgayQuaHan, MaPhong: i.MaPhong, SoPhong: i.SoPhong, MaToa: i.MaToa, TenKT: i.TenKT, MaKT: i.MaKT });
}

function enrichYC_(r) {
  var now = dtMs_(now_());
  var open = ['MOI', 'DA_NHAN', 'DANG_XU_LY'].indexOf(r.TrangThai) >= 0;
  return Object.assign({}, r, {
    MaToa: phongToa_(r.MaPhong), TenKTV: tenNV_(r.MaKTV), TenNguoiBao: r.MaKTBao ? tenKT_(r.MaKTBao) : tenNV_(r.MaNVTao),
    ConLaiGio: open && r.HanXuLy ? Math.round((dtMs_(r.HanXuLy) - now) / 360000) / 10 : null,
    TenTB: r.MaTB ? ((Db.find('THIET_BI', r.MaTB) || {}).TenTB || '') : ''
  });
}

/* ---------- action chung ---------- */
function genericList_(ent, p, ctx) {
  var E = entities_()[ent];
  var rows = Db.all(E.table);
  if (E.enrich) rows = rows.map(E.enrich);
  if (isKhach_(ctx)) {
    if (!E.mine) throw bizErr('FORBIDDEN', 'Bạn không có quyền xem dữ liệu này');
    rows = rows.filter(function (r) { return E.mine(r) === ctx.user.id; });
  } else {
    if (E.read && E.read.indexOf(ctx.user.vaiTro) < 0) throw bizErr('FORBIDDEN', 'Bạn không có quyền xem dữ liệu này');
    var s = scopeToa_(ctx);
    if (s && E.toa) rows = rows.filter(function (r) { var t = E.toa(r); return t === s || (E.toaLoose && !t); });
  }
  return list_(rows, p, { search: E.search, sort: E.sort, filters: E.filters, hide: E.hide });
}

function genericGet_(ent, p, ctx) {
  var E = entities_()[ent];
  var id = p.id;
  var r = Db.get(E.table, id);
  if (isKhach_(ctx) && (!E.mine || E.mine(r) !== ctx.user.id)) throw bizErr('FORBIDDEN', 'Bạn không có quyền xem dữ liệu này');
  if (!isKhach_(ctx) && E.toa && !E.toaLoose) assertToa_(ctx, E.toa(r));
  var o = E.enrich ? E.enrich(r) : Object.assign({}, r);
  o = clean_(o);
  (E.hide || []).forEach(function (h) { delete o[h]; });
  return o;
}

function genericCreate_(ent, p, ctx) {
  var E = entities_()[ent];
  if (!E.create) throw bizErr('NOT_ALLOWED', 'Không tạo trực tiếp ' + ent + ' – hãy dùng chức năng nghiệp vụ tương ứng');
  var data = {};
  SCHEMA[E.table].forEach(function (c) { if (p[c] !== undefined) data[c] = p[c]; });
  delete data.MatKhauHash;
  Object.assign(data, E.create(p, ctx));
  var pk = PK[E.table];
  if (!Array.isArray(pk) && Db.find(E.table, data[pk])) throw bizErr('DUPLICATE', 'Mã ' + data[pk] + ' đã tồn tại');
  if (E.toa && !E.toaLoose) assertToa_(ctx, E.toa(data));
  return clean_(Db.insert(E.table, data));
}

function genericUpdate_(ent, p, ctx) {
  var E = entities_()[ent];
  var r = Db.get(E.table, p.id);
  if (E.toa && !E.toaLoose) assertToa_(ctx, E.toa(r));
  var pk = PK[E.table], patch = {};
  var allowed = E.updatable || SCHEMA[E.table].filter(function (c) { return c !== pk && (Array.isArray(pk) ? pk.indexOf(c) < 0 : true) && c !== 'MatKhauHash'; });
  allowed.forEach(function (c) { if (p[c] !== undefined) patch[c] = p[c]; });
  if (ent === 'nhanvien' && p.MatKhau) patch.MatKhauHash = Auth.make(p.MatKhau);
  if (ent === 'khachthue' && p.MatKhau) patch.MatKhauHash = Auth.make(p.MatKhau);
  if (ent === 'phong' && patch.TrangThai && patch.TrangThai !== r.TrangThai) {
    var h = roomHD_()[r.MaPhong];
    if (h && h.TrangThai !== 'CHO_BAN_GIAO' && patch.TrangThai === 'TRONG') throw bizErr('PHONG_DANG_THUE', 'Phòng đang có hợp đồng ' + h.MaHopDong + ', không thể chuyển về Trống');
  }
  Db.update(E.table, r, patch);
  if (ent === 'nhanvien' || ent === 'khachthue') { var c = clean_(r); delete c.MatKhauHash; return c; }
  return clean_(r);
}

/* ---------- chi tiết giàu thông tin ---------- */
function phongDetail_(p, ctx) {
  var r = Db.get('PHONG', p.id, 'phòng');
  if (!isKhach_(ctx)) assertToa_(ctx, r.MaToa);
  return {
    phong: clean_(enrichPhong_(r)),
    toa: clean_(Db.find('TOA_NHA', r.MaToa)),
    thietBi: clean_(Db.all('THIET_BI').filter(function (t) { return t.MaPhong === r.MaPhong; })),
    hopDong: clean_(Db.all('HOP_DONG').filter(function (h) { return h.MaPhong === r.MaPhong; }).map(enrichHD_).sort(function (a, b) { return a.NgayBatDau < b.NgayBatDau ? 1 : -1; })),
    baoTri: clean_(Db.all('YEU_CAU_BAO_TRI').filter(function (y) { return y.MaPhong === r.MaPhong; }).map(enrichYC_).sort(function (a, b) { return a.ThoiDiemTao < b.ThoiDiemTao ? 1 : -1; }))
  };
}

function soDoPhong_(p, ctx) {
  var maToa = p.MaToa;
  assertToa_(ctx, maToa);
  var toa = Db.get('TOA_NHA', maToa, 'tòa nhà');
  var rooms = Db.all('PHONG').filter(function (r) { return r.MaToa === maToa; }).map(enrichPhong_);
  var open = {};
  Db.all('YEU_CAU_BAO_TRI').forEach(function (y) { if (['MOI', 'DA_NHAN', 'DANG_XU_LY'].indexOf(y.TrangThai) >= 0) open[y.MaPhong] = (open[y.MaPhong] || 0) + 1; });
  rooms.forEach(function (r) { r.SuCoMo = open[r.MaPhong] || 0; r.ConLaiNgay = r.NgayKetThuc ? diffDays_(r.NgayKetThuc, today_()) : null; });
  var tang = groupBy_(rooms, function (r) { return r.Tang; });
  return {
    toa: clean_(enrichToa_(toa)),
    tang: Object.keys(tang).map(Number).sort(function (a, b) { return b - a; }).map(function (t) {
      return { Tang: t, phong: clean_(tang[t].sort(function (a, b) { return a.SoPhong < b.SoPhong ? -1 : 1; })) };
    })
  };
}

function khachDetail_(p, ctx) {
  var r = Db.get('KHACH_THUE', p.id, 'khách thuê');
  var hs = Db.all('HOP_DONG').filter(function (h) { return h.MaKT === r.MaKT; }).map(enrichHD_);
  var oc = [];
  hs.forEach(function (h) {
    Db.all('NGUOI_O_CUNG').filter(function (n) { return n.MaHopDong === h.MaHopDong; }).forEach(function (n) { oc.push(Object.assign({}, n, { HoTen: tenKT_(n.MaKT) })); });
  });
  var laOCung = Db.all('NGUOI_O_CUNG').filter(function (n) { return n.MaKT === r.MaKT; }).map(function (n) { return Object.assign({}, n, hdInfo_(n.MaHopDong)); });
  var cn = congNo_({ maKT: r.MaKT });
  return {
    khach: clean_(enrichKhach_(r)), hopDong: clean_(hs), nguoiOCung: clean_(oc), laNguoiOCungCua: clean_(laOCung),
    congNo: sum_(cn, function (x) { return x.ConNo > 0 ? x.ConNo : 0; })
  };
}

function hopDongDetail_(p, ctx) {
  var h = Db.get('HOP_DONG', p.id, 'hợp đồng');
  if (isKhach_(ctx) && h.MaKT !== ctx.user.id) throw bizErr('FORBIDDEN', 'Bạn không có quyền xem hợp đồng này');
  if (!isKhach_(ctx)) assertToa_(ctx, phongToa_(h.MaPhong));
  var hds = Db.all('HOA_DON').filter(function (x) { return x.MaHopDong === h.MaHopDong; }).map(enrichHoaDon_).sort(function (a, b) { return a.NgayLap < b.NgayLap ? 1 : -1; });
  var invIds = hds.map(function (x) { return x.MaHoaDon; });
  return {
    hopDong: clean_(enrichHD_(h)),
    phong: clean_(Db.find('PHONG', h.MaPhong)),
    khach: (function () { var k = clean_(Db.get('KHACH_THUE', h.MaKT)); delete k.MatKhauHash; return k; })(),
    nguoiOCung: clean_(Db.all('NGUOI_O_CUNG').filter(function (n) { return n.MaHopDong === h.MaHopDong; }).map(function (n) { return Object.assign({}, n, { HoTen: tenKT_(n.MaKT) }); })),
    hoaDon: clean_(hds),
    phieuThu: clean_(Db.all('PHIEU_THU').filter(function (x) { return x.MaHopDong === h.MaHopDong || invIds.indexOf(x.MaHoaDon) >= 0; }).sort(function (a, b) { return a.NgayThu < b.NgayThu ? 1 : -1; })),
    lichSu: clean_(Db.all('LICH_SU_TRANG_THAI').filter(function (l) { return l.Bang === 'HOP_DONG' && l.MaBanGhi === h.MaHopDong; })),
    hopDongGoc: h.MaHopDongGoc || '',
    hopDongMoi: hasRenewal_(h.MaHopDong),
    coc: cocInfo_(h.MaHopDong),
    congNo: sum_(congNo_({ maHopDong: h.MaHopDong }), function (x) { return x.ConNo > 0 ? x.ConNo : 0; })
  };
}

function cocInfo_(maHD) {
  var pts = Db.all('PHIEU_THU').filter(function (x) { return x.MaHopDong === maHD; });
  var s = function (t) { return sum_(pts.filter(function (x) { return x.LoaiPhieu === t; }), function (x) { return x.SoTien; }); };
  var daThu = s('THU_COC'), hoan = s('HOAN_COC'), canTru = s('CAN_TRU_COC');
  return { DaThu: daThu, DaHoan: hoan, DaCanTru: canTru, ConGiu: daThu - hoan - canTru, DaQuyetToan: hoan + canTru > 0 };
}

function metaDanhMuc_(p, ctx) {
  var t = today_();
  return {
    toa: clean_(Db.all('TOA_NHA').map(enrichToa_)),
    dichVu: clean_(Db.all('DICH_VU').map(function (d) { return Object.assign({}, d, { DonGiaHienTai: donGiaAt_(d.MaDV, t) }); })),
    donGia: clean_(Db.all('DON_GIA')),
    ktv: Db.all('NHAN_VIEN').filter(function (n) { return n.VaiTro === 'KTV' && n.TrangThai === 'DANG_LAM'; })
      .map(function (n) { return { MaNV: n.MaNV, HoTen: n.HoTen, MaToa: n.MaToa }; }),
    homNay: t
  };
}

/* ---------- HỢP ĐỒNG ---------- */
function hdCreate_(p, ctx) {
  var h = {
    MaPhong: p.MaPhong, MaKT: p.MaKT, NgayBatDau: p.NgayBatDau, NgayKetThuc: p.NgayKetThuc,
    GiaThue: p.GiaThue, TienCoc: p.TienCoc, NgayHanTT: p.NgayHanTT
  };
  if (!h.MaKT && p.KhachMoi) {
    var k = p.KhachMoi;
    if (!k.HoTen || !k.SoGiayTo) throw bizErr('VALIDATION', 'Khách mới cần họ tên và số giấy tờ');
    var dupK = Db.all('KHACH_THUE').filter(function (x) { return x.SoGiayTo === String(k.SoGiayTo).trim(); })[0];
    h.MaKT = dupK ? dupK.MaKT : genericCreate_('khachthue', k, ctx).MaKT;
  }
  Rules.br02(h);
  var phong = Db.get('PHONG', h.MaPhong);
  assertToa_(ctx, phong.MaToa);
  var oc = (p.NguoiOCung || []).filter(function (x) { return x && x.MaKT; });
  if (1 + oc.length > phong.SoNguoiToiDa) throw bizErr('BR02_SO_NGUOI', 'BR02 – Phòng ' + phong.MaPhong + ' tối đa ' + phong.SoNguoiToiDa + ' người');
  Rules.br01(h.MaPhong, h.NgayBatDau, h.NgayKetThuc, null);
  var ngayKy = isIso_(p.NgayKy) ? p.NgayKy : today_();
  var o = Db.insert('HOP_DONG', {
    MaHopDong: Db.nextCode('HOP_DONG', 'HD-' + ngayKy.slice(0, 4) + '-', 4), MaPhong: h.MaPhong, MaKT: h.MaKT,
    MaNVLap: ctx.user.id, MaHopDongGoc: '', NgayKy: ngayKy, NgayBatDau: h.NgayBatDau, NgayKetThuc: h.NgayKetThuc,
    GiaThue: int_(h.GiaThue), TienCoc: int_(h.TienCoc), NgayHanTT: int_(h.NgayHanTT), TrangThai: 'DU_THAO', NgayTraPhong: '', GhiChu: p.GhiChu || ''
  });
  oc.forEach(function (x) {
    Db.insert('NGUOI_O_CUNG', { MaHopDong: o.MaHopDong, MaKT: x.MaKT, QuanHe: x.QuanHe || 'Bạn cùng phòng', NgayVao: h.NgayBatDau, NgayRa: '' });
  });
  return clean_(enrichHD_(o));
}

function hdThuCoc_(p, ctx) {
  var h = Db.get('HOP_DONG', p.MaHopDong, 'hợp đồng');
  assertToa_(ctx, phongToa_(h.MaPhong));
  Rules.hdTransition(h, 'CHO_BAN_GIAO');
  Rules.br01(h.MaPhong, h.NgayBatDau, h.NgayKetThuc, h.MaHopDong);
  var pt = null;
  if (h.TienCoc > 0) {
    pt = ptInsert_({
      LoaiPhieu: 'THU_COC', MaHopDong: h.MaHopDong, SoTien: int_(p.SoTien, h.TienCoc), NgayThu: p.NgayThu || today_(),
      PhuongThuc: p.PhuongThuc || 'CHUYEN_KHOAN', SoChungTu: p.SoChungTu || '', GhiChu: p.GhiChu || 'Thu tiền cọc hợp đồng ' + h.MaHopDong
    }, ctx);
  }
  Db.update('HOP_DONG', h, { TrangThai: 'CHO_BAN_GIAO' });
  return { hopDong: clean_(enrichHD_(h)), phieuThu: pt ? clean_(pt) : null };
}

function hdBanGiao_(p, ctx) {
  var h = Db.get('HOP_DONG', p.MaHopDong, 'hợp đồng');
  var phong = Db.get('PHONG', h.MaPhong);
  assertToa_(ctx, phong.MaToa);
  Rules.hdTransition(h, 'HIEU_LUC');
  Rules.br01(h.MaPhong, h.NgayBatDau, h.NgayKetThuc, h.MaHopDong);
  if (phong.TrangThai === 'DANG_SUA') throw bizErr('BR02_PHONG', 'Phòng đang sửa chữa, chưa bàn giao được');
  var occ = roomHD_()[h.MaPhong];
  if (occ && occ.MaHopDong !== h.MaHopDong && occ.TrangThai !== 'CHO_BAN_GIAO') throw bizErr('BR01_OVERLAP', 'BR01 – Phòng đang có hợp đồng ' + occ.MaHopDong + ' hiệu lực');
  var note = p.GhiChu ? (h.GhiChu ? h.GhiChu + ' | ' : '') + 'Bàn giao: ' + p.GhiChu : h.GhiChu;
  Db.update('HOP_DONG', h, { TrangThai: 'HIEU_LUC', GhiChu: note });
  var con = diffDays_(h.NgayKetThuc, today_());
  Db.update('PHONG', phong, { TrangThai: con <= 45 ? 'SAP_TRONG' : 'DA_THUE' });
  return { hopDong: clean_(enrichHD_(h)), phong: clean_(phong) };
}

function hdGiaHan_(p, ctx) {
  var h = Db.get('HOP_DONG', p.MaHopDong, 'hợp đồng');
  var phong = Db.get('PHONG', h.MaPhong);
  assertToa_(ctx, phong.MaToa);
  if (h.TrangThai !== 'HIEU_LUC') throw bizErr('HD_SAI_LUONG', 'Chỉ gia hạn hợp đồng đang hiệu lực');
  if (hasRenewal_(h.MaHopDong)) throw bizErr('HD_DA_GIA_HAN', 'Hợp đồng đã được gia hạn sang ' + hasRenewal_(h.MaHopDong));
  var bd = addDays_(h.NgayKetThuc, 1);
  var kt = p.NgayKetThuc || addDays_(addMonths_(bd, int_(p.SoThang, 12)), -1);
  var n = {
    MaPhong: h.MaPhong, MaKT: h.MaKT, NgayBatDau: bd, NgayKetThuc: kt,
    GiaThue: p.GiaThue != null && p.GiaThue !== '' ? p.GiaThue : h.GiaThue, TienCoc: h.TienCoc, NgayHanTT: p.NgayHanTT || h.NgayHanTT
  };
  Rules.br02(n);
  Rules.br01(h.MaPhong, bd, kt, h.MaHopDong);
  var ngayKy = today_();
  var o = Db.insert('HOP_DONG', {
    MaHopDong: Db.nextCode('HOP_DONG', 'HD-' + ngayKy.slice(0, 4) + '-', 4), MaPhong: n.MaPhong, MaKT: n.MaKT, MaNVLap: ctx.user.id,
    MaHopDongGoc: h.MaHopDong, NgayKy: ngayKy, NgayBatDau: bd, NgayKetThuc: kt, GiaThue: int_(n.GiaThue), TienCoc: int_(n.TienCoc),
    NgayHanTT: int_(n.NgayHanTT), TrangThai: 'HIEU_LUC', NgayTraPhong: '', GhiChu: 'Gia hạn từ ' + h.MaHopDong + ' (chuyển tiếp tiền cọc)'
  });
  Db.all('NGUOI_O_CUNG').filter(function (x) { return x.MaHopDong === h.MaHopDong && !x.NgayRa; }).forEach(function (x) {
    Db.insert('NGUOI_O_CUNG', { MaHopDong: o.MaHopDong, MaKT: x.MaKT, QuanHe: x.QuanHe, NgayVao: bd, NgayRa: '' });
  });
  Db.update('HOP_DONG', h, { GhiChu: (h.GhiChu ? h.GhiChu + ' | ' : '') + 'Đã gia hạn sang ' + o.MaHopDong });
  if (phong.TrangThai === 'SAP_TRONG') Db.update('PHONG', phong, { TrangThai: 'DA_THUE' });
  Db.all('THONG_BAO').forEach(function (t) { if (t.LienKet === '#/hopdong/' + h.MaHopDong && !t.DaDoc) Db.update('THONG_BAO', t, { DaDoc: true }); });
  Db.memo.renew = null;
  return clean_(enrichHD_(o));
}

function hdYeuCauTraPhong_(p, ctx) {
  var h = Db.get('HOP_DONG', p.MaHopDong, 'hợp đồng');
  var phong = Db.get('PHONG', h.MaPhong);
  assertToa_(ctx, phong.MaToa);
  Rules.hdTransition(h, 'CHO_THANH_LY');
  var ngay = isIso_(p.NgayTraPhong) ? p.NgayTraPhong : today_();
  Db.update('HOP_DONG', h, { TrangThai: 'CHO_THANH_LY', NgayTraPhong: ngay, GhiChu: (h.GhiChu ? h.GhiChu + ' | ' : '') + 'Yêu cầu trả phòng ' + fmtDate_(ngay) + (p.LyDo ? ': ' + p.LyDo : '') });
  Db.update('PHONG', phong, { TrangThai: 'SAP_TRONG' });
  return clean_(enrichHD_(h));
}

/** Quyết toán cọc: cấn trừ theo dòng GIAM_TRU "Cấn trừ tiền cọc" của hóa đơn thanh lý, phần dư hoàn lại. */
function hdQuyetToanCoc_(p, ctx) {
  var h = Db.get('HOP_DONG', p.MaHopDong, 'hợp đồng');
  assertToa_(ctx, phongToa_(h.MaPhong));
  var c = cocInfo_(h.MaHopDong);
  if (c.DaQuyetToan) return { coc: c, phieu: [] };
  var tl = Db.all('HOA_DON').filter(function (x) { return x.MaHopDong === h.MaHopDong && x.LoaiHoaDon === 'THANH_LY' && x.TrangThai !== 'HUY'; })[0];
  if (!tl) throw bizErr('BR09_CHUA_HD_THANH_LY', 'BR09 – Cần lập hóa đơn thanh lý trước khi quyết toán cọc');
  var canTru = -sum_(Db.all('CHI_TIET_HOA_DON').filter(function (l) { return l.MaHoaDon === tl.MaHoaDon && l.MaDV === 'DV09' && /^Cấn trừ tiền cọc/.test(l.DienGiai); }), function (l) { return l.ThanhTien; });
  var phieu = [];
  if (canTru > 0) phieu.push(ptInsert_({ LoaiPhieu: 'CAN_TRU_COC', MaHopDong: h.MaHopDong, SoTien: canTru, NgayThu: today_(), PhuongThuc: 'TIEN_MAT', GhiChu: 'Cấn trừ cọc vào ' + tl.MaHoaDon }, ctx));
  var hoan = c.DaThu - canTru;
  if (hoan > 0) phieu.push(ptInsert_({ LoaiPhieu: 'HOAN_COC', MaHopDong: h.MaHopDong, SoTien: hoan, NgayThu: today_(), PhuongThuc: p.PhuongThuc || 'CHUYEN_KHOAN', SoChungTu: p.SoChungTu || '', GhiChu: 'Hoàn cọc khi thanh lý' }, ctx));
  return { coc: cocInfo_(h.MaHopDong), phieu: clean_(phieu) };
}

function hdThanhLy_(p, ctx) {
  var h = Db.get('HOP_DONG', p.MaHopDong, 'hợp đồng');
  var phong = Db.get('PHONG', h.MaPhong);
  assertToa_(ctx, phong.MaToa);
  Rules.br09(h);
  if (!cocInfo_(h.MaHopDong).DaQuyetToan && cocInfo_(h.MaHopDong).DaThu > 0) hdQuyetToanCoc_(p, ctx);
  Db.update('HOP_DONG', h, { TrangThai: 'DA_THANH_LY', NgayTraPhong: h.NgayTraPhong || today_() });
  var st = p.TrangThaiPhong === 'DANG_SUA' ? 'DANG_SUA' : 'TRONG';
  Db.update('PHONG', phong, { TrangThai: st });
  Db.all('NGUOI_O_CUNG').forEach(function (x) { if (x.MaHopDong === h.MaHopDong && !x.NgayRa) Db.update('NGUOI_O_CUNG', x, { NgayRa: h.NgayTraPhong }); });
  return { hopDong: clean_(enrichHD_(h)), phong: clean_(phong) };
}

function hdHuy_(p, ctx) {
  var h = Db.get('HOP_DONG', p.MaHopDong, 'hợp đồng');
  assertToa_(ctx, phongToa_(h.MaPhong));
  Rules.hdTransition(h, 'HUY');
  var c = cocInfo_(h.MaHopDong);
  if (c.ConGiu > 0) ptInsert_({ LoaiPhieu: 'HOAN_COC', MaHopDong: h.MaHopDong, SoTien: c.ConGiu, NgayThu: today_(), PhuongThuc: 'TIEN_MAT', GhiChu: 'Hoàn cọc do hủy hợp đồng' }, ctx);
  Db.update('HOP_DONG', h, { TrangThai: 'HUY', GhiChu: (h.GhiChu ? h.GhiChu + ' | ' : '') + 'Hủy: ' + (p.LyDo || '') });
  return clean_(enrichHD_(h));
}

/** Gợi ý cho form lập hợp đồng: phòng trống + giá niêm yết. */
function hdPhongTrong_(p, ctx) {
  var s = scopeToa_(ctx);
  var occ = roomHD_();
  return clean_(Db.all('PHONG').filter(function (r) {
    if (s && r.MaToa !== s) return false;
    if (p.MaToa && r.MaToa !== p.MaToa) return false;
    return r.TrangThai === 'TRONG' || r.TrangThai === 'SAP_TRONG';
  }).map(function (r) {
    var h = occ[r.MaPhong];
    return Object.assign({}, r, { BanTuNgay: h ? addDays_(h.TrangThai === 'CHO_THANH_LY' && h.NgayTraPhong ? h.NgayTraPhong : h.NgayKetThuc, 1) : today_(), MaHopDongHienTai: h ? h.MaHopDong : '' });
  }));
}

/* ===== backend/Billing.gs ===== */
/**
 * Billing.gs – chỉ số điện nước, hóa đơn, phiếu thu, công nợ (V_CONG_NO), dashboard, báo cáo.
 * Không có sheet CÔNG NỢ: công nợ = HOA_DON.TongTien − SUM(PHIEU_THU.SoTien).
 */
var DV_DIEN = 'DV02', DV_NUOC = 'DV03', DV_PHAT_SINH = 'DV08', DV_GIAM_TRU = 'DV09';

/** Đơn giá hiệu lực tại ngày (BR06). */
function donGiaAt_(maDV, ngay) {
  var r = Db.all('DON_GIA').filter(function (d) {
    return d.MaDV === maDV && d.NgayHieuLuc <= ngay && (!d.NgayHetHieuLuc || d.NgayHetHieuLuc >= ngay);
  }).sort(function (a, b) { return a.NgayHieuLuc < b.NgayHieuLuc ? 1 : -1; })[0];
  return r ? r.DonGia : 0;
}

/* ---------- CÔNG NỢ (tương đương view V_CONG_NO) ---------- */
function congNo_(o) {
  o = o || {};
  var asOf = o.asOf || today_();
  var paid = {};
  Db.all('PHIEU_THU').forEach(function (p) {
    if (p.LoaiPhieu === 'THU_HOA_DON' && p.MaHoaDon && p.NgayThu <= asOf) paid[p.MaHoaDon] = (paid[p.MaHoaDon] || 0) + p.SoTien;
  });
  return Db.all('HOA_DON').filter(function (h) {
    if (h.TrangThai === 'HUY' || h.TrangThai === 'DU_THAO') return false;
    if (h.NgayPhatHanh && h.NgayPhatHanh > asOf) return false;
    if (o.maHopDong && h.MaHopDong !== o.maHopDong) return false;
    return true;
  }).map(function (h) {
    var i = hdInfo_(h.MaHopDong);
    var daTra = paid[h.MaHoaDon] || 0, con = h.TongTien - daTra;
    var qua = con > 0 && h.HanThanhToan ? diffDays_(asOf, h.HanThanhToan) : 0;
    var tuoi = con <= 0 ? 'DA_TT' : (qua <= 0 ? 'CHUA_DEN_HAN' : (qua <= 15 ? 'QUA_HAN_1_15' : 'QUA_HAN_TREN_15'));
    return {
      MaHoaDon: h.MaHoaDon, MaHopDong: h.MaHopDong, KyThang: h.KyThang, LoaiHoaDon: h.LoaiHoaDon, TongTien: h.TongTien,
      DaTra: daTra, ConNo: con, HanThanhToan: h.HanThanhToan, SoNgayQuaHan: Math.max(qua, 0), TuoiNo: tuoi,
      MaPhong: i.MaPhong, SoPhong: i.SoPhong, MaToa: i.MaToa, MaKT: i.MaKT, TenKT: i.TenKT, NgayPhatHanh: h.NgayPhatHanh
    };
  }).filter(function (r) {
    if (o.maToa && r.MaToa !== o.maToa) return false;
    if (o.maKT && r.MaKT !== o.maKT) return false;
    return true;
  });
}

function congNoMap_() {
  if (!Db.memo.cn) {
    var m = {};
    congNo_({}).forEach(function (r) { m[r.MaHoaDon] = r; });
    Db.memo.cn = m;
  }
  return Db.memo.cn;
}

function congNoAction_(p, ctx) {
  var rows = congNo_({ maToa: scopeToa_(ctx) || p.MaToa, asOf: p.asOf, maKT: isKhach_(ctx) ? ctx.user.id : '' })
    .filter(function (r) { return r.ConNo > 0; });
  return list_(rows, p, { sort: '-SoNgayQuaHan', search: ['MaHoaDon', 'TenKT', 'MaPhong'] });
}

/* ---------- CHỈ SỐ ĐIỆN NƯỚC (BR03) ---------- */
function chiSoKy_(maPhong, maDV, ky) {
  return Db.all('CHI_SO_DIEN_NUOC').filter(function (c) { return c.MaPhong === maPhong && c.MaDV === maDV && c.KyThang === ky; })[0] || null;
}

function avg3_(maPhong, maDV, ky) {
  var qs = [];
  for (var i = 1; i <= 3; i++) {
    var c = chiSoKy_(maPhong, maDV, addMonthsKy_(ky, -i));
    if (c) qs.push(tieuThu_(c));
  }
  return qs.length ? sum_(qs) / qs.length : 0;
}

/** Bảng nhập theo tòa: tất cả phòng, đầu kỳ tự gợi ý từ kỳ trước. */
function chiSoGoiY_(p, ctx) {
  var maToa = p.MaToa, ky = p.KyThang;
  if (!isKy_(ky)) throw bizErr('VALIDATION', 'Kỳ không hợp lệ (YYYY-MM)');
  assertToa_(ctx, maToa);
  var price = { DV02: donGiaAt_(DV_DIEN, monthEnd_(ky)), DV03: donGiaAt_(DV_NUOC, monthEnd_(ky)) };
  var occ = roomHD_();
  var rows = [];
  Db.all('PHONG').filter(function (r) { return r.MaToa === maToa; })
    .sort(function (a, b) { return a.MaPhong < b.MaPhong ? -1 : 1; })
    .forEach(function (r) {
      [DV_DIEN, DV_NUOC].forEach(function (dv) {
        var cur = chiSoKy_(r.MaPhong, dv, ky), prev = chiSoKy_(r.MaPhong, dv, addMonthsKy_(ky, -1));
        var h = occ[r.MaPhong];
        rows.push({
          MaPhong: r.MaPhong, SoPhong: r.SoPhong, Tang: r.Tang, MaDV: dv, TrangThaiPhong: r.TrangThai,
          TenKT: h && h.TrangThai !== 'CHO_BAN_GIAO' ? tenKT_(h.MaKT) : '',
          MaChiSo: cur ? cur.MaChiSo : '', ChiSoDau: cur ? cur.ChiSoDau : (prev ? prev.ChiSoCuoi : 0),
          ChiSoCuoi: cur ? cur.ChiSoCuoi : '', LaThayCongTo: cur ? cur.LaThayCongTo : false,
          TrangThai: cur ? cur.TrangThai : '', MaHoaDon: cur ? cur.MaHoaDon : '',
          TB3Ky: Math.round(avg3_(r.MaPhong, dv, ky) * 10) / 10, DonGia: price[dv]
        });
      });
    });
  var daKhoa = rows.length > 0 && rows.every(function (r) { return r.TrangThai === 'DA_XAC_NHAN'; });
  return { MaToa: maToa, KyThang: ky, DonGia: price, rows: rows, daKhoa: daKhoa };
}

/** Lưu nháp cả tòa (batch). Trả về cảnh báo bất thường > 150% TB 3 kỳ. */
function chiSoNhapTheoToa_(p, ctx) {
  var maToa = p.MaToa, ky = p.KyThang;
  if (!isKy_(ky)) throw bizErr('VALIDATION', 'Kỳ không hợp lệ (YYYY-MM)');
  assertToa_(ctx, maToa);
  var warnings = [], saved = 0, t = today_();
  (p.rows || []).forEach(function (r) {
    if (r.ChiSoCuoi === '' || r.ChiSoCuoi == null) return;
    if (phongToa_(r.MaPhong) !== maToa) throw bizErr('VALIDATION', 'Phòng ' + r.MaPhong + ' không thuộc tòa ' + maToa);
    if ([DV_DIEN, DV_NUOC].indexOf(r.MaDV) < 0) throw bizErr('VALIDATION', 'Dịch vụ không đo theo chỉ số: ' + r.MaDV);
    var row = { MaPhong: r.MaPhong, MaDV: r.MaDV, KyThang: ky, ChiSoDau: Number(r.ChiSoDau), ChiSoCuoi: Number(r.ChiSoCuoi), LaThayCongTo: !!r.LaThayCongTo };
    var w = Rules.br03Reading(row, avg3_(r.MaPhong, r.MaDV, ky));
    if (w) warnings.push({ MaPhong: r.MaPhong, MaDV: r.MaDV, canhBao: w });
    var cur = chiSoKy_(r.MaPhong, r.MaDV, ky);       // unique (MaPhong, MaDV, KyThang)
    if (cur) {
      if (cur.ChiSoDau === row.ChiSoDau && cur.ChiSoCuoi === row.ChiSoCuoi && cur.LaThayCongTo === row.LaThayCongTo) return;
      Rules.br03Editable(cur);
      Db.update('CHI_SO_DIEN_NUOC', cur, { ChiSoDau: row.ChiSoDau, ChiSoCuoi: row.ChiSoCuoi, LaThayCongTo: row.LaThayCongTo, NgayGhi: t, MaNVGhi: ctx.user.id });
    } else {
      Db.insert('CHI_SO_DIEN_NUOC', Object.assign(row, { MaChiSo: Db.nextNum('CHI_SO_DIEN_NUOC'), NgayGhi: t, MaNVGhi: ctx.user.id, MaHoaDon: '', TrangThai: 'NHAP' }));
    }
    saved++;
  });
  return { saved: saved, warnings: warnings };
}

/** Xác nhận khóa sổ: NHAP -> DA_XAC_NHAN. Phòng đang thuê phải có đủ chỉ số. */
function chiSoXacNhan_(p, ctx) {
  var maToa = p.MaToa, ky = p.KyThang;
  assertToa_(ctx, maToa);
  if (p.rows && p.rows.length) chiSoNhapTheoToa_(p, ctx);
  var occ = roomHD_(), missing = [];
  Db.all('PHONG').filter(function (r) { return r.MaToa === maToa; }).forEach(function (r) {
    var h = occ[r.MaPhong];
    if (!h || h.TrangThai === 'CHO_BAN_GIAO') return;
    [DV_DIEN, DV_NUOC].forEach(function (dv) { if (!chiSoKy_(r.MaPhong, dv, ky)) missing.push(r.MaPhong + (dv === DV_DIEN ? ' (điện)' : ' (nước)')); });
  });
  if (missing.length) throw bizErr('BR03_THIEU_CHI_SO', 'BR03 – Chưa nhập đủ chỉ số: ' + missing.slice(0, 8).join(', ') + (missing.length > 8 ? '…' : ''));
  var n = 0;
  Db.all('CHI_SO_DIEN_NUOC').forEach(function (c) {
    if (c.KyThang === ky && c.TrangThai === 'NHAP' && phongToa_(c.MaPhong) === maToa) { Db.update('CHI_SO_DIEN_NUOC', c, { TrangThai: 'DA_XAC_NHAN' }); n++; }
  });
  return { confirmed: n };
}

/* ---------- HÓA ĐƠN (BR03, BR04) ---------- */
function hanTT_(ky, ngayHanTT, ngayLap) {
  var d = addMonthsKy_(ky, 1) + '-' + pad_(Math.min(Math.max(int_(ngayHanTT, 10), 1), 28));
  while (d <= ngayLap) d = addMonths_(d, 1);
  return d;
}

/** HĐ được tính tiền cho kỳ: mỗi phòng chọn HĐ hiệu lực có ngày bắt đầu muộn nhất giao với tháng. */
function hdTinhTienKy_(maToa, ky) {
  var ms = monthStart_(ky), me = monthEnd_(ky), m = {};
  Db.all('HOP_DONG').forEach(function (h) {
    if (h.TrangThai !== 'HIEU_LUC' && h.TrangThai !== 'CHO_THANH_LY') return;
    if (phongToa_(h.MaPhong) !== maToa) return;
    if (h.NgayBatDau > me || h.NgayKetThuc < ms) return;
    if (!m[h.MaPhong] || h.NgayBatDau > m[h.MaPhong].NgayBatDau) m[h.MaPhong] = h;
  });
  return Object.keys(m).sort().map(function (k) { return m[k]; });
}

function lineDV_(maHD, stt, maDV, dienGiai, sl, dg) {
  return { MaHoaDon: maHD, STT: stt, MaDV: maDV, DienGiai: dienGiai, SoLuong: sl, DonGia: dg, ThanhTien: Math.round(sl * dg) };
}

function hoaDonTaoDuThaoKy_(p, ctx) {
  var maToa = p.MaToa, ky = p.KyThang;
  if (!isKy_(ky)) throw bizErr('VALIDATION', 'Kỳ không hợp lệ (YYYY-MM)');
  assertToa_(ctx, maToa);
  var me = monthEnd_(ky), t = today_();
  var dvs = Db.all('DICH_VU').filter(function (d) { return d.DangApDung && d.LoaiDV === 'CO_DINH'; });
  var created = [], skipped = [];
  hdTinhTienKy_(maToa, ky).forEach(function (h) {
    try { Rules.br04(h.MaHopDong, ky, 'THANG'); } catch (e) { skipped.push({ MaHopDong: h.MaHopDong, MaPhong: h.MaPhong, code: e.code, lyDo: e.message }); return; }
    var cs = {};
    var bad = [DV_DIEN, DV_NUOC].filter(function (dv) {
      var c = chiSoKy_(h.MaPhong, dv, ky); cs[dv] = c;
      return !c || c.TrangThai !== 'DA_XAC_NHAN' || c.MaHoaDon;
    });
    if (bad.length) {
      skipped.push({ MaHopDong: h.MaHopDong, MaPhong: h.MaPhong, code: 'BR03_CHUA_XAC_NHAN', lyDo: 'BR03 – Phòng ' + h.MaPhong + ' chưa có chỉ số đã xác nhận cho kỳ ' + ky });
      return;
    }
    var ma = Db.nextCode('HOA_DON', 'HDN-' + ky + '-', 4);
    var lines = [lineDV_(ma, 1, 'DV01', 'Tiền phòng tháng ' + ky.slice(5) + '/' + ky.slice(0, 4), 1, h.GiaThue)];
    var qd = tieuThu_(cs[DV_DIEN]), qn = tieuThu_(cs[DV_NUOC]);
    lines.push(lineDV_(ma, 2, DV_DIEN, 'Điện: ' + cs[DV_DIEN].ChiSoDau + ' → ' + cs[DV_DIEN].ChiSoCuoi + (cs[DV_DIEN].LaThayCongTo ? ' (thay công tơ)' : ''), qd, donGiaAt_(DV_DIEN, me)));
    lines.push(lineDV_(ma, 3, DV_NUOC, 'Nước: ' + cs[DV_NUOC].ChiSoDau + ' → ' + cs[DV_NUOC].ChiSoCuoi + (cs[DV_NUOC].LaThayCongTo ? ' (thay công tơ)' : ''), qn, donGiaAt_(DV_NUOC, me)));
    dvs.forEach(function (d) { lines.push(lineDV_(ma, lines.length + 1, d.MaDV, d.TenDV, 1, donGiaAt_(d.MaDV, me))); });
    var hd = Db.insert('HOA_DON', {
      MaHoaDon: ma, MaHopDong: h.MaHopDong, KyThang: ky, LoaiHoaDon: 'THANG', MaHoaDonGoc: '', NgayLap: t, NgayPhatHanh: '',
      HanThanhToan: hanTT_(ky, h.NgayHanTT, t), TongTien: sum_(lines, function (l) { return l.ThanhTien; }), TrangThai: 'DU_THAO', MaNVLap: ctx.user.id
    });
    lines.forEach(function (l) { Db.insert('CHI_TIET_HOA_DON', l); });
    [DV_DIEN, DV_NUOC].forEach(function (dv) { Db.update('CHI_SO_DIEN_NUOC', cs[dv], { MaHoaDon: ma }); });
    created.push({ MaHoaDon: ma, MaHopDong: h.MaHopDong, MaPhong: h.MaPhong, TongTien: hd.TongTien });
  });
  return { created: created, skipped: skipped };
}

function hoaDonPhatHanh_(p, ctx) {
  var ids = p.ids || (p.MaHoaDon ? [p.MaHoaDon] : []);
  if (!ids.length && p.MaToa && p.KyThang) {
    ids = Db.all('HOA_DON').filter(function (h) { return h.TrangThai === 'DU_THAO' && h.KyThang === p.KyThang && hdInfo_(h.MaHopDong).MaToa === p.MaToa; }).map(function (h) { return h.MaHoaDon; });
  }
  var t = today_(), done = [];
  ids.forEach(function (id) {
    var h = Db.get('HOA_DON', id, 'hóa đơn');
    assertToa_(ctx, hdInfo_(h.MaHopDong).MaToa);
    if (h.TrangThai !== 'DU_THAO') throw bizErr('BR04_DA_PHAT_HANH', 'Hóa đơn ' + id + ' không ở trạng thái dự thảo');
    Db.update('HOA_DON', h, { TrangThai: h.TongTien <= 0 ? 'DA_THANH_TOAN' : 'DA_PHAT_HANH', NgayPhatHanh: t });
    done.push(id);
  });
  return { published: done };
}

/** Sửa hóa đơn dự thảo (BR04: chỉ dự thảo mới sửa được). */
function hoaDonCapNhat_(p, ctx) {
  var h = Db.get('HOA_DON', p.MaHoaDon, 'hóa đơn');
  assertToa_(ctx, hdInfo_(h.MaHopDong).MaToa);
  Rules.br04Editable(h);
  var lines = Db.all('CHI_TIET_HOA_DON').filter(function (l) { return l.MaHoaDon === h.MaHoaDon; });
  (p.ThemDong || []).forEach(function (d) {
    var st = int_(d.SoTien);
    if (!st || !d.DienGiai) throw bizErr('VALIDATION', 'Dòng phát sinh cần diễn giải và số tiền');
    lines.push(Db.insert('CHI_TIET_HOA_DON', lineDV_(h.MaHoaDon, lines.length + 1, st > 0 ? DV_PHAT_SINH : DV_GIAM_TRU, d.DienGiai, 1, st)));
  });
  var patch = { TongTien: sum_(lines, function (l) { return l.ThanhTien; }) };
  if (isIso_(p.HanThanhToan)) patch.HanThanhToan = p.HanThanhToan;
  Db.update('HOA_DON', h, patch);
  return clean_(h);
}

function hoaDonHuy_(p, ctx) {
  var h = Db.get('HOA_DON', p.MaHoaDon, 'hóa đơn');
  assertToa_(ctx, hdInfo_(h.MaHopDong).MaToa);
  var paid = Db.all('PHIEU_THU').some(function (x) { return x.MaHoaDon === h.MaHoaDon; });
  if (paid) throw bizErr('BR04_DA_THU', 'BR04 – Hóa đơn đã có phiếu thu, không thể hủy. Hãy lập hóa đơn điều chỉnh.');
  if (h.TrangThai === 'HUY') return clean_(h);
  Db.update('HOA_DON', h, { TrangThai: 'HUY' });
  Db.all('CHI_SO_DIEN_NUOC').forEach(function (c) { if (c.MaHoaDon === h.MaHoaDon) Db.update('CHI_SO_DIEN_NUOC', c, { MaHoaDon: '' }); });
  return clean_(h);
}

/** BR04 – hóa đơn đã phát hành chỉ được điều chỉnh bằng hóa đơn DIEU_CHINH có MaHoaDonGoc. */
function hoaDonDieuChinh_(p, ctx) {
  Rules.br04(null, null, 'DIEU_CHINH', p.MaHoaDonGoc);
  var g = Db.get('HOA_DON', p.MaHoaDonGoc);
  assertToa_(ctx, hdInfo_(g.MaHopDong).MaToa);
  var dong = (p.Dong || []).filter(function (d) { return d && int_(d.SoTien) !== 0; });
  if (!dong.length) throw bizErr('VALIDATION', 'Hóa đơn điều chỉnh cần ít nhất 1 dòng có số tiền');
  var t = today_(), ma = Db.nextCode('HOA_DON', 'HDN-' + g.KyThang + '-', 4);
  var lines = dong.map(function (d, i) {
    var st = int_(d.SoTien);
    return lineDV_(ma, i + 1, st > 0 ? DV_PHAT_SINH : DV_GIAM_TRU, (d.DienGiai || 'Điều chỉnh') + ' (điều chỉnh ' + g.MaHoaDon + ')', 1, st);
  });
  var tong = sum_(lines, function (l) { return l.ThanhTien; });
  var h = Db.insert('HOA_DON', {
    MaHoaDon: ma, MaHopDong: g.MaHopDong, KyThang: g.KyThang, LoaiHoaDon: 'DIEU_CHINH', MaHoaDonGoc: g.MaHoaDon, NgayLap: t,
    NgayPhatHanh: t, HanThanhToan: addDays_(t, 7), TongTien: tong, TrangThai: tong <= 0 ? 'DA_THANH_TOAN' : 'DA_PHAT_HANH', MaNVLap: ctx.user.id
  });
  lines.forEach(function (l) { Db.insert('CHI_TIET_HOA_DON', l); });
  return clean_(h);
}

/** Hóa đơn thanh lý: chốt chỉ số, tiền phòng lẻ ngày, phát sinh, cấn trừ cọc. */
function hoaDonTaoThanhLy_(p, ctx) {
  var h = Db.get('HOP_DONG', p.MaHopDong, 'hợp đồng');
  var phong = Db.get('PHONG', h.MaPhong);
  assertToa_(ctx, phong.MaToa);
  if (h.TrangThai !== 'CHO_THANH_LY') throw bizErr('BR09_SAI_TRANG_THAI', 'BR09 – Chỉ lập hóa đơn thanh lý cho hợp đồng Chờ thanh lý');
  var exist = Db.all('HOA_DON').filter(function (x) { return x.MaHopDong === h.MaHopDong && x.LoaiHoaDon === 'THANH_LY' && x.TrangThai !== 'HUY'; })[0];
  if (exist) throw bizErr('BR04_TRUNG_KY', 'BR04 – Hợp đồng đã có hóa đơn thanh lý ' + exist.MaHoaDon);
  var ngay = h.NgayTraPhong || today_(), ky = ngay.slice(0, 7), t = today_();
  // chốt chỉ số khi trả phòng (BR03: tạo dòng DA_XAC_NHAN)
  (p.ChiSoChot || []).forEach(function (c) {
    if (c.ChiSoCuoi === '' || c.ChiSoCuoi == null) return;
    var cur = chiSoKy_(h.MaPhong, c.MaDV, ky);
    var prev = chiSoKy_(h.MaPhong, c.MaDV, addMonthsKy_(ky, -1));
    var dau = cur ? cur.ChiSoDau : (prev ? prev.ChiSoCuoi : 0);
    var row = { MaPhong: h.MaPhong, MaDV: c.MaDV, KyThang: ky, ChiSoDau: dau, ChiSoCuoi: Number(c.ChiSoCuoi), LaThayCongTo: !!c.LaThayCongTo };
    Rules.br03Reading(row, 0);
    if (cur) { Rules.br03Editable(cur); Db.update('CHI_SO_DIEN_NUOC', cur, { ChiSoCuoi: row.ChiSoCuoi, TrangThai: 'DA_XAC_NHAN', NgayGhi: t, MaNVGhi: ctx.user.id }); }
    else Db.insert('CHI_SO_DIEN_NUOC', Object.assign(row, { MaChiSo: Db.nextNum('CHI_SO_DIEN_NUOC'), NgayGhi: t, MaNVGhi: ctx.user.id, MaHoaDon: '', TrangThai: 'DA_XAC_NHAN' }));
  });
  var ma = Db.nextCode('HOA_DON', 'HDN-' + ky + '-', 4), lines = [];
  var add = function (dv, dg, sl, gia) { lines.push(lineDV_(ma, lines.length + 1, dv, dg, sl, gia)); };
  var coThang = Db.all('HOA_DON').some(function (x) { return x.MaHopDong === h.MaHopDong && x.KyThang === ky && x.LoaiHoaDon === 'THANG' && x.TrangThai !== 'HUY'; });
  if (!coThang) {
    var days = +ngay.slice(8, 10), dim = +monthEnd_(ky).slice(8, 10);
    add('DV01', 'Tiền phòng ' + days + '/' + dim + ' ngày tháng ' + ky.slice(5) + '/' + ky.slice(0, 4), 1, Math.round(h.GiaThue * days / dim));
  }
  var linked = [];
  Db.all('CHI_SO_DIEN_NUOC').forEach(function (c) {
    if (c.MaPhong === h.MaPhong && c.TrangThai === 'DA_XAC_NHAN' && !c.MaHoaDon && c.KyThang >= h.NgayBatDau.slice(0, 7)) {
      add(c.MaDV, (c.MaDV === DV_DIEN ? 'Điện' : 'Nước') + ' chốt kỳ ' + c.KyThang + ': ' + c.ChiSoDau + ' → ' + c.ChiSoCuoi, tieuThu_(c), donGiaAt_(c.MaDV, monthEnd_(c.KyThang)));
      linked.push(c);
    }
  });
  (p.PhatSinh || []).forEach(function (d) { if (int_(d.SoTien) > 0) add(DV_PHAT_SINH, d.DienGiai || 'Phí phát sinh', 1, int_(d.SoTien)); });
  var sub = sum_(lines, function (l) { return l.ThanhTien; });
  var coc = cocInfo_(h.MaHopDong).ConGiu;
  var canTru = Math.min(coc, Math.max(sub, 0));
  if (canTru > 0) add(DV_GIAM_TRU, 'Cấn trừ tiền cọc (đã cọc ' + fmtMoney_(coc) + ')', 1, -canTru);
  var tong = sum_(lines, function (l) { return l.ThanhTien; });
  var hd = Db.insert('HOA_DON', {
    MaHoaDon: ma, MaHopDong: h.MaHopDong, KyThang: ky, LoaiHoaDon: 'THANH_LY', MaHoaDonGoc: '', NgayLap: t, NgayPhatHanh: t,
    HanThanhToan: addDays_(t, 3), TongTien: tong, TrangThai: tong <= 0 ? 'DA_THANH_TOAN' : 'DA_PHAT_HANH', MaNVLap: ctx.user.id
  });
  lines.forEach(function (l) { Db.insert('CHI_TIET_HOA_DON', l); });
  linked.forEach(function (c) { Db.update('CHI_SO_DIEN_NUOC', c, { MaHoaDon: ma }); });
  return clean_(enrichHoaDon_(hd));
}

function hoaDonDetail_(p, ctx) {
  var h = Db.get('HOA_DON', p.id, 'hóa đơn');
  var info = hdInfo_(h.MaHopDong);
  if (isKhach_(ctx) && info.MaKT !== ctx.user.id) throw bizErr('FORBIDDEN', 'Bạn không có quyền xem hóa đơn này');
  if (!isKhach_(ctx)) assertToa_(ctx, info.MaToa);
  var hdg = Db.find('HOP_DONG', h.MaHopDong) || {};
  var k = clean_(Db.find('KHACH_THUE', info.MaKT) || {});
  delete k.MatKhauHash;
  var c = congNoMap_()[h.MaHoaDon];
  return {
    hoaDon: clean_(enrichHoaDon_(h)),
    chiTiet: clean_(Db.all('CHI_TIET_HOA_DON').filter(function (l) { return l.MaHoaDon === h.MaHoaDon; }).sort(function (a, b) { return a.STT - b.STT; })
      .map(function (l) { var d = Db.find('DICH_VU', l.MaDV) || {}; return Object.assign({}, l, { DonViTinh: d.DonViTinh || '', TenDV: d.TenDV || '' }); })),
    phieuThu: clean_(Db.all('PHIEU_THU').filter(function (x) { return x.MaHoaDon === h.MaHoaDon; })),
    dieuChinh: clean_(Db.all('HOA_DON').filter(function (x) { return x.MaHoaDonGoc === h.MaHoaDon; })),
    hopDong: clean_(hdg), khach: k, phong: clean_(Db.find('PHONG', info.MaPhong) || {}), toa: clean_(Db.find('TOA_NHA', info.MaToa) || {}),
    tongNoHopDong: sum_(congNo_({ maHopDong: h.MaHopDong }), function (x) { return x.ConNo > 0 ? x.ConNo : 0; }),
    daTra: c ? c.DaTra : 0, conNo: c ? c.ConNo : (h.TrangThai === 'DU_THAO' ? h.TongTien : 0)
  };
}

/* ---------- PHIẾU THU (BR05) ---------- */
function ptInsert_(pt, ctx) {
  Rules.br05(pt, null);
  var y = (pt.NgayThu || today_()).slice(0, 4);
  return Db.insert('PHIEU_THU', {
    MaPhieuThu: Db.nextCode('PHIEU_THU', 'PT-' + y + '-', 5), MaHoaDon: pt.MaHoaDon || '', MaHopDong: pt.MaHopDong || '',
    LoaiPhieu: pt.LoaiPhieu, SoTien: int_(pt.SoTien), NgayThu: pt.NgayThu || today_(), PhuongThuc: pt.PhuongThuc || 'TIEN_MAT',
    SoChungTu: pt.SoChungTu ? String(pt.SoChungTu).trim() : '', MaNVThu: ctx.user.id, GhiChu: pt.GhiChu || ''
  });
}

function phieuThuCreate_(p, ctx) {
  var loai = p.LoaiPhieu || 'THU_HOA_DON';
  if (loai !== 'THU_HOA_DON') {
    var h0 = Db.get('HOP_DONG', p.MaHopDong, 'hợp đồng');
    assertToa_(ctx, phongToa_(h0.MaPhong));
    return { phieuThu: clean_(ptInsert_({ LoaiPhieu: loai, MaHopDong: p.MaHopDong, SoTien: p.SoTien, NgayThu: p.NgayThu, PhuongThuc: p.PhuongThuc, SoChungTu: p.SoChungTu, GhiChu: p.GhiChu }, ctx)) };
  }
  var h = Db.get('HOA_DON', p.MaHoaDon, 'hóa đơn');
  assertToa_(ctx, hdInfo_(h.MaHopDong).MaToa);
  if (h.TrangThai !== 'DA_PHAT_HANH' && h.TrangThai !== 'TT_MOT_PHAN') throw bizErr('BR05_TRANG_THAI', 'BR05 – Chỉ ghi thu cho hóa đơn đã phát hành và còn nợ');
  if (p.PhuongThuc === 'CHUYEN_KHOAN' && !p.SoChungTu) throw bizErr('BR05_THIEU_CHUNG_TU', 'BR05 – Chuyển khoản cần nhập số chứng từ (mã giao dịch)');
  var paid = sum_(Db.all('PHIEU_THU').filter(function (x) { return x.MaHoaDon === h.MaHoaDon && x.LoaiPhieu === 'THU_HOA_DON'; }), function (x) { return x.SoTien; });
  var pt = { LoaiPhieu: 'THU_HOA_DON', MaHoaDon: h.MaHoaDon, SoTien: p.SoTien, NgayThu: p.NgayThu, PhuongThuc: p.PhuongThuc, SoChungTu: p.SoChungTu, GhiChu: p.GhiChu };
  Rules.br05(pt, h.TongTien - paid);
  var o = ptInsert_(pt, ctx);
  var daTra = paid + o.SoTien;
  Db.update('HOA_DON', h, { TrangThai: Rules.br05Status(h, daTra) });
  return { phieuThu: clean_(o), hoaDon: { MaHoaDon: h.MaHoaDon, TrangThai: h.TrangThai, TongTien: h.TongTien, DaTra: daTra, ConNo: h.TongTien - daTra } };
}

/* ---------- DASHBOARD (từng khối độc lập) ---------- */
function kyMacDinh_() {
  var ky = '';
  Db.all('HOA_DON').forEach(function (h) { if (h.LoaiHoaDon === 'THANG' && h.TrangThai !== 'HUY' && h.TrangThai !== 'DU_THAO' && h.KyThang > ky) ky = h.KyThang; });
  return ky || addMonthsKy_(today_().slice(0, 7), -1);
}

function dashboard_(p, ctx) {
  var toa = scopeToa_(ctx) || p.MaToa || '';
  var ky = isKy_(p.KyThang) ? p.KyThang : kyMacDinh_();
  var inToa = function (mt) { return !toa || mt === toa; };
  var blocks = {
    kpi: function () {
      var rooms = Db.all('PHONG').filter(function (r) { return inToa(r.MaToa); });
      var thue = rooms.filter(function (r) { return r.TrangThai === 'DA_THUE' || r.TrangThai === 'SAP_TRONG'; }).length;
      var hds = Db.all('HOA_DON').filter(function (h) { return h.KyThang === ky && h.TrangThai !== 'HUY' && h.TrangThai !== 'DU_THAO' && inToa(hdInfo_(h.MaHopDong).MaToa); });
      var ms = monthStart_(ky), me = monthEnd_(ky);
      var thu = Db.all('PHIEU_THU').filter(function (x) {
        if (x.LoaiPhieu !== 'THU_HOA_DON' || x.NgayThu < ms || x.NgayThu > me) return false;
        var h = Db.find('HOA_DON', x.MaHoaDon); return h && inToa(hdInfo_(h.MaHopDong).MaToa);
      });
      var cn = congNo_({ maToa: toa }).filter(function (r) { return r.ConNo > 0; });
      var yc = Db.all('YEU_CAU_BAO_TRI').filter(function (y) { return ['MOI', 'DA_NHAN', 'DANG_XU_LY'].indexOf(y.TrangThai) >= 0 && inToa(phongToa_(y.MaPhong)); });
      var now = dtMs_(now_());
      return {
        KyThang: ky, MaToa: toa,
        tongPhong: rooms.length, daThue: thue, tyLeLapDay: rooms.length ? Math.round(thue * 1000 / rooms.length) / 10 : 0,
        soHoaDon: hds.length, tongPhatHanh: sum_(hds, function (h) { return h.TongTien; }),
        thucThu: sum_(thu, function (x) { return x.SoTien; }), soPhieuThu: thu.length,
        congNo: sum_(cn, function (r) { return r.ConNo; }), soHoaDonNo: cn.length,
        quaHan15: sum_(cn.filter(function (r) { return r.TuoiNo === 'QUA_HAN_TREN_15'; }), function (r) { return r.ConNo; }),
        suCoMo: yc.length, suCoQuaHan: yc.filter(function (y) { return y.HanXuLy && dtMs_(y.HanXuLy) < now; }).length,
        suCoKhanCap: yc.filter(function (y) { return y.MucUuTien === 'KHAN_CAP' || y.MucUuTien === 'CAO'; }).length
      };
    },
    doanhThu: function () {
      var out = [];
      for (var i = 5; i >= 0; i--) {
        var k = addMonthsKy_(ky, -i), ms = monthStart_(k), me = monthEnd_(k);
        var ph = sum_(Db.all('HOA_DON').filter(function (h) { return h.KyThang === k && h.TrangThai !== 'HUY' && h.TrangThai !== 'DU_THAO' && inToa(hdInfo_(h.MaHopDong).MaToa); }), function (h) { return h.TongTien; });
        var tt = sum_(Db.all('PHIEU_THU').filter(function (x) {
          if (x.LoaiPhieu !== 'THU_HOA_DON' || x.NgayThu < ms || x.NgayThu > me) return false;
          var h = Db.find('HOA_DON', x.MaHoaDon); return h && inToa(hdInfo_(h.MaHopDong).MaToa);
        }), function (x) { return x.SoTien; });
        out.push({ KyThang: k, phatHanh: ph, thucThu: tt });
      }
      return out;
    },
    phongTheoToa: function () {
      return Db.all('TOA_NHA').filter(function (t) { return inToa(t.MaToa); }).map(function (t) {
        var e = enrichToa_(t);
        return { MaToa: t.MaToa, TenToa: t.TenToa, tong: e.TongPhong, dem: e.DemTrangThai, tyLe: e.TyLeLapDay };
      });
    },
    hetHan: function () {
      var t = today_();
      return clean_(Db.all('HOP_DONG').filter(function (h) {
        if (h.TrangThai !== 'HIEU_LUC' || hasRenewal_(h.MaHopDong)) return false;
        var d = diffDays_(h.NgayKetThuc, t);
        return d >= 0 && d <= 45 && inToa(phongToa_(h.MaPhong));
      }).map(function (h) { var e = enrichHD_(h); e.MucCanhBao = e.ConLaiNgay <= 7 ? 7 : (e.ConLaiNgay <= 30 ? 30 : 45); return e; })
        .sort(function (a, b) { return a.ConLaiNgay - b.ConLaiNgay; }));
    },
    quaHan: function () {
      return congNo_({ maToa: toa }).filter(function (r) { return r.TuoiNo === 'QUA_HAN_TREN_15'; })
        .sort(function (a, b) { return b.SoNgayQuaHan - a.SoNgayQuaHan; });
    },
    suCo: function () {
      return clean_(Db.all('YEU_CAU_BAO_TRI').filter(function (y) { return ['MOI', 'DA_NHAN', 'DANG_XU_LY'].indexOf(y.TrangThai) >= 0 && inToa(phongToa_(y.MaPhong)); })
        .map(enrichYC_).sort(function (a, b) { return (a.HanXuLy || '9') < (b.HanXuLy || '9') ? -1 : 1; }).slice(0, 8));
    }
  };
  if (p.block) {
    if (!blocks[p.block]) throw bizErr('VALIDATION', 'Khối dashboard không tồn tại: ' + p.block);
    return blocks[p.block]();
  }
  var all = {};
  Object.keys(blocks).forEach(function (k) { all[k] = blocks[k](); });
  return all;
}

/* ---------- BÁO CÁO DOANH THU – CÔNG NỢ THÁNG ---------- */
function baoCao_(p, ctx) {
  var ky = isKy_(p.KyThang) ? p.KyThang : kyMacDinh_();
  var toaF = scopeToa_(ctx) || p.MaToa || '';
  var ms = monthStart_(ky), me = monthEnd_(ky);
  var asOf = me < today_() ? me : today_();
  var cn = congNo_({ asOf: asOf, maToa: toaF });
  var hds = Db.all('HOA_DON').filter(function (h) { return h.KyThang === ky && h.TrangThai !== 'HUY' && h.TrangThai !== 'DU_THAO'; });
  var thu = Db.all('PHIEU_THU').filter(function (x) { return x.LoaiPhieu === 'THU_HOA_DON' && x.NgayThu >= ms && x.NgayThu <= me; });
  var toas = Db.all('TOA_NHA').filter(function (t) { return !toaF || t.MaToa === toaF; });
  var rows = toas.map(function (t) {
    var h = hds.filter(function (x) { return hdInfo_(x.MaHopDong).MaToa === t.MaToa; });
    var th = thu.filter(function (x) { var hh = Db.find('HOA_DON', x.MaHoaDon); return hh && hdInfo_(hh.MaHopDong).MaToa === t.MaToa; });
    var c = cn.filter(function (x) { return x.MaToa === t.MaToa && x.ConNo > 0; });
    var ph = sum_(h, function (x) { return x.TongTien; }), tt = sum_(th, function (x) { return x.SoTien; });
    return {
      MaToa: t.MaToa, TenToa: t.TenToa, soHoaDon: h.length, phatHanh: ph, thucThu: tt,
      congNo: sum_(c, function (x) { return x.ConNo; }),
      quaHan15: sum_(c.filter(function (x) { return x.TuoiNo === 'QUA_HAN_TREN_15'; }), function (x) { return x.ConNo; }),
      tyLeThu: ph ? Math.round(sum_(h, function (x) { var m = congNoMap_()[x.MaHoaDon]; return m ? m.DaTra : 0; }) * 1000 / ph) / 10 : 0
    };
  });
  var no = cn.filter(function (x) { return x.ConNo > 0; });
  var bucket = function (k) { var a = no.filter(function (x) { return x.TuoiNo === k; }); return { soHoaDon: a.length, soTien: sum_(a, function (x) { return x.ConNo; }) }; };
  return {
    KyThang: ky, MaToa: toaF, asOf: asOf,
    tong: {
      soHoaDon: sum_(rows, function (r) { return r.soHoaDon; }), phatHanh: sum_(rows, function (r) { return r.phatHanh; }),
      thucThu: sum_(rows, function (r) { return r.thucThu; }), congNo: sum_(rows, function (r) { return r.congNo; }),
      quaHan15: sum_(rows, function (r) { return r.quaHan15; })
    },
    theoToa: rows,
    tuoiNo: { CHUA_DEN_HAN: bucket('CHUA_DEN_HAN'), QUA_HAN_1_15: bucket('QUA_HAN_1_15'), QUA_HAN_TREN_15: bucket('QUA_HAN_TREN_15') },
    chiTietNo: no.sort(function (a, b) { return b.SoNgayQuaHan - a.SoNgayQuaHan; })
  };
}

/* ---------- CỔNG KHÁCH THUÊ ---------- */
function portalTongQuan_(p, ctx) {
  var id = ctx.user.id;
  var hs = Db.all('HOP_DONG').filter(function (h) { return h.MaKT === id && HD_ACTIVE.indexOf(h.TrangThai) >= 0; }).map(enrichHD_);
  var cn = congNo_({ maKT: id });
  var k = clean_(Db.get('KHACH_THUE', id));
  delete k.MatKhauHash;
  return {
    khach: k, hopDong: clean_(hs),
    phong: hs[0] ? clean_(Db.find('PHONG', hs[0].MaPhong)) : null,
    toa: hs[0] ? clean_(Db.find('TOA_NHA', phongToa_(hs[0].MaPhong))) : null,
    tongNo: sum_(cn, function (x) { return x.ConNo > 0 ? x.ConNo : 0; }),
    soHoaDonNo: cn.filter(function (x) { return x.ConNo > 0; }).length,
    yeuCauMo: Db.all('YEU_CAU_BAO_TRI').filter(function (y) { return y.MaKTBao === id && ['MOI', 'DA_NHAN', 'DANG_XU_LY', 'HOAN_THANH'].indexOf(y.TrangThai) >= 0; }).length
  };
}

/* ===== backend/Maint.gs ===== */
/**
 * Maint.gs – yêu cầu bảo trì (BR08), thông báo, đổi đơn giá (BR06).
 */
var SLA_GIO = { KHAN_CAP: 4, CAO: 24, TRUNG_BINH: 48, THAP: 72 };
var YC_OPEN = ['MOI', 'DA_NHAN', 'DANG_XU_LY'];

function thongBao_(nguoiNhan, loai, noiDung, lienKet) {
  if (!nguoiNhan) return;
  Db.insert('THONG_BAO', { MaTB_TB: Db.nextNum('THONG_BAO'), ThoiDiem: now_(), NguoiNhan: nguoiNhan, Loai: loai, NoiDung: noiDung, DaDoc: false, LienKet: lienKet || '' });
}

function nvToa_(maToa, vaiTro) {
  return Db.all('NHAN_VIEN').filter(function (n) { return n.MaToa === maToa && n.VaiTro === vaiTro && n.TrangThai === 'DANG_LAM'; });
}

/* ---------- BẢO TRÌ ---------- */
function baoTriCreate_(p, ctx) {
  var maPhong = p.MaPhong;
  var khach = isKhach_(ctx);
  if (khach) {
    var mine = Db.all('HOP_DONG').filter(function (h) { return h.MaKT === ctx.user.id && ['HIEU_LUC', 'CHO_THANH_LY'].indexOf(h.TrangThai) >= 0; }).map(function (h) { return h.MaPhong; });
    if (!maPhong) maPhong = mine[0];
    if (mine.indexOf(maPhong) < 0) throw bizErr('FORBIDDEN', 'Bạn chỉ gửi yêu cầu cho phòng đang thuê');
  }
  var phong = Db.get('PHONG', maPhong, 'phòng');
  if (!khach) assertToa_(ctx, phong.MaToa);
  if (!p.MoTa || String(p.MoTa).trim().length < 5) throw bizErr('VALIDATION', 'Vui lòng mô tả sự cố (ít nhất 5 ký tự)');
  var muc = p.MucUuTien || 'TRUNG_BINH';
  if (!SLA_GIO[muc]) throw bizErr('INVALID_ENUM', 'Mức ưu tiên không hợp lệ');
  if (p.MaTB) { var tb = Db.get('THIET_BI', p.MaTB, 'thiết bị'); if (tb.MaPhong !== maPhong) throw bizErr('VALIDATION', 'Thiết bị không thuộc phòng ' + maPhong); }
  var now = now_();
  var dup = Db.all('YEU_CAU_BAO_TRI').filter(function (y) {
    return y.MaPhong === maPhong && YC_OPEN.indexOf(y.TrangThai) >= 0 && y.LoaiSuCo === p.LoaiSuCo && (!p.MaTB || y.MaTB === p.MaTB) && !y.MaYCTrung;
  })[0];
  var o = Db.insert('YEU_CAU_BAO_TRI', {
    MaYC: Db.nextCode('YEU_CAU_BAO_TRI', 'YC-' + now.slice(0, 4) + '-', 4), MaPhong: maPhong, MaTB: p.MaTB || '',
    MaKTBao: khach ? ctx.user.id : (p.MaKTBao || ''), MaNVTao: khach ? '' : ctx.user.id, LoaiSuCo: p.LoaiSuCo || 'KHAC',
    MoTa: String(p.MoTa).trim(), MucUuTien: muc, ThoiDiemTao: now, HanXuLy: msDt_(dtMs_(now) + SLA_GIO[muc] * 3600000),
    MaKTV: '', TrangThai: 'MOI', ThoiDiemHoanThanh: '', ChiPhi: 0, KetQua: '', MaYCTrung: dup ? dup.MaYC : '', LaBaoDuong: !!p.LaBaoDuong
  });
  if (p.MaTB) { var tb2 = Db.find('THIET_BI', p.MaTB); if (tb2.TinhTrang === 'TOT') Db.update('THIET_BI', tb2, { TinhTrang: 'CAN_SUA' }); }
  nvToa_(phong.MaToa, 'QLTN').forEach(function (n) {
    thongBao_(n.MaNV, 'BAO_TRI', 'Yêu cầu mới ' + o.MaYC + ' – phòng ' + maPhong + ': ' + o.MoTa.slice(0, 60), '#/baotri/' + o.MaYC);
  });
  var r = clean_(enrichYC_(o));
  if (dup) r.canhBaoTrung = 'Có thể trùng với phiếu ' + dup.MaYC + ' đang xử lý';
  return r;
}

function baoTriPhanCong_(p, ctx) {
  var yc = Db.get('YEU_CAU_BAO_TRI', p.MaYC, 'phiếu bảo trì');
  var maToa = phongToa_(yc.MaPhong);
  assertToa_(ctx, maToa);
  var next = Object.assign({}, yc, { MaKTV: p.MaKTV || '', TrangThai: yc.TrangThai === 'MOI' ? 'DA_NHAN' : yc.TrangThai });
  Rules.br08Check(next);                                    // BR08 – từ DA_NHAN bắt buộc có MaKTV
  var ktv = Db.get('NHAN_VIEN', p.MaKTV, 'kỹ thuật viên');
  if (ktv.VaiTro !== 'KTV' || ktv.TrangThai !== 'DANG_LAM') throw bizErr('BR08_THIEU_KTV', 'BR08 – Người được phân công phải là kỹ thuật viên đang làm việc');
  if (ktv.MaToa && ktv.MaToa !== maToa) throw bizErr('FORBIDDEN_SCOPE', 'Kỹ thuật viên ' + ktv.HoTen + ' thuộc tòa ' + ktv.MaToa);
  if (yc.TrangThai === 'MOI') Rules.br08(yc, 'DA_NHAN', ctx);
  else if (YC_OPEN.indexOf(yc.TrangThai) < 0) throw bizErr('BR08_SAI_LUONG', 'BR08 – Phiếu đã hoàn thành, không phân công lại');
  var patch = { MaKTV: ktv.MaNV, TrangThai: next.TrangThai };
  if (p.MucUuTien && SLA_GIO[p.MucUuTien] && p.MucUuTien !== yc.MucUuTien) {
    patch.MucUuTien = p.MucUuTien;
    patch.HanXuLy = msDt_(dtMs_(yc.ThoiDiemTao) + SLA_GIO[p.MucUuTien] * 3600000);
  }
  Db.update('YEU_CAU_BAO_TRI', yc, patch);
  thongBao_(ktv.MaNV, 'BAO_TRI', 'Bạn được giao phiếu ' + yc.MaYC + ' – phòng ' + yc.MaPhong + ' (hạn ' + yc.HanXuLy + ')', '#/baotri/' + yc.MaYC);
  return clean_(enrichYC_(yc));
}

function baoTriCapNhat_(p, ctx) {
  var yc = Db.get('YEU_CAU_BAO_TRI', p.MaYC, 'phiếu bảo trì');
  assertToa_(ctx, phongToa_(yc.MaPhong));
  if (ctx.user.vaiTro === 'KTV' && yc.MaKTV !== ctx.user.id) throw bizErr('FORBIDDEN', 'Phiếu này không được giao cho bạn');
  var to = p.TrangThai || yc.TrangThai;
  var patch = {};
  if (p.ChiPhi !== undefined && p.ChiPhi !== '') { if (int_(p.ChiPhi, -1) < 0) throw bizErr('VALIDATION', 'Chi phí không hợp lệ'); patch.ChiPhi = int_(p.ChiPhi); }
  if (p.KetQua !== undefined) patch.KetQua = String(p.KetQua);
  if (to !== yc.TrangThai) {
    if (to === 'DONG') throw bizErr('BR08_CHI_QLTN', 'BR08 – Dùng chức năng nghiệm thu để đóng phiếu');
    Rules.br08(yc, to, ctx);
    patch.TrangThai = to;
    if (to === 'HOAN_THANH') {
      patch.ThoiDiemHoanThanh = now_();
      if (!(patch.KetQua || yc.KetQua)) throw bizErr('VALIDATION', 'Vui lòng nhập kết quả xử lý trước khi báo hoàn thành');
    }
  }
  Rules.br08Check(Object.assign({}, yc, patch));
  Db.update('YEU_CAU_BAO_TRI', yc, patch);
  if (to === 'HOAN_THANH') {
    if (yc.MaTB) { var tb = Db.find('THIET_BI', yc.MaTB); if (tb) Db.update('THIET_BI', tb, { TinhTrang: 'TOT', NgayBaoDuongCuoi: today_() }); }
    nvToa_(phongToa_(yc.MaPhong), 'QLTN').forEach(function (n) { thongBao_(n.MaNV, 'BAO_TRI', 'Phiếu ' + yc.MaYC + ' đã hoàn thành, chờ nghiệm thu', '#/baotri/' + yc.MaYC); });
  }
  return clean_(enrichYC_(yc));
}

/** QLTN nghiệm thu: đóng phiếu, hoặc trả về DANG_XU_LY. */
function baoTriDong_(p, ctx) {
  var yc = Db.get('YEU_CAU_BAO_TRI', p.MaYC, 'phiếu bảo trì');
  assertToa_(ctx, phongToa_(yc.MaPhong));
  var to = p.DongY === false ? 'DANG_XU_LY' : 'DONG';
  Rules.br08(yc, to, ctx);
  var patch = { TrangThai: to };
  if (to === 'DONG' && !yc.ThoiDiemHoanThanh) patch.ThoiDiemHoanThanh = now_();
  if (to === 'DANG_XU_LY') { patch.ThoiDiemHoanThanh = ''; patch.KetQua = (yc.KetQua ? yc.KetQua + ' | ' : '') + 'QLTN trả lại: ' + (p.GhiChu || 'chưa đạt'); }
  else if (p.GhiChu) patch.KetQua = (yc.KetQua ? yc.KetQua + ' | ' : '') + 'Nghiệm thu: ' + p.GhiChu;
  Rules.br08Check(Object.assign({}, yc, patch));
  Db.update('YEU_CAU_BAO_TRI', yc, patch);
  if (to === 'DANG_XU_LY' && yc.MaKTV) thongBao_(yc.MaKTV, 'BAO_TRI', 'Phiếu ' + yc.MaYC + ' bị trả lại: ' + (p.GhiChu || ''), '#/baotri/' + yc.MaYC);
  return clean_(enrichYC_(yc));
}

function baoTriDetail_(p, ctx) {
  var yc = Db.get('YEU_CAU_BAO_TRI', p.id, 'phiếu bảo trì');
  if (isKhach_(ctx) && yc.MaKTBao !== ctx.user.id) throw bizErr('FORBIDDEN', 'Bạn không có quyền xem phiếu này');
  if (!isKhach_(ctx)) assertToa_(ctx, phongToa_(yc.MaPhong));
  return {
    yeuCau: clean_(enrichYC_(yc)),
    lichSu: clean_(Db.all('LICH_SU_TRANG_THAI').filter(function (l) { return l.Bang === 'YEU_CAU_BAO_TRI' && l.MaBanGhi === yc.MaYC; })
      .map(function (l) { return Object.assign({}, l, { TenNguoi: tenNV_(l.MaNguoiDung) || tenKT_(l.MaNguoiDung) || l.MaNguoiDung }); })),
    thietBi: yc.MaTB ? clean_(Db.find('THIET_BI', yc.MaTB)) : null,
    ktv: isKhach_(ctx) ? [] : Db.all('NHAN_VIEN').filter(function (n) { return n.VaiTro === 'KTV' && n.TrangThai === 'DANG_LAM' && (!n.MaToa || n.MaToa === phongToa_(yc.MaPhong)); })
      .map(function (n) { return { MaNV: n.MaNV, HoTen: n.HoTen, MaToa: n.MaToa }; })
  };
}

/* ---------- THÔNG BÁO ---------- */
function myTB_(ctx) {
  var u = ctx.user;
  return Db.all('THONG_BAO').filter(function (t) { return t.NguoiNhan === u.id || t.NguoiNhan === 'ROLE:' + u.vaiTro; });
}

function thongBaoList_(p, ctx) {
  var rows = myTB_(ctx);
  var unread = rows.filter(function (t) { return !t.DaDoc; }).length;
  var res = list_(rows, p, { sort: '-MaTB_TB', filters: { ChuaDoc: function (r, v) { return v ? !r.DaDoc : true; } } });
  res.meta.unread = unread;
  return res;
}

function thongBaoDoc_(p, ctx) {
  var ids = p.ids || (p.id ? [p.id] : null);
  var n = 0;
  myTB_(ctx).forEach(function (t) { if (!t.DaDoc && (!ids || ids.indexOf(t.MaTB_TB) >= 0 || ids.indexOf(String(t.MaTB_TB)) >= 0)) { Db.update('THONG_BAO', t, { DaDoc: true }); n++; } });
  return { read: n };
}

/* ---------- ĐƠN GIÁ (BR06) ---------- */
function donGiaDoiGia_(p, ctx) {
  var dv = Db.get('DICH_VU', p.MaDV, 'dịch vụ');
  var gia = int_(p.DonGia, -1);
  if (gia < 0) throw bizErr('VALIDATION', 'Đơn giá không hợp lệ');
  Rules.br06(ctx, dv.MaDV, p.NgayHieuLuc);
  var open = Db.all('DON_GIA').filter(function (d) { return d.MaDV === dv.MaDV && !d.NgayHetHieuLuc; });
  open.forEach(function (d) { Db.update('DON_GIA', d, { NgayHetHieuLuc: addDays_(p.NgayHieuLuc, -1) }); });
  var o = Db.insert('DON_GIA', { MaDonGia: Db.nextNum('DON_GIA'), MaDV: dv.MaDV, DonGia: gia, NgayHieuLuc: p.NgayHieuLuc, NgayHetHieuLuc: '', MaNVDuyet: ctx.user.id });
  return clean_(o);
}

/* ===== backend/Jobs.gs ===== */
/**
 * Jobs.gs – BR07: tác vụ định kỳ hằng ngày (time-driven trigger 6h sáng).
 *  - Hợp đồng còn 45/30/7 ngày: tạo THONG_BAO (không lặp), đánh dấu phòng SAP_TRONG.
 *  - Hóa đơn quá hạn: nhắc nợ (mốc 1 ngày và 15 ngày).
 */
var MOC_HET_HAN = [45, 30, 7];

function dailyJob() {
  Db.reset();
  Db._ctx = { user: { id: 'SYSTEM', vaiTro: 'SYSTEM' }, action: 'jobs.daily' };
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var r = runDaily_();
    Db.flush();
    return r;
  } finally {
    lock.releaseLock();
  }
}

function runDaily_() {
  var t = today_();
  var tb = Db.all('THONG_BAO');
  var sent = {};
  tb.forEach(function (x) { sent[x.Loai + '|' + x.LienKet + '|' + x.NguoiNhan + '|' + (String(x.NoiDung).match(/\[(.*?)\]/) || [])[1]] = true; });
  var send = function (nguoi, loai, moc, noiDung, link) {
    var key = loai + '|' + link + '|' + nguoi + '|' + moc;
    if (sent[key]) return 0;
    sent[key] = true;
    thongBao_(nguoi, loai, '[' + moc + '] ' + noiDung, link);
    return 1;
  };
  var out = { hetHan: 0, sapTrong: 0, noQuaHan: 0 };

  Db.all('HOP_DONG').forEach(function (h) {
    if (h.TrangThai !== 'HIEU_LUC' || hasRenewal_(h.MaHopDong)) return;
    var d = diffDays_(h.NgayKetThuc, t);
    if (d < 0 || d > 45) return;
    var moc = d <= 7 ? 7 : (d <= 30 ? 30 : 45);
    var phong = Db.find('PHONG', h.MaPhong);
    if (phong && phong.TrangThai === 'DA_THUE') { Db.update('PHONG', phong, { TrangThai: 'SAP_TRONG' }); out.sapTrong++; }
    var msg = 'HĐ ' + h.MaHopDong + ' (phòng ' + h.MaPhong + ', ' + tenKT_(h.MaKT) + ') còn ' + d + ' ngày, hết hạn ' + fmtDate_(h.NgayKetThuc);
    var link = '#/hopdong/' + h.MaHopDong;
    var recv = nvToa_(phong.MaToa, 'QLTN').concat(nvToa_(phong.MaToa, 'KD')).map(function (n) { return n.MaNV; }).concat(['ROLE:BGD']);
    recv.forEach(function (r) { out.hetHan += send(r, 'HD_SAP_HET_HAN', moc + ' ngày', msg, link); });
  });

  congNo_({}).forEach(function (c) {
    if (c.ConNo <= 0 || c.SoNgayQuaHan <= 0) return;
    var moc = c.SoNgayQuaHan > 15 ? 'quá hạn >15 ngày' : 'quá hạn';
    var msg = 'Hóa đơn ' + c.MaHoaDon + ' (phòng ' + c.MaPhong + ', ' + c.TenKT + ') còn nợ ' + fmtMoney_(c.ConNo) + ', quá hạn ' + c.SoNgayQuaHan + ' ngày';
    var link = '#/hoadon/' + c.MaHoaDon;
    var recv = ['ROLE:KT'].concat(nvToa_(c.MaToa, 'QLTN').map(function (n) { return n.MaNV; }));
    recv.forEach(function (r) { out.noQuaHan += send(r, 'NO_QUA_HAN', moc, msg, link); });
    out.noQuaHan += send(c.MaKT, 'NO_QUA_HAN', moc, 'Hóa đơn ' + c.MaHoaDon + ' kỳ ' + c.KyThang + ' còn nợ ' + fmtMoney_(c.ConNo) + ', đã quá hạn ' + c.SoNgayQuaHan + ' ngày', link);
  });
  return out;
}

/** Chạy 1 lần để cài trigger hằng ngày (6h sáng). */
function installTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (tr) { if (tr.getHandlerFunction() === 'dailyJob') ScriptApp.deleteTrigger(tr); });
  ScriptApp.newTrigger('dailyJob').timeBased().everyDays(1).atHour(6).inTimezone(TZ).create();
  return 'Đã cài trigger dailyJob 6h sáng hằng ngày';
}

/* ===== backend/Seed.gs ===== */
/**
 * Seed.gs – tạo sheet (setupSheets) và dữ liệu mẫu (seedDemo).
 * Dữ liệu sinh bằng PRNG cố định => GAS và mock API trên trình duyệt có cùng bộ dữ liệu.
 * Mật khẩu demo cho mọi tài khoản: 123456 (xem README).
 */
var DEMO_PASSWORD = '123456';

function setupSheets() {
  var props = PropertiesService.getScriptProperties();
  var ss = null;
  var id = props.getProperty('SHEET_ID');
  if (id) ss = SpreadsheetApp.openById(id);
  if (!ss) ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    ss = SpreadsheetApp.create('TroNest – CSDL demo ME4607');
    props.setProperty('SHEET_ID', ss.getId());
  }
  Db._ss = ss;
  Object.keys(SCHEMA).forEach(function (name) {
    var cols = SCHEMA[name];
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    sh.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold').setBackground('#013c75').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    var maxRows = Math.max(sh.getMaxRows(), 2);
    cols.forEach(function (c, i) {
      var rg = sh.getRange(2, i + 1, maxRows - 1, 1);
      if (isBoolCol_(c)) rg.setDataValidation(SpreadsheetApp.newDataValidation().requireCheckbox().build());
      else if (isNumCol_(c)) rg.setNumberFormat('#,##0');
      else rg.setNumberFormat('@');
      var en = ENUMS[name + '.' + c];
      if (en) rg.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(en, true).setAllowInvalid(false).build());
    });
  });
  var def = ss.getSheetByName('Sheet1') || ss.getSheetByName('Trang tính1');
  if (def && ss.getSheets().length > 1) ss.deleteSheet(def);
  return ss.getUrl ? ss.getUrl() : 'ok';
}

/**
 * CHẠY 1 LẦN trong trình soạn thảo Apps Script sau khi `clasp push`:
 * tạo Sheet + dữ liệu mẫu + trigger hằng ngày + chạy test. (Lần đầu Google sẽ hỏi cấp quyền.)
 */
function initAll() {
  var url = setupSheets();
  var seed = seedDemo();
  var trig = installTriggers();
  var t = runAllTests();
  var msg = 'Sheet: ' + url + '\n' + seed + '\n' + trig + '\nTest: ' + t.passed + '/' + t.total + ' đạt';
  Logger.log(msg);
  return msg;
}

function clearData_() {
  Object.keys(SCHEMA).forEach(function (name) {
    var sh = Db.sheet(name);
    var last = sh.getLastRow();
    if (last > 1) sh.getRange(2, 1, last - 1, SCHEMA[name].length).clearContent();
  });
  Db.bumpVersion();
}

function seedDemo() {
  setupSheets();
  Db.reset();
  clearData_();
  Db.reset();
  Db.silent = true;
  Db._ctx = { user: { id: 'SYSTEM', vaiTro: 'SYSTEM' }, action: 'seed' };
  try {
    seedData_();
    Db.flush();
  } finally {
    Db.silent = false;
  }
  // BR07 – chạy job để sinh cảnh báo + đánh dấu SAP_TRONG; rồi vài dòng nhật ký mẫu
  Db.reset();
  Db._ctx = { user: { id: 'SYSTEM', vaiTro: 'SYSTEM' }, action: 'jobs.daily' };
  runDaily_();
  seedLog_();
  Db.flush();
  return 'Seed xong: ' + Object.keys(SCHEMA).map(function (n) { return n + '=' + Db.all(n).length; }).join(', ');
}

var SEED_HO = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý'];
var SEED_DEM_NAM = ['Văn', 'Minh', 'Quốc', 'Gia', 'Đức', 'Hoàng', 'Thành', 'Anh'];
var SEED_DEM_NU = ['Thị', 'Ngọc', 'Thanh', 'Bảo', 'Thùy', 'Phương', 'Mai', 'Khánh'];
var SEED_TEN_NAM = ['An', 'Bình', 'Dũng', 'Hải', 'Hiếu', 'Hùng', 'Khang', 'Khánh', 'Long', 'Nam', 'Phong', 'Phúc', 'Quân', 'Sơn', 'Tâm', 'Trí', 'Tú', 'Đạt', 'Huy', 'Tuấn'];
var SEED_TEN_NU = ['Châu', 'Giang', 'Hà', 'Hương', 'Lan', 'Linh', 'Mai', 'Nga', 'Nhi', 'Quỳnh', 'Thảo', 'Trang', 'Vy', 'Yến', 'Hân', 'Ngân', 'My', 'Uyên'];

function seedData_() {
  var R = rng_(20261125);
  var T = today_();
  var kyNow = T.slice(0, 7);
  var KY = [addMonthsKy_(kyNow, -3), addMonthsKy_(kyNow, -2), addMonthsKy_(kyNow, -1)];
  var ins = function (t, o) { return Db.insert(t, o); };
  var hashOf = function () { return Auth.make(DEMO_PASSWORD); };

  /* --- Tòa nhà --- */
  var TOA = [
    { MaToa: 'A', TenToa: 'Tòa A – Quận 7', DiaChi: '28 Nguyễn Thị Thập, P. Tân Hưng', QuanHuyen: 'Quận 7', SoTang: 6, NgayVanHanh: '2019-03-01', tang: [4, 4, 4, 4, 4, 4], heSo: 1.1 },
    { MaToa: 'B', TenToa: 'Tòa B – Bình Thạnh', DiaChi: '112 Điện Biên Phủ, P.17', QuanHuyen: 'Bình Thạnh', SoTang: 5, NgayVanHanh: '2020-08-15', tang: [4, 4, 4, 4, 4], heSo: 1.05 },
    { MaToa: 'C', TenToa: 'Tòa C – Thủ Đức', DiaChi: '45 Võ Văn Ngân, P. Linh Chiểu', QuanHuyen: 'TP. Thủ Đức', SoTang: 6, NgayVanHanh: '2021-06-01', tang: [4, 4, 4, 4, 3, 3], heSo: 0.9 },
    { MaToa: 'D', TenToa: 'Tòa D – Tân Bình', DiaChi: '9 Cộng Hòa, P.4', QuanHuyen: 'Tân Bình', SoTang: 6, NgayVanHanh: '2022-01-10', tang: [3, 3, 3, 3, 3, 3], heSo: 1.0 }
  ];
  TOA.forEach(function (t) { ins('TOA_NHA', { MaToa: t.MaToa, TenToa: t.TenToa, DiaChi: t.DiaChi, QuanHuyen: t.QuanHuyen, SoTang: t.SoTang, NgayVanHanh: t.NgayVanHanh, TrangThai: 'HOAT_DONG' }); });

  /* --- Phòng + thiết bị --- */
  var LOAI = {
    PHONG_DON: { gia: 3500000, dt: 20, ng: 2, img: 'phong-don', mt: 'Phòng đơn có cửa sổ, WC riêng, nội thất cơ bản' },
    STUDIO: { gia: 5200000, dt: 28, ng: 2, img: 'studio', mt: 'Studio có bếp nhỏ, ban công, máy lạnh' },
    '1PN': { gia: 7500000, dt: 38, ng: 3, img: '1pn', mt: 'Căn 1 phòng ngủ, phòng khách riêng, bếp đầy đủ' },
    '2PN': { gia: 10500000, dt: 55, ng: 4, img: '2pn', mt: 'Căn 2 phòng ngủ, 2 WC, máy giặt riêng' }
  };
  var ORDER4 = ['PHONG_DON', 'STUDIO', '1PN', '2PN'], ORDER3 = ['PHONG_DON', 'STUDIO', '1PN'];
  var rooms = [], tbSeq = 0;
  TOA.forEach(function (t) {
    t.tang.forEach(function (n, fi) {
      var tang = fi + 1;
      for (var i = 1; i <= n; i++) {
        var loai = (n === 4 ? ORDER4 : ORDER3)[i - 1];
        if (n === 3 && tang === t.tang.length && i === 3) loai = '2PN';
        var L = LOAI[loai];
        var gia = Math.round((L.gia * t.heSo + tang * 50000) / 100000) * 100000;
        var so = String(tang * 100 + i);
        var p = ins('PHONG', {
          MaPhong: t.MaToa + '-' + so, MaToa: t.MaToa, SoPhong: so, Tang: tang, LoaiPhong: loai, DienTich: L.dt + R.int(-2, 3),
          GiaNiemYet: gia, SoNguoiToiDa: L.ng, TrangThai: 'TRONG', MoTa: L.mt, AnhUrl: 'assets/img/rooms/' + L.img + '.webp'
        });
        rooms.push(p);
        var tbs = [['DIEU_HOA', 'Điều hòa Daikin 1HP', 8500000], ['NUOC_NONG', 'Máy nước nóng Ariston 30L', 3200000]];
        if (loai !== 'PHONG_DON') tbs.push(['BEP', 'Bếp từ đôi', 4500000], ['TU_LANH', 'Tủ lạnh Panasonic 180L', 5600000]);
        if (loai === '2PN') tbs.push(['MAY_GIAT', 'Máy giặt LG 9kg', 7200000]);
        tbs.forEach(function (x) {
          tbSeq++;
          var lap = addDays_(t.NgayVanHanh, R.int(0, 200));
          ins('THIET_BI', {
            MaTB: 'TB' + pad_(tbSeq, 4), MaPhong: p.MaPhong, TenTB: x[1], LoaiTB: x[0], SoSerial: 'SN' + (100000 + R.int(0, 899999)),
            NgayLapDat: lap, GiaTri: x[2], ChuKyBaoDuong: x[0] === 'DIEU_HOA' ? 6 : 12, NgayBaoDuongCuoi: addDays_(T, -R.int(20, 240)), TinhTrang: 'TOT'
          });
        });
      }
    });
  });

  /* --- Nhân viên --- */
  var NV = [
    ['BGD', '', 'Trần Quốc Bảo', 'bgd'],
    ['QLTN', 'A', 'Nguyễn Minh Tâm', 'qltn.a'], ['QLTN', 'B', 'Lê Thị Hồng Nhung', 'qltn.b'], ['QLTN', 'C', 'Phạm Đức Thịnh', 'qltn.c'], ['QLTN', 'D', 'Võ Thanh Hà', 'qltn.d'],
    ['KD', 'A', 'Đặng Ngọc Ánh', 'kd1'], ['KD', 'B', 'Bùi Gia Huy', 'kd2'], ['KD', 'C', 'Hồ Thị Kim Ngân', 'kd3'], ['KD', 'D', 'Ngô Hoàng Phúc', 'kd4'],
    ['KT', '', 'Dương Thị Thu Trang', 'ketoan'], ['KT', '', 'Lý Minh Khoa', 'kt2'], ['KT', '', 'Huỳnh Bảo Châu', 'kt3'],
    ['KTV', 'A', 'Phan Văn Lực', 'ktv1'], ['KTV', 'A', 'Trần Công Danh', 'ktv2'], ['KTV', 'B', 'Lê Văn Mạnh', 'ktv3'],
    ['KTV', 'C', 'Nguyễn Hữu Tài', 'ktv4'], ['KTV', 'C', 'Vũ Đình Khôi', 'ktv5'], ['KTV', 'D', 'Đỗ Quang Vinh', 'ktv6'],
    ['KD', 'A', 'Châu Mỹ Linh', 'kd5']
  ];
  NV.forEach(function (n, i) {
    ins('NHAN_VIEN', {
      MaNV: 'NV' + pad_(i + 1, 3), HoTen: n[2], VaiTro: n[0], MaToa: n[1], SoDienThoai: '09' + (10000000 + R.int(0, 89999999)),
      Email: n[3].replace('.', '') + '@tronest.vn', TenDangNhap: n[3], MatKhauHash: hashOf(), TrangThai: i === NV.length - 1 ? 'NGHI_VIEC' : 'DANG_LAM'
    });
  });
  var nvBy = function (role, toa) { return Db.all('NHAN_VIEN').filter(function (n) { return n.VaiTro === role && (!toa || n.MaToa === toa) && n.TrangThai === 'DANG_LAM'; }); };

  /* --- Khách thuê (70 chủ HĐ + 4 khách cũ + 4 người ở cùng) --- */
  var khach = [];
  var NN = [['Kim Min-jun', 'Hàn Quốc', 'NAM'], ['Sato Yuki', 'Nhật Bản', 'NU'], ['Daniel Carter', 'Hoa Kỳ', 'NAM']];
  for (var k = 1; k <= 78; k++) {
    var nu = R() < 0.48, ten, qt = 'Việt Nam', gt = nu ? 'NU' : 'NAM', loaiGT = 'CCCD';
    if (k === 23 || k === 47 || k === 61) {
      var f = NN[k === 23 ? 0 : (k === 47 ? 1 : 2)]; ten = f[0]; qt = f[1]; gt = f[2]; loaiGT = 'HO_CHIEU';
    } else {
      ten = R.pick(SEED_HO) + ' ' + R.pick(nu ? SEED_DEM_NU : SEED_DEM_NAM) + ' ' + R.pick(nu ? SEED_TEN_NU : SEED_TEN_NAM);
    }
    var tinh = R.pick(['Đồng Nai', 'Bình Dương', 'Long An', 'Tiền Giang', 'Cần Thơ', 'Đắk Lắk', 'Quảng Ngãi', 'Nghệ An', 'Hà Nội', 'Bình Định', 'Khánh Hòa', 'TP. Hồ Chí Minh']);
    khach.push(ins('KHACH_THUE', {
      MaKT: 'KH' + pad_(k, 4), HoTen: ten, NgaySinh: (1975 + R.int(0, 28)) + '-' + pad_(R.int(1, 12)) + '-' + pad_(R.int(1, 28)), GioiTinh: gt,
      LoaiGiayTo: loaiGT, SoGiayTo: loaiGT === 'CCCD' ? '0' + (79000000000 + R.int(0, 999999999)) : (qt === 'Hàn Quốc' ? 'M' : 'TZ') + (1000000 + R.int(0, 8999999)),
      QuocTich: qt, SoDienThoai: '0' + R.pick(['90', '93', '97', '98', '91', '88', '35', '70']) + (1000000 + R.int(0, 8999999)),
      Email: fold_(ten).replace(/[^a-z]/g, '').slice(0, 12) + k + '@gmail.com', DiaChiThuongTru: R.pick(['Phường 1', 'Xã Tân Phú', 'Phường 3', 'Thị trấn Long Thành', 'Phường Hòa Thuận']) + ', ' + tinh,
      TenDangNhap: k <= 70 ? 'khach' + pad_(k, 2) : '', MatKhauHash: k <= 70 ? hashOf() : ''
    }));
  }

  /* --- Dịch vụ & đơn giá (1 lần đổi giá điện để demo BR06) --- */
  var DV = [
    ['DV01', 'Tiền phòng', 'TIEN_PHONG', 'tháng'], ['DV02', 'Điện', 'THEO_CHI_SO', 'kWh'], ['DV03', 'Nước', 'THEO_CHI_SO', 'm³'],
    ['DV04', 'Internet', 'CO_DINH', 'phòng/tháng'], ['DV05', 'Rác', 'CO_DINH', 'phòng/tháng'], ['DV06', 'Giữ xe', 'CO_DINH', 'xe/tháng'],
    ['DV07', 'Vệ sinh chung', 'CO_DINH', 'phòng/tháng'], ['DV08', 'Phí phát sinh', 'PHAT_SINH', 'lần'], ['DV09', 'Giảm trừ', 'GIAM_TRU', 'lần']
  ];
  DV.forEach(function (d) { ins('DICH_VU', { MaDV: d[0], TenDV: d[1], LoaiDV: d[2], DonViTinh: d[3], DangApDung: true }); });
  var kyDoiGia = KY[1];                         // giá điện mới áp dụng từ kỳ giữa
  var ngayDoi = monthStart_(kyDoiGia);
  var DG = [
    ['DV02', 3300, '2025-01-01', addDays_(ngayDoi, -1)], ['DV02', 3500, ngayDoi, ''], ['DV03', 18000, '2025-01-01', ''],
    ['DV04', 150000, '2025-01-01', ''], ['DV05', 30000, '2025-01-01', ''], ['DV06', 120000, '2025-01-01', ''], ['DV07', 50000, '2025-01-01', '']
  ];
  DG.forEach(function (d, i) { ins('DON_GIA', { MaDonGia: i + 1, MaDV: d[0], DonGia: d[1], NgayHieuLuc: d[2], NgayHetHieuLuc: d[3], MaNVDuyet: 'NV001' }); });

  /* --- Phân bổ phòng --- */
  var order = R.shuffle(rooms);
  var dangSua = order.slice(0, 3), hl = order.slice(3, 69), ctl = order.slice(69, 71), cbg = order[71], dth = order[72];
  dangSua.forEach(function (p) { p.TrangThai = 'DANG_SUA'; });
  var hdRows = [];
  var expDays = [5, 12, 25, 29, 40, 44];
  var hanTT = [5, 10, 10, 15, 20, 28, 5, 10];
  hl.forEach(function (p, i) {
    var end = i < expDays.length ? addDays_(T, expDays[i]) : addDays_(T, R.int(60, 420));
    var years = addMonths_(addDays_(end, 1), -12) <= addDays_(T, -95) ? 1 : 2;
    var start = addMonths_(addDays_(end, 1), -12 * years);
    hdRows.push({ p: p, kt: khach[i], st: 'HIEU_LUC', bd: start, kt2: end });
    p.TrangThai = 'DA_THUE';
  });
  ctl.forEach(function (p, i) {
    var end = addDays_(T, 30 + i * 40), start = addMonths_(addDays_(end, 1), -12);
    hdRows.push({ p: p, kt: khach[66 + i], st: 'CHO_THANH_LY', bd: start, kt2: end, tra: addDays_(T, i === 0 ? 3 : 6) });
    p.TrangThai = 'SAP_TRONG';
  });
  hdRows.push({ p: cbg, kt: khach[68], st: 'CHO_BAN_GIAO', bd: addDays_(T, 5), kt2: addDays_(addMonths_(addDays_(T, 5), 12), -1), ky: addDays_(T, -3) });
  hdRows.push({ p: dth, kt: khach[69], st: 'DU_THAO', bd: addDays_(T, 10), kt2: addDays_(addMonths_(addDays_(T, 10), 6), -1), ky: T });
  // 4 hợp đồng cũ đã thanh lý (trước HĐ hiện tại của phòng)
  [hl[10], hl[20], hl[30], hl[40]].forEach(function (p, i) {
    var cur = hdRows.filter(function (x) { return x.p === p; })[0];
    var end = addDays_(cur.bd, -R.int(5, 20)), start = addMonths_(addDays_(end, 1), -12);
    hdRows.push({ p: p, kt: khach[70 + i], st: 'DA_THANH_LY', bd: start, kt2: end, tra: end });
  });
  // 2 hợp đồng đã hủy
  [order[75], order[76]].forEach(function (p, i) {
    hdRows.push({ p: p, kt: khach[72 + i], st: 'HUY', bd: addDays_(T, -40 + i * 7), kt2: addDays_(addMonths_(addDays_(T, -40 + i * 7), 12), -1), ky: addDays_(T, -48 + i * 7) });
  });
  hdRows.forEach(function (x, i) {
    x.ky = x.ky || addDays_(x.bd, -R.int(3, 10));
    x.gia = Math.max(x.p.GiaNiemYet - R.pick([0, 0, 100000, 200000]), 1000000);
    x.coc = x.gia * (R() < 0.3 ? 2 : 1);
    x.han = hanTT[i % hanTT.length];
  });
  hdRows.sort(function (a, b) { return a.ky < b.ky ? -1 : (a.ky > b.ky ? 1 : 0); });
  var seqYear = {};
  hdRows.forEach(function (x) {
    var y = x.ky.slice(0, 4);
    seqYear[y] = (seqYear[y] || 0) + 1;
    x.ma = 'HD-' + y + '-' + pad_(seqYear[y], 4);
    var kd = nvBy('KD', x.p.MaToa)[0] || nvBy('KD')[0];
    x.o = ins('HOP_DONG', {
      MaHopDong: x.ma, MaPhong: x.p.MaPhong, MaKT: x.kt.MaKT, MaNVLap: kd.MaNV, MaHopDongGoc: '', NgayKy: x.ky, NgayBatDau: x.bd,
      NgayKetThuc: x.kt2, GiaThue: x.gia, TienCoc: x.coc, NgayHanTT: x.han, TrangThai: x.st, NgayTraPhong: x.tra || '',
      GhiChu: x.st === 'HUY' ? 'Khách đổi ý trước khi bàn giao' : (x.st === 'CHO_THANH_LY' ? 'Khách báo trả phòng trước hạn' : '')
    });
  });
  rooms.forEach(function (p) { Db.update('PHONG', p, { TrangThai: p.TrangThai }); });

  // người ở cùng: 4 khách cuối ở ghép 2PN đang hiệu lực
  var hl2 = hdRows.filter(function (x) { return x.st === 'HIEU_LUC' && x.p.LoaiPhong !== 'PHONG_DON'; });
  [74, 75, 76, 77].forEach(function (ki, i) {
    var x = hl2[i * 3];
    ins('NGUOI_O_CUNG', { MaHopDong: x.ma, MaKT: khach[ki].MaKT, QuanHe: R.pick(['Vợ/chồng', 'Anh/chị/em', 'Bạn cùng phòng']), NgayVao: x.bd, NgayRa: '' });
  });

  /* --- Phiếu thu cọc --- */
  var ptSeq = {}, ptCode = function (ngay) { var y = ngay.slice(0, 4); ptSeq[y] = (ptSeq[y] || 0) + 1; return 'PT-' + y + '-' + pad_(ptSeq[y], 5); };
  var ktNV = nvBy('KT');
  var ctSeq = 100000;
  var chungTu = function () { ctSeq += R.int(1, 97); return 'FT' + T.slice(2, 4) + ctSeq; };
  var ptRows = [];
  hdRows.forEach(function (x) {
    if (x.st === 'DU_THAO') return;
    ptRows.push({ MaHoaDon: '', MaHopDong: x.ma, LoaiPhieu: 'THU_COC', SoTien: x.coc, NgayThu: x.ky, PhuongThuc: 'CHUYEN_KHOAN', SoChungTu: chungTu(), MaNVThu: ktNV[0].MaNV, GhiChu: 'Thu tiền cọc' });
    if (x.st === 'HUY') ptRows.push({ MaHoaDon: '', MaHopDong: x.ma, LoaiPhieu: 'HOAN_COC', SoTien: x.coc, NgayThu: addDays_(x.ky, 4), PhuongThuc: 'CHUYEN_KHOAN', SoChungTu: chungTu(), MaNVThu: ktNV[0].MaNV, GhiChu: 'Hoàn cọc do hủy hợp đồng' });
  });

  /* --- Chỉ số điện nước 3 kỳ (tất cả phòng) --- */
  var csSeq = 0;
  var dien0 = {}, nuoc0 = {};
  var occupied = function (p, ky) {
    return hdRows.some(function (x) { return x.p === p && (x.st === 'HIEU_LUC' || x.st === 'CHO_THANH_LY') && x.bd <= monthEnd_(ky) && x.kt2 >= monthStart_(ky); });
  };
  var baseD = { PHONG_DON: 110, STUDIO: 150, '1PN': 190, '2PN': 260 }, baseN = { PHONG_DON: 4, STUDIO: 5, '1PN': 7, '2PN': 10 };
  var replaceRoom = rooms[7].MaPhong;           // 1 phòng thay công tơ điện ở kỳ giữa
  var csRows = {};
  rooms.forEach(function (p) {
    dien0[p.MaPhong] = R.int(1200, 9800); nuoc0[p.MaPhong] = R.int(150, 950);
    KY.forEach(function (ky, ki) {
      var occ = occupied(p, ky);
      var qd = occ ? Math.round(baseD[p.LoaiPhong] * (0.8 + R() * 0.45)) : R.int(0, 3);
      var qn = occ ? Math.round(baseN[p.LoaiPhong] * (0.75 + R() * 0.5)) : 0;
      var dauD = dien0[p.MaPhong], cuoiD = dauD + qd, thay = false;
      if (p.MaPhong === replaceRoom && ki === 1) { thay = true; cuoiD = qd; }
      [['DV02', dauD, cuoiD, thay], ['DV03', nuoc0[p.MaPhong], nuoc0[p.MaPhong] + qn, false]].forEach(function (c) {
        csSeq++;
        var o = ins('CHI_SO_DIEN_NUOC', {
          MaChiSo: csSeq, MaPhong: p.MaPhong, MaDV: c[0], KyThang: ky, ChiSoDau: c[1], ChiSoCuoi: c[2], LaThayCongTo: c[3],
          NgayGhi: monthEnd_(ky) < T ? monthEnd_(ky) : T, MaNVGhi: (nvBy('QLTN', p.MaToa)[0] || {}).MaNV || 'NV001', MaHoaDon: '', TrangThai: 'DA_XAC_NHAN'
        });
        csRows[p.MaPhong + '|' + c[0] + '|' + ky] = o;
      });
      dien0[p.MaPhong] = cuoiD; nuoc0[p.MaPhong] += qn;
    });
  });

  /* --- Hóa đơn 3 kỳ + thanh toán (đủ trạng thái) --- */
  var price = function (dv, ky) { return donGiaAt_(dv, monthEnd_(ky)); };
  var hdnSeq = {};
  var hdnCode = function (ky) { hdnSeq[ky] = (hdnSeq[ky] || 0) + 1; return 'HDN-' + ky + '-' + pad_(hdnSeq[ky], 4); };
  var payPlan = [[0.92, 0.04], [0.85, 0.07], [0.55, 0.13]];   // [tỷ lệ trả đủ, tỷ lệ trả một phần] theo kỳ
  var hdThang = [];
  var fixed = ['DV04', 'DV05', 'DV06', 'DV07'];
  KY.forEach(function (ky, ki) {
    var me = monthEnd_(ky), lap = addDays_(me, 1), ph = addDays_(me, 2);
    TOA.forEach(function (t) {
      var pick = {};
      hdRows.forEach(function (x) {
        if ((x.st !== 'HIEU_LUC' && x.st !== 'CHO_THANH_LY') || x.p.MaToa !== t.MaToa) return;
        if (x.bd > me || x.kt2 < monthStart_(ky)) return;
        if (!pick[x.p.MaPhong] || x.bd > pick[x.p.MaPhong].bd) pick[x.p.MaPhong] = x;
      });
      Object.keys(pick).sort().forEach(function (mp) {
        var x = pick[mp], ma = hdnCode(ky);
        var cd = csRows[mp + '|DV02|' + ky], cn = csRows[mp + '|DV03|' + ky];
        var lines = [lineDV_(ma, 1, 'DV01', 'Tiền phòng tháng ' + ky.slice(5) + '/' + ky.slice(0, 4), 1, x.gia),
          lineDV_(ma, 2, 'DV02', 'Điện: ' + cd.ChiSoDau + ' → ' + cd.ChiSoCuoi + (cd.LaThayCongTo ? ' (thay công tơ)' : ''), tieuThu_(cd), price('DV02', ky)),
          lineDV_(ma, 3, 'DV03', 'Nước: ' + cn.ChiSoDau + ' → ' + cn.ChiSoCuoi, tieuThu_(cn), price('DV03', ky))];
        fixed.forEach(function (dv) { lines.push(lineDV_(ma, lines.length + 1, dv, (Db.find('DICH_VU', dv) || {}).TenDV, 1, price(dv, ky))); });
        var tong = sum_(lines, function (l) { return l.ThanhTien; });
        var han = hanTT_(ky, x.han, lap);
        var r = R(), plan = payPlan[ki], st, paid = 0;
        if (ki === 0 && mp === hl[0].MaPhong) r = 0.99;          // đảm bảo có nợ quá hạn lâu
        if (r < plan[0]) { st = 'DA_THANH_TOAN'; paid = tong; }
        else if (r < plan[0] + plan[1]) { st = 'TT_MOT_PHAN'; paid = Math.round(tong * R.pick([0.4, 0.5, 0.6]) / 1000) * 1000; }
        else st = 'DA_PHAT_HANH';
        ins('HOA_DON', { MaHoaDon: ma, MaHopDong: x.ma, KyThang: ky, LoaiHoaDon: 'THANG', MaHoaDonGoc: '', NgayLap: lap, NgayPhatHanh: ph, HanThanhToan: han, TongTien: tong, TrangThai: st, MaNVLap: ktNV[0].MaNV });
        lines.forEach(function (l) { ins('CHI_TIET_HOA_DON', l); });
        cd.MaHoaDon = ma; cn.MaHoaDon = ma;
        hdThang.push({ ma: ma, x: x, ky: ky, tong: tong, st: st });
        if (paid > 0) {
          var ngay1 = addDays_(ph, R.int(1, Math.max(diffDays_(han, ph) + 4, 2)));
          if (ngay1 > T) ngay1 = T;
          var ck = R() < 0.7;
          ptRows.push({ MaHoaDon: ma, MaHopDong: '', LoaiPhieu: 'THU_HOA_DON', SoTien: paid, NgayThu: ngay1, PhuongThuc: ck ? 'CHUYEN_KHOAN' : 'TIEN_MAT', SoChungTu: ck ? chungTu() : '', MaNVThu: R.pick(ktNV).MaNV, GhiChu: st === 'TT_MOT_PHAN' ? 'Khách trả trước một phần' : '' });
        }
      });
    });
  });
  // Hóa đơn điều chỉnh (giảm 150.000đ) cho 1 hóa đơn kỳ giữa đã thanh toán
  var goc = hdThang.filter(function (h) { return h.ky === KY[1] && h.st === 'DA_THANH_TOAN'; })[2];
  if (goc) {
    var maDC = hdnCode(KY[1]), ngDC = addDays_(monthEnd_(KY[1]), 12);
    ins('HOA_DON', { MaHoaDon: maDC, MaHopDong: goc.x.ma, KyThang: KY[1], LoaiHoaDon: 'DIEU_CHINH', MaHoaDonGoc: goc.ma, NgayLap: ngDC, NgayPhatHanh: ngDC, HanThanhToan: addDays_(ngDC, 7), TongTien: -150000, TrangThai: 'DA_THANH_TOAN', MaNVLap: ktNV[0].MaNV });
    ins('CHI_TIET_HOA_DON', lineDV_(maDC, 1, 'DV09', 'Giảm trừ tiền điện do ghi sai chỉ số (điều chỉnh ' + goc.ma + ')', 1, -150000));
  }
  // Hóa đơn thanh lý cho 4 HĐ cũ + quyết toán cọc
  hdRows.filter(function (x) { return x.st === 'DA_THANH_LY'; }).forEach(function (x) {
    var ky = x.tra.slice(0, 7), ma = hdnCode(ky), ng = addDays_(x.tra, 1);
    var lines = [lineDV_(ma, 1, 'DV02', 'Điện chốt khi trả phòng', R.int(40, 120), 3300), lineDV_(ma, 2, 'DV03', 'Nước chốt khi trả phòng', R.int(2, 6), 18000),
      lineDV_(ma, 3, 'DV08', 'Phí vệ sinh trả phòng', 1, 200000)];
    var sub = sum_(lines, function (l) { return l.ThanhTien; });
    lines.push(lineDV_(ma, 4, 'DV09', 'Cấn trừ tiền cọc (đã cọc ' + fmtMoney_(x.coc) + ')', 1, -sub));
    ins('HOA_DON', { MaHoaDon: ma, MaHopDong: x.ma, KyThang: ky, LoaiHoaDon: 'THANH_LY', MaHoaDonGoc: '', NgayLap: ng, NgayPhatHanh: ng, HanThanhToan: addDays_(ng, 3), TongTien: 0, TrangThai: 'DA_THANH_TOAN', MaNVLap: ktNV[0].MaNV });
    lines.forEach(function (l) { ins('CHI_TIET_HOA_DON', l); });
    ptRows.push({ MaHoaDon: '', MaHopDong: x.ma, LoaiPhieu: 'CAN_TRU_COC', SoTien: sub, NgayThu: ng, PhuongThuc: 'TIEN_MAT', SoChungTu: '', MaNVThu: ktNV[0].MaNV, GhiChu: 'Cấn trừ cọc vào ' + ma });
    ptRows.push({ MaHoaDon: '', MaHopDong: x.ma, LoaiPhieu: 'HOAN_COC', SoTien: x.coc - sub, NgayThu: addDays_(ng, 1), PhuongThuc: 'CHUYEN_KHOAN', SoChungTu: chungTu(), MaNVThu: ktNV[0].MaNV, GhiChu: 'Hoàn cọc khi thanh lý' });
  });
  // Hóa đơn đã hủy (lập nhầm) để có đủ trạng thái
  var huyX = hdThang[5];
  var maHuy = hdnCode(KY[2]);
  ins('HOA_DON', { MaHoaDon: maHuy, MaHopDong: huyX.x.ma, KyThang: KY[2], LoaiHoaDon: 'THANG', MaHoaDonGoc: '', NgayLap: addDays_(monthEnd_(KY[2]), 1), NgayPhatHanh: '', HanThanhToan: '', TongTien: huyX.tong, TrangThai: 'HUY', MaNVLap: ktNV[0].MaNV });
  ins('CHI_TIET_HOA_DON', lineDV_(maHuy, 1, 'DV01', 'Lập nhầm – trùng kỳ', 1, huyX.tong));

  ptRows.sort(function (a, b) { return a.NgayThu < b.NgayThu ? -1 : (a.NgayThu > b.NgayThu ? 1 : 0); });
  ptRows.forEach(function (p) { p.MaPhieuThu = ptCode(p.NgayThu); ins('PHIEU_THU', p); });

  /* --- Yêu cầu bảo trì (25 phiếu, đủ trạng thái) --- */
  var MOTA = {
    DIEN: ['Ổ cắm khu bếp bị chập, có mùi khét', 'Đèn phòng ngủ chập chờn', 'CB tổng hay nhảy khi bật máy lạnh', 'Công tắc đèn WC bị lỏng'],
    NUOC: ['Vòi sen rò rỉ nước liên tục', 'Bồn cầu xả yếu', 'Nước chảy yếu ở bồn rửa', 'Ống thoát sàn bị nghẹt'],
    THIET_BI: ['Điều hòa không lạnh, chảy nước', 'Máy nước nóng không lên nước nóng', 'Tủ lạnh kêu to, không lạnh đều', 'Máy giặt báo lỗi E3'],
    KHAC: ['Khóa cửa chính bị kẹt', 'Cửa sổ không đóng kín, mưa tạt', 'Tường bị thấm ố góc trần', 'Rèm cửa bị rơi thanh treo']
  };
  var KQ = ['Đã thay linh kiện, kiểm tra hoạt động bình thường', 'Đã vệ sinh, siết lại đầu nối', 'Đã thay mới thiết bị hỏng', 'Đã xử lý chống thấm tạm thời'];
  var plan = ['MOI', 'MOI', 'MOI', 'MOI', 'MOI', 'DA_NHAN', 'DA_NHAN', 'DA_NHAN', 'DA_NHAN', 'DANG_XU_LY', 'DANG_XU_LY', 'DANG_XU_LY', 'DANG_XU_LY', 'DANG_XU_LY',
    'HOAN_THANH', 'HOAN_THANH', 'HOAN_THANH', 'HOAN_THANH', 'DONG', 'DONG', 'DONG', 'DONG', 'DONG', 'DONG', 'DONG'];
  var occRows = hdRows.filter(function (x) { return x.st === 'HIEU_LUC'; });
  var nowMs = dtMs_(now_());
  var ycSeq = 0, ycList = [];
  plan.forEach(function (st, i) {
    var x = i === 0 ? occRows.filter(function (o) { return o.kt.MaKT === 'KH0001'; })[0] || occRows[0] : occRows[(i * 7 + 3) % occRows.length];
    var loai = i === 21 || i === 22 ? 'THIET_BI' : R.pick(['DIEN', 'NUOC', 'THIET_BI', 'KHAC']);
    var muc = i % 9 === 0 ? 'KHAN_CAP' : R.pick(['THAP', 'TRUNG_BINH', 'TRUNG_BINH', 'CAO']);
    var open = YC_OPEN.indexOf(st) >= 0;
    var ageH = open ? R.int(1, 70) : R.int(80, 700);
    var tao = msDt_(nowMs - ageH * 3600000);
    var tbs = Db.all('THIET_BI').filter(function (t) { return t.MaPhong === x.p.MaPhong; });
    var tb = loai === 'THIET_BI' ? tbs[R.int(0, tbs.length - 1)] : null;
    var ktv = (nvBy('KTV', x.p.MaToa)[0] || nvBy('KTV')[0]).MaNV;
    var bd = i === 21 || i === 22;
    var o = {
      MaYC: 'YC-' + tao.slice(0, 4) + '-' + pad_(++ycSeq, 4), MaPhong: x.p.MaPhong, MaTB: tb ? tb.MaTB : '', MaKTBao: bd ? '' : (R() < 0.75 || i === 0 ? x.kt.MaKT : ''),
      MaNVTao: '', LoaiSuCo: loai, MoTa: bd ? 'Bảo dưỡng định kỳ điều hòa 6 tháng' : R.pick(MOTA[loai]), MucUuTien: bd ? 'THAP' : muc, ThoiDiemTao: tao,
      HanXuLy: msDt_(dtMs_(tao) + SLA_GIO[bd ? 'THAP' : muc] * 3600000), MaKTV: st === 'MOI' ? '' : ktv, TrangThai: st,
      ThoiDiemHoanThanh: st === 'HOAN_THANH' || st === 'DONG' ? msDt_(dtMs_(tao) + R.int(3, 40) * 3600000) : '',
      ChiPhi: st === 'HOAN_THANH' || st === 'DONG' ? R.pick([0, 150000, 250000, 450000, 850000]) : (st === 'DANG_XU_LY' ? R.pick([0, 200000]) : 0),
      KetQua: st === 'HOAN_THANH' || st === 'DONG' ? R.pick(KQ) : (st === 'DANG_XU_LY' ? 'Đang chờ linh kiện thay thế' : ''), MaYCTrung: '', LaBaoDuong: bd
    };
    if (!o.MaKTBao && !bd) o.MaNVTao = (nvBy('QLTN', x.p.MaToa)[0] || {}).MaNV || 'NV001';
    if (bd) { o.MaNVTao = (nvBy('QLTN', x.p.MaToa)[0] || {}).MaNV; o.MaTB = (tbs.filter(function (t) { return t.LoaiTB === 'DIEU_HOA'; })[0] || {}).MaTB || ''; o.LoaiSuCo = 'THIET_BI'; }
    if (open && o.MaTB) { var tbo = Db.find('THIET_BI', o.MaTB); if (tbo) tbo.TinhTrang = R() < 0.3 ? 'HONG' : 'CAN_SUA'; }
    ycList.push(ins('YEU_CAU_BAO_TRI', o));
  });
  // 1 phiếu mới trùng với phiếu đang xử lý
  var src = ycList[10];
  ins('YEU_CAU_BAO_TRI', Object.assign(clean_(src), {
    MaYC: 'YC-' + now_().slice(0, 4) + '-' + pad_(++ycSeq, 4), ThoiDiemTao: msDt_(nowMs - 2 * 3600000), HanXuLy: msDt_(nowMs + 46 * 3600000),
    MaKTV: '', TrangThai: 'MOI', ThoiDiemHoanThanh: '', ChiPhi: 0, KetQua: '', MaYCTrung: src.MaYC, MoTa: src.MoTa + ' (khách báo lại)'
  }));
}

/** Một ít nhật ký thao tác mẫu (seed ghi im lặng). */
function seedLog_() {
  var hd = Db.all('HOP_DONG').filter(function (h) { return h.TrangThai === 'HIEU_LUC'; }).slice(-4);
  var pt = Db.all('PHIEU_THU').slice(-5);
  var nowMs = dtMs_(now_()), i = 0;
  var add = function (who, act, bang, id, nd) {
    Db.insert('NHAT_KY_THAO_TAC', { MaNK: Db.nextNum('NHAT_KY_THAO_TAC'), ThoiDiem: msDt_(nowMs - (40 - i++) * 3 * 3600000), MaNguoiDung: who, HanhDong: act, Bang: bang, MaBanGhi: id, NoiDung: nd });
  };
  add('NV001', 'seed · THEM', 'TOA_NHA', '*', 'Khởi tạo dữ liệu mẫu 4 tòa, 84 phòng');
  add('NV001', 'dongia.doiGia · THEM', 'DON_GIA', '2', 'Đổi giá điện 3.300 → 3.500 đ/kWh');
  hd.forEach(function (h) { add('NV006', 'hopdong.create · THEM', 'HOP_DONG', h.MaHopDong, 'Thêm mới'); add('NV002', 'hopdong.banGiao · SUA', 'HOP_DONG', h.MaHopDong, 'Cập nhật {"TrangThai":"HIEU_LUC"}'); });
  pt.forEach(function (p) { add(p.MaNVThu, 'phieuthu.create · THEM', 'PHIEU_THU', p.MaPhieuThu, 'Thêm mới ' + fmtMoney_(p.SoTien)); });
  add('NV010', 'hoadon.phatHanh · SUA', 'HOA_DON', '*', 'Phát hành hóa đơn kỳ ' + addMonthsKy_(today_().slice(0, 7), -1));
}

/* ===== backend/Tests.gs ===== */
/**
 * Tests.gs – kiểm thử nhanh quy tắc nghiệp vụ. Chạy runAllTests() trong trình soạn thảo GAS
 * (hoặc `npm run test:backend` trên máy – dùng cùng mã nguồn qua shim).
 * Chạy ở chế độ Db.dryRun: quy tắc được kiểm đủ nhưng KHÔNG ghi gì xuống Sheet.
 */
function runAllTests() {
  var results = [];
  Db.reset();
  Db.dryRun = true;
  var ctxOf = function (role, toa) {
    var u = Db.all('NHAN_VIEN').filter(function (n) { return n.VaiTro === role && (!toa || n.MaToa === toa) && n.TrangThai === 'DANG_LAM'; })[0];
    var c = { action: 'test.' + role, user: { id: u.MaNV, vaiTro: role, maToa: u.MaToa, ten: u.HoTen } };
    Db._ctx = c;
    return c;
  };
  var expectErr = function (name, code, fn) {
    try { fn(); results.push({ name: name, pass: false, detail: 'Không bị chặn (mong đợi ' + code + ')' }); }
    catch (e) { results.push({ name: name, pass: e.code === code, detail: (e.code || 'ERR') + ': ' + e.message }); }
  };
  var expectOk = function (name, fn, check) {
    try {
      var r = fn(), ok = check ? !!check(r) : true;
      results.push({ name: name, pass: ok, detail: ok ? 'OK' : 'Kết quả sai: ' + JSON.stringify(r).slice(0, 200) });
    } catch (e) { results.push({ name: name, pass: false, detail: (e.code || 'ERR') + ': ' + e.message }); }
  };
  try {
    /* BR01 */
    var kd = ctxOf('KD');
    var h = Db.all('HOP_DONG').filter(function (x) { return x.TrangThai === 'HIEU_LUC' && !hasRenewal_(x.MaHopDong); })[0];
    var khMoi = Db.all('KHACH_THUE')[Db.all('KHACH_THUE').length - 1].MaKT;
    expectErr('BR01 – hợp đồng chồng lấn bị chặn', 'BR01_OVERLAP', function () {
      hdCreate_({ MaPhong: h.MaPhong, MaKT: khMoi, NgayBatDau: addDays_(h.NgayBatDau, 10), NgayKetThuc: addDays_(h.NgayKetThuc, 30), GiaThue: 5000000, TienCoc: 5000000, NgayHanTT: 5 }, kd);
    });
    expectOk('BR01 – hợp đồng nối tiếp (không chồng lấn) được tạo', function () {
      return hdCreate_({ MaPhong: h.MaPhong, MaKT: khMoi, NgayBatDau: addDays_(h.NgayKetThuc, 1), NgayKetThuc: addDays_(h.NgayKetThuc, 180), GiaThue: 5000000, TienCoc: 0, NgayHanTT: 5 }, kd);
    }, function (r) { return r.TrangThai === 'DU_THAO'; });

    /* BR02 */
    var trong = Db.all('PHONG').filter(function (p) { return p.TrangThai === 'TRONG' && !roomHD_()[p.MaPhong]; })[0];
    expectErr('BR02 – ngày hạn thanh toán ngoài 1–28 bị chặn', 'BR02_HAN_TT', function () {
      hdCreate_({ MaPhong: trong.MaPhong, MaKT: khMoi, NgayBatDau: today_(), NgayKetThuc: addDays_(today_(), 365), GiaThue: 5000000, TienCoc: 0, NgayHanTT: 30 }, kd);
    });
    expectErr('BR02 – giá thuê = 0 bị chặn', 'BR02_GIA', function () {
      hdCreate_({ MaPhong: trong.MaPhong, MaKT: khMoi, NgayBatDau: today_(), NgayKetThuc: addDays_(today_(), 365), GiaThue: 0, TienCoc: 0, NgayHanTT: 5 }, kd);
    });

    /* BR03 */
    var ql = ctxOf('QLTN', 'A');
    var roomA = Db.all('PHONG').filter(function (p) { return p.MaToa === 'A'; })[0].MaPhong;
    expectErr('BR03 – chỉ số cuối < đầu bị chặn', 'BR03_CHI_SO_GIAM', function () {
      chiSoNhapTheoToa_({ MaToa: 'A', KyThang: '2099-01', rows: [{ MaPhong: roomA, MaDV: 'DV02', ChiSoDau: 5000, ChiSoCuoi: 4000 }] }, ql);
    });
    expectOk('BR03 – chỉ số giảm được chấp nhận khi thay công tơ', function () {
      return chiSoNhapTheoToa_({ MaToa: 'A', KyThang: '2099-01', rows: [{ MaPhong: roomA, MaDV: 'DV02', ChiSoDau: 5000, ChiSoCuoi: 40, LaThayCongTo: true }] }, ql);
    }, function (r) { return r.saved === 1; });
    expectErr('BR03 – không sửa chỉ số đã gắn hóa đơn', 'BR03_DA_LAP_HD', function () {
      var cs = Db.all('CHI_SO_DIEN_NUOC').filter(function (c) { return c.MaHoaDon && phongToa_(c.MaPhong) === 'A'; })[0];
      chiSoNhapTheoToa_({ MaToa: 'A', KyThang: cs.KyThang, rows: [{ MaPhong: cs.MaPhong, MaDV: cs.MaDV, ChiSoDau: cs.ChiSoDau, ChiSoCuoi: cs.ChiSoCuoi + 5 }] }, ql);
    });

    /* BR04 */
    var kt = ctxOf('KT');
    var kyCu = kyMacDinh_();
    expectOk('BR04 – tạo dự thảo lại cho kỳ đã lập: tất cả bị bỏ qua (BR04_TRUNG_KY)', function () {
      return hoaDonTaoDuThaoKy_({ MaToa: 'A', KyThang: kyCu }, kt);
    }, function (r) { return r.created.length === 0 && r.skipped.length > 0 && r.skipped.every(function (s) { return s.code === 'BR04_TRUNG_KY'; }); });
    expectErr('BR04 – hóa đơn tháng trùng (hợp đồng, kỳ) bị chặn', 'BR04_TRUNG_KY', function () {
      var x = Db.all('HOA_DON').filter(function (i) { return i.LoaiHoaDon === 'THANG' && i.TrangThai !== 'HUY'; })[0];
      Rules.br04(x.MaHopDong, x.KyThang, 'THANG');
    });
    expectErr('BR04 – hóa đơn điều chỉnh thiếu hóa đơn gốc bị chặn', 'BR04_THIEU_GOC', function () {
      hoaDonDieuChinh_({ MaHoaDonGoc: '', Dong: [{ DienGiai: 'Giảm trừ', SoTien: -1000 }] }, kt);
    });
    expectErr('BR04 – hóa đơn đã phát hành không được sửa', 'BR04_DA_PHAT_HANH', function () {
      var x = Db.all('HOA_DON').filter(function (i) { return i.TrangThai === 'DA_PHAT_HANH'; })[0];
      hoaDonCapNhat_({ MaHoaDon: x.MaHoaDon, ThemDong: [{ DienGiai: 'Thêm', SoTien: 1000 }] }, kt);
    });

    /* BR05 */
    var inv = Db.all('HOA_DON').filter(function (x) {
      return x.TrangThai === 'DA_PHAT_HANH' && x.TongTien > 100000 && !Db.all('PHIEU_THU').some(function (p) { return p.MaHoaDon === x.MaHoaDon; });
    })[0];
    var half = Math.floor(inv.TongTien / 2);
    expectOk('BR05 – thu lần 1 → TT_MOT_PHAN', function () {
      return phieuThuCreate_({ MaHoaDon: inv.MaHoaDon, SoTien: half, PhuongThuc: 'CHUYEN_KHOAN', SoChungTu: 'TEST-CT-0001' }, kt);
    }, function (r) { return r.hoaDon.TrangThai === 'TT_MOT_PHAN' && r.hoaDon.ConNo === inv.TongTien - half; });
    expectErr('BR05 – trùng số chứng từ bị chặn', 'BR05_TRUNG_CHUNG_TU', function () {
      phieuThuCreate_({ MaHoaDon: inv.MaHoaDon, SoTien: 1000, PhuongThuc: 'CHUYEN_KHOAN', SoChungTu: 'test-ct-0001' }, kt);
    });
    expectErr('BR05 – thu vượt số còn nợ bị chặn', 'BR05_VUOT_NO', function () {
      phieuThuCreate_({ MaHoaDon: inv.MaHoaDon, SoTien: inv.TongTien, PhuongThuc: 'TIEN_MAT' }, kt);
    });
    expectOk('BR05 – thu lần 2 → DA_THANH_TOAN', function () {
      return phieuThuCreate_({ MaHoaDon: inv.MaHoaDon, SoTien: inv.TongTien - half, PhuongThuc: 'TIEN_MAT' }, kt);
    }, function (r) { return r.hoaDon.TrangThai === 'DA_THANH_TOAN' && r.hoaDon.ConNo === 0; });

    /* BR06 */
    expectErr('BR06 – chỉ BGD được đổi giá', 'BR06_KHONG_QUYEN', function () {
      donGiaDoiGia_({ MaDV: 'DV02', DonGia: 3600, NgayHieuLuc: '2099-01-01' }, kt);
    });
    var bgd = ctxOf('BGD');
    expectErr('BR06 – khoảng hiệu lực chồng nhau bị chặn', 'BR06_CHONG_LAN', function () {
      donGiaDoiGia_({ MaDV: 'DV02', DonGia: 3600, NgayHieuLuc: '2025-06-01' }, bgd);
    });
    expectOk('BR06 – đổi giá hợp lệ đóng dòng cũ', function () {
      donGiaDoiGia_({ MaDV: 'DV03', DonGia: 19000, NgayHieuLuc: '2099-01-01' }, bgd);
      return Db.all('DON_GIA').filter(function (d) { return d.MaDV === 'DV03'; });
    }, function (rows) { return rows.filter(function (d) { return !d.NgayHetHieuLuc; }).length === 1 && donGiaAt_('DV03', '2099-02-01') === 19000; });

    /* BR08 */
    var yc = Db.all('YEU_CAU_BAO_TRI').filter(function (y) { return y.TrangThai === 'MOI' && !y.MaYCTrung; })[0];
    var qlY = ctxOf('QLTN', phongToa_(yc.MaPhong));
    expectErr('BR08 – phân công thiếu kỹ thuật viên bị chặn', 'BR08_THIEU_KTV', function () {
      baoTriPhanCong_({ MaYC: yc.MaYC, MaKTV: '' }, qlY);
    });
    expectErr('BR08 – sai luồng MOI → HOAN_THANH bị chặn', 'BR08_SAI_LUONG', function () { Rules.br08(yc, 'HOAN_THANH', qlY); });
    var done = Db.all('YEU_CAU_BAO_TRI').filter(function (y) { return y.TrangThai === 'HOAN_THANH'; })[0];
    var ktvC = ctxOf('KTV', phongToa_(done.MaPhong));
    expectErr('BR08 – KTV không được đóng phiếu', 'BR08_CHI_QLTN', function () { Rules.br08(done, 'DONG', ktvC); });
    expectErr('BR08 – hoàn thành thiếu thời điểm hoàn thành bị chặn', 'BR08_THIEU_TG', function () {
      Rules.br08Check(Object.assign({}, done, { ThoiDiemHoanThanh: '' }));
    });

    /* BR09 */
    var debt = congNo_({}).filter(function (c) { return c.ConNo > 0 && (Db.find('HOP_DONG', c.MaHopDong) || {}).TrangThai === 'HIEU_LUC'; })[0];
    var kdD = ctxOf('KD');
    hdYeuCauTraPhong_({ MaHopDong: debt.MaHopDong, NgayTraPhong: today_() }, kdD);
    var ktD = ctxOf('KT');
    expectErr('BR09 – thanh lý khi chưa có hóa đơn thanh lý bị chặn', 'BR09_CHUA_HD_THANH_LY', function () {
      hdThanhLy_({ MaHopDong: debt.MaHopDong }, ktD);
    });
    hoaDonTaoThanhLy_({ MaHopDong: debt.MaHopDong, PhatSinh: [] }, ktD);
    expectErr('BR09 – thanh lý khi còn nợ bị chặn', 'BR09_CON_NO', function () {
      hdThanhLy_({ MaHopDong: debt.MaHopDong }, ktD);
    });

    /* BR10 + BR07 */
    expectOk('BR10 – thao tác ghi sinh nhật ký + lịch sử trạng thái', function () {
      var nk = Db.all('NHAT_KY_THAO_TAC').length;
      Db.flush();
      return { nk: Db.all('NHAT_KY_THAO_TAC').length - nk, ls: Db.all('LICH_SU_TRANG_THAI').filter(function (l) { return l.MaBanGhi === inv.MaHoaDon; }).length };
    }, function (r) { return r.nk > 0 && r.ls >= 2; });
    expectOk('BR07 – job tạo cảnh báo hợp đồng sắp hết hạn', function () {
      runDaily_();
      return Db.all('THONG_BAO').filter(function (t) { return t.Loai === 'HD_SAP_HET_HAN'; }).length;
    }, function (n) { return n > 0; });
  } catch (e) {
    results.push({ name: 'Lỗi chuẩn bị dữ liệu test', pass: false, detail: (e.code || '') + ' ' + e.message + (e.stack ? '\n' + e.stack : '') });
  } finally {
    Db.dryRun = false;
    Db.reset();
  }
  var passed = results.filter(function (r) { return r.pass; }).length;
  var lines = results.map(function (r) { return (r.pass ? '✔ ' : '✘ ') + r.name + (r.pass ? '' : '  → ' + r.detail); });
  lines.push('Kết quả: ' + passed + '/' + results.length + ' đạt');
  Logger.log(lines.join('\n'));
  return { passed: passed, total: results.length, results: results };
}

/* ===== backend/Code.gs ===== */
/**
 * Code.gs – Web App endpoint duy nhất + router theo action.
 * Request (POST, Content-Type: text/plain): { action, token, payload }
 * Response: { ok:true, data, meta? } | { ok:false, error:{ code, message } }
 */
function doGet() {
  return json_({ ok: true, data: { name: 'TroNest API', version: '1.0', time: now_() } });
}

function doPost(e) {
  var req;
  try {
    req = JSON.parse(e && e.postData ? e.postData.contents : '{}');
  } catch (x) {
    return json_({ ok: false, error: { code: 'BAD_REQUEST', message: 'Yêu cầu không hợp lệ (JSON lỗi)' } });
  }
  return json_(handle_(req));
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

var ALL_STAFF = ['BGD', 'QLTN', 'KD', 'KT', 'KTV'];
var ALL_USERS = ALL_STAFF.concat(['KHACH']);

/**
 * Bảng action. roles: vai trò được phép; write: action ghi (giữ LockService, flush cuối request).
 */
function actions_() {
  var A = {
    'auth.login': { pub: true, fn: function (p) { return Auth.login(p); } },
    'auth.me': { roles: ALL_USERS, fn: function (p, ctx) { return ctx.user; } },
    'auth.logout': { roles: ALL_USERS, fn: function (p, ctx) { return Auth.logout(ctx.token); } },
    'meta.danhMuc': { roles: ALL_STAFF, fn: metaDanhMuc_ },

    'phong.soDo': { roles: ALL_STAFF, fn: soDoPhong_ },
    'phong.get': { roles: ALL_STAFF, fn: phongDetail_ },
    'khachthue.get': { roles: ['BGD', 'QLTN', 'KD', 'KT'], fn: khachDetail_ },

    'hopdong.get': { roles: ALL_USERS, fn: hopDongDetail_ },
    'hopdong.phongTrong': { roles: ALL_STAFF, fn: hdPhongTrong_ },
    'hopdong.create': { roles: ['BGD', 'KD'], write: true, fn: hdCreate_ },
    'hopdong.thuCoc': { roles: ['BGD', 'KT'], write: true, fn: hdThuCoc_ },
    'hopdong.banGiao': { roles: ['BGD', 'QLTN'], write: true, fn: hdBanGiao_ },
    'hopdong.giaHan': { roles: ['BGD', 'KD'], write: true, fn: hdGiaHan_ },
    'hopdong.yeuCauTraPhong': { roles: ['BGD', 'KD', 'QLTN'], write: true, fn: hdYeuCauTraPhong_ },
    'hopdong.quyetToanCoc': { roles: ['BGD', 'KT'], write: true, fn: hdQuyetToanCoc_ },
    'hopdong.thanhLy': { roles: ['BGD', 'KT', 'QLTN'], write: true, fn: hdThanhLy_ },
    'hopdong.huy': { roles: ['BGD', 'KD'], write: true, fn: hdHuy_ },

    'chiso.goiY': { roles: ['BGD', 'QLTN', 'KT', 'KTV'], fn: chiSoGoiY_ },
    'chiso.nhapTheoToa': { roles: ['BGD', 'QLTN'], write: true, fn: chiSoNhapTheoToa_ },
    'chiso.xacNhan': { roles: ['BGD', 'QLTN'], write: true, fn: chiSoXacNhan_ },

    'hoadon.get': { roles: ALL_USERS, fn: hoaDonDetail_ },
    'hoadon.taoDuThaoKy': { roles: ['BGD', 'KT'], write: true, fn: hoaDonTaoDuThaoKy_ },
    'hoadon.phatHanh': { roles: ['BGD', 'KT'], write: true, fn: hoaDonPhatHanh_ },
    'hoadon.capNhat': { roles: ['BGD', 'KT'], write: true, fn: hoaDonCapNhat_ },
    'hoadon.huy': { roles: ['BGD', 'KT'], write: true, fn: hoaDonHuy_ },
    'hoadon.dieuChinh': { roles: ['BGD', 'KT'], write: true, fn: hoaDonDieuChinh_ },
    'hoadon.taoThanhLy': { roles: ['BGD', 'KT'], write: true, fn: hoaDonTaoThanhLy_ },
    'congno.list': { roles: ALL_USERS, fn: congNoAction_ },

    'phieuthu.create': { roles: ['BGD', 'KT'], write: true, fn: phieuThuCreate_ },

    'baotri.get': { roles: ALL_USERS, fn: baoTriDetail_ },
    'baotri.create': { roles: ALL_USERS, write: true, fn: baoTriCreate_ },
    'baotri.phanCong': { roles: ['BGD', 'QLTN'], write: true, fn: baoTriPhanCong_ },
    'baotri.capNhat': { roles: ['BGD', 'QLTN', 'KTV'], write: true, fn: baoTriCapNhat_ },
    'baotri.dong': { roles: ['QLTN'], write: true, fn: baoTriDong_ },

    'dongia.doiGia': { roles: ['BGD'], write: true, fn: donGiaDoiGia_ },
    'thongbao.list': { roles: ALL_USERS, fn: thongBaoList_ },
    'thongbao.doc': { roles: ALL_USERS, write: true, fn: thongBaoDoc_ },

    'dashboard.summary': { roles: ALL_STAFF, fn: dashboard_ },
    'baocao.doanhThuCongNo': { roles: ['BGD', 'KT', 'QLTN'], fn: baoCao_ },
    'portal.tongQuan': { roles: ['KHACH'], fn: portalTongQuan_ },
    'jobs.chayNgay': { roles: ['BGD'], write: true, fn: function () { return runDaily_(); } }
  };
  // action chung cho từng thực thể
  var E = entities_();
  Object.keys(E).forEach(function (ent) {
    var e = E[ent];
    if (!A[ent + '.list']) A[ent + '.list'] = { roles: e.mine ? ALL_USERS : ALL_STAFF, fn: function (p, ctx) { return genericList_(ent, p, ctx); } };
    if (!A[ent + '.get']) A[ent + '.get'] = { roles: e.mine ? ALL_USERS : ALL_STAFF, fn: function (p, ctx) { return genericGet_(ent, p, ctx); } };
    if (e.write && e.write.length) {
      if (e.create && !A[ent + '.create']) A[ent + '.create'] = { roles: e.write, write: true, fn: function (p, ctx) { return genericCreate_(ent, p, ctx); } };
      if (!A[ent + '.update']) A[ent + '.update'] = { roles: e.write, write: true, fn: function (p, ctx) { return genericUpdate_(ent, p, ctx); } };
    }
  });
  return A;
}

/** Xử lý 1 request – dùng chung cho doPost, mock API trên trình duyệt và test Node. */
function handle_(req) {
  Db.reset();
  var lock = null;
  try {
    req = req || {};
    var A = actions_();
    var a = A[req.action];
    if (!a) throw bizErr('UNKNOWN_ACTION', 'Không có chức năng "' + req.action + '"');
    var ctx = { action: req.action, token: req.token, user: null };
    if (!a.pub) {
      ctx.user = Auth.check(req.token);
      if (a.roles && a.roles.indexOf(ctx.user.vaiTro) < 0) throw bizErr('FORBIDDEN', 'Vai trò của bạn không được phép thực hiện thao tác này');
    }
    Db._ctx = ctx;
    if (a.write) {
      lock = LockService.getScriptLock();
      if (!lock.tryLock(25000)) throw bizErr('BUSY', 'Hệ thống đang bận, vui lòng thử lại');
    }
    var out = a.fn(req.payload || {}, ctx);
    if (a.write) Db.flush();
    if (out && out.__list) return { ok: true, data: out.data, meta: out.meta };
    return { ok: true, data: out === undefined ? null : out };
  } catch (e) {
    var code = e.code || 'SERVER_ERROR';
    var msg = e.code ? e.message : 'Lỗi hệ thống: ' + (e && e.message ? e.message : e);
    if (!e.code && typeof console !== 'undefined') console.error(e && e.stack ? e.stack : e);
    return { ok: false, error: { code: code, message: msg } };
  } finally {
    if (lock) lock.releaseLock();
  }
}

  return { handle_: handle_, setupSheets: setupSheets, seedDemo: seedDemo, runAllTests: runAllTests, dailyJob: dailyJob, Db: Db };
};
})(typeof window !== 'undefined' ? window : globalThis);
