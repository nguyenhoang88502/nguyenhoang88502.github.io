// Cấu hình frontend. Dán URL Web App (…/exec) của Google Apps Script vào API_URL sau khi deploy.
// Để trống => app yêu cầu chạy chế độ mock (?mock=1) dùng chính mã backend chạy trong trình duyệt.
export const API_URL = 'https://script.google.com/macros/s/AKfycbyPZbMfpPjO4KmoTnI3a2XWVTUMlodNnBvKLBWns9hZ_Qo3JjlQyZonRM2Ny8zAfzlg2g/exec';

export const APP = {
  name: 'TroNest',
  footer: 'TroNest – Đồ án ME4607 · L01 Nhóm 1 · HCMUT',
  timeoutMs: 25000,
  pageSize: 20,
  catalogTtlMs: 5 * 60 * 1000,
  bank: { name: 'Vietcombank', account: '0071 000 123 456', owner: 'CONG TY TNHH TRONEST' }
};
