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

// Scale wording outside the English WVN original (see scales.js): the VI
// translation of each level, and a short "on the line" hint per level. The
// hints are guidance text, not template wording, so edit them freely.
export const SCALE_TEXT = {
  vi: {
    S: {
      10: ["Nguy hiểm cao", "có thể gây thương tích cho khách hàng hoặc công nhân"],
      9: ["Cực kỳ cao", "vi phạm quy định pháp luật"],
      8: ["Rất cao", "sản phẩm không hoạt động / không dùng được"],
      7: ["Cao", "khách hàng rất không hài lòng"],
      6: ["Trung bình", "hỏng một phần chức năng"],
      5: ["Thấp", "giảm tính năng, khách hàng phàn nàn"],
      4: ["Rất thấp", "giảm nhẹ tính năng"],
      3: ["Nhỏ", "gây khó chịu, không giảm tính năng"],
      2: ["Rất nhỏ", "khó nhận thấy"],
      1: ["Không có", "không nhận thấy"],
    },
    O: {
      10: ["Rất cao", "> 1 trên 2"],
      9: ["Rất cao", "1 trên 3"],
      8: ["Cao", "1 trên 8"],
      7: ["Cao", "1 trên 20"],
      6: ["Trung bình", "1 trên 80"],
      5: ["Trung bình", "1 trên 400"],
      4: ["Trung bình", "1 trên 2.000"],
      3: ["Thấp", "1 trên 15.000"],
      2: ["Thấp", "1 trên 150.000"],
      1: ["Rất hiếm", "< 1 trên 1.500.000"],
    },
    D: {
      10: ["Hoàn toàn không chắc chắn", "không thể phát hiện"],
      9: ["Rất xa", "khả năng phát hiện rất xa"],
      8: ["Xa", "khả năng phát hiện xa"],
      7: ["Rất thấp", "khả năng phát hiện rất thấp"],
      6: ["Thấp", "khả năng phát hiện thấp"],
      5: ["Trung bình", "khả năng phát hiện trung bình"],
      4: ["Khá cao", "khả năng phát hiện khá cao"],
      3: ["Cao", "khả năng phát hiện cao"],
      2: ["Rất cao", "khả năng phát hiện rất cao"],
      1: ["Gần như chắc chắn", "gần như chắc chắn phát hiện"],
    },
  },
  hints: {
    en: {
      S: {
        10: "injury risk to user or operator (exposed blade, shock, burn)",
        9: "breaks a regulation or safety standard (marking, insulation)",
        8: "product does not work; customer returns it",
        7: "works, but the customer is clearly unhappy (noisy, weak cut)",
        6: "one function only partly works",
        5: "performance loss the customer notices and complains about",
        4: "minor performance loss most customers notice",
        3: "cosmetic nuisance, no performance loss",
        2: "barely visible; only a careful inspector notices",
        1: "no noticeable effect",
      },
      O: {
        10: "no prevention control; known chronic problem",
        9: "repeated failures on similar processes",
        8: "frequent failures; prevention is WI / training only",
        7: "occasional failures; WI + training, no fixture",
        6: "some failure history; basic fixture or tooling helps",
        5: "isolated failures; fixture or set-up check in place",
        4: "rare failures on similar processes; good fixture",
        3: "very few failures; process proven on similar parts",
        2: "near zero; robust fixture / tool design",
        1: "cause prevented by design (poka-yoke on the cause)",
      },
      D: {
        10: "no check exists",
        9: "check after the step / random audit",
        8: "check after the step / random audit",
        7: "operator visual / tactile check at the station",
        6: "operator gauge / scale reading, or a machine alarm only",
        5: "operator gauge / scale reading, or a machine alarm only",
        4: "machine detects and holds the part",
        3: "machine detects and holds the part",
        2: "poka-yoke",
        1: "poka-yoke",
      },
    },
    vi: {
      S: {
        10: "nguy cơ gây thương tích (lộ lưỡi dao, điện giật, bỏng)",
        9: "vi phạm quy định hoặc tiêu chuẩn an toàn (ghi nhãn, cách điện)",
        8: "sản phẩm không hoạt động; khách hàng trả hàng",
        7: "vẫn hoạt động nhưng khách rất không hài lòng (ồn, cắt yếu)",
        6: "một chức năng chỉ hoạt động một phần",
        5: "giảm tính năng, khách hàng nhận thấy và phàn nàn",
        4: "giảm nhẹ tính năng, đa số khách nhận thấy",
        3: "lỗi ngoại quan gây khó chịu, không giảm tính năng",
        2: "khó thấy; chỉ người kiểm tra kỹ mới phát hiện",
        1: "không có ảnh hưởng",
      },
      O: {
        10: "không có biện pháp phòng ngừa; lỗi kinh niên đã biết",
        9: "lỗi lặp lại ở các công đoạn tương tự",
        8: "lỗi thường xuyên; phòng ngừa chỉ bằng HDCV / đào tạo",
        7: "thỉnh thoảng có lỗi; HDCV + đào tạo, không có đồ gá",
        6: "có lịch sử lỗi; đồ gá / dụng cụ cơ bản hỗ trợ",
        5: "lỗi đơn lẻ; có đồ gá hoặc kiểm tra cài đặt",
        4: "lỗi hiếm ở công đoạn tương tự; đồ gá tốt",
        3: "rất ít lỗi; quy trình đã chứng minh trên sản phẩm tương tự",
        2: "gần như bằng không; thiết kế đồ gá / dụng cụ chắc chắn",
        1: "nguyên nhân bị loại bỏ bằng thiết kế (poka-yoke)",
      },
      D: {
        10: "không có kiểm tra",
        9: "kiểm tra sau công đoạn / audit ngẫu nhiên",
        8: "kiểm tra sau công đoạn / audit ngẫu nhiên",
        7: "công nhân kiểm tra bằng mắt / tay tại trạm",
        6: "công nhân đọc dưỡng đo / cân, hoặc chỉ có báo động máy",
        5: "công nhân đọc dưỡng đo / cân, hoặc chỉ có báo động máy",
        4: "máy phát hiện và giữ sản phẩm lại",
        3: "máy phát hiện và giữ sản phẩm lại",
        2: "poka-yoke",
        1: "poka-yoke",
      },
    },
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
