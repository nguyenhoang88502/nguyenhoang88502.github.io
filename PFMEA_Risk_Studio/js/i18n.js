// EN/VI strings. `t(key, vars)` falls back to English, then to the key itself,
// so a missing translation shows up as readable text rather than a blank.

export const LANG_KEY = "pfmeaStudioLang";
export const THEME_KEY = "pfmeaStudioTheme";

const STRINGS = {
  en: {
    appName: "PFMEA Risk Studio",
    projectPlaceholder: "Project name",
    darkMode: "Dark",
    lightMode: "Light",
    back: "NPI tools",
    stage1: "SOP",
    stage2: "Steps",
    stage3: "Failure modes",
    stage4: "Register",
    stageN: "Stage {n}",
    aiOn: "AI on",
    aiOff: "Manual mode",
    aiToggleTitle: "Switch between AI-assisted and manual mode",
    export: "Export",
    sync: "Sync",
    settings: "Settings",
    saved: "Saved",
    saveFailed: "Could not save to this browser (storage full or blocked)",
    undo: "Undo",
    cancel: "Cancel",
    close: "Close",
    confirm: "Confirm",
    apply: "Apply",
    delete: "Delete",
    edit: "Edit",
    add: "Add",
    next: "Next",
    loading: "Working…",
  },
  vi: {
    appName: "PFMEA Risk Studio",
    projectPlaceholder: "Tên dự án",
    darkMode: "Tối",
    lightMode: "Sáng",
    back: "Công cụ NPI",
    stage1: "SOP",
    stage2: "Các bước",
    stage3: "Dạng lỗi",
    stage4: "Bảng PFMEA",
    stageN: "Bước {n}",
    aiOn: "AI bật",
    aiOff: "Chế độ thủ công",
    aiToggleTitle: "Chuyển giữa chế độ có AI hỗ trợ và thủ công",
    export: "Xuất file",
    sync: "Đồng bộ",
    settings: "Cài đặt",
    saved: "Đã lưu",
    saveFailed: "Không lưu được vào trình duyệt (bộ nhớ đầy hoặc bị chặn)",
    undo: "Hoàn tác",
    cancel: "Huỷ",
    close: "Đóng",
    confirm: "Xác nhận",
    apply: "Áp dụng",
    delete: "Xoá",
    edit: "Sửa",
    add: "Thêm",
    next: "Tiếp",
    loading: "Đang xử lý…",
  },
};

let lang = "en";

export function initLang() {
  try { lang = localStorage.getItem(LANG_KEY) === "vi" ? "vi" : "en"; } catch { lang = "en"; }
  document.documentElement.lang = lang;
  return lang;
}

export function getLang() {
  return lang;
}

export function setLang(next) {
  lang = next === "vi" ? "vi" : "en";
  try { localStorage.setItem(LANG_KEY, lang); } catch { /* private mode */ }
  document.documentElement.lang = lang;
}

export function t(key, vars) {
  let s = STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  return s;
}

/** Fill `data-i18n`, `data-i18n-placeholder` and `data-i18n-title` under root. */
export function applyI18n(root = document) {
  root.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  root.querySelectorAll("[data-i18n-title]").forEach((el) => { el.title = t(el.dataset.i18nTitle); });
}
