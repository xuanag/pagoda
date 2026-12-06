// Cấu hình nhận diện của trang (tên, logo, chân trang…). Sửa file này rồi tải lại trang là xong, không cần khởi động lại máy chủ.
// Xem docs/HUONG-DAN-ADMIN.md mục "Cấu hình nhận diện". Nhớ sửa thêm assets/manifest.webmanifest nếu đổi tên.
window.SITE = {
  name: 'Thánh Đường Online',      // tên đầy đủ: tiêu đề tab, trang đăng nhập, hướng dẫn
  shortName: '',                   // tên ngắn trên thanh trên cùng trong thánh đường; '' để ẩn
  tagline: 'Nhập tên thánh, chọn trang phục rồi vào thánh đường cầu nguyện, hiệp thông cùng cộng đoàn.',
  logo: 'assets/logo.svg',         // đường dẫn logo (SVG/PNG vuông); '' để ẩn
  footer: '',                      // dòng cuối trang đăng nhập, ví dụ '© 2026 Giáo xứ …'
  contact: '',                     // liên hệ hỗ trợ hiện trong hướng dẫn, ví dụ 'vanphong@giaoxu.vn'
  banner: '',                      // dòng chữ hiện thoáng qua trong thánh đường mỗi 5–10 phút, ví dụ 'Tháng 11: tháng cầu cho các linh hồn'; '' để tắt
};
