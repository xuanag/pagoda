// Cấu hình nhận diện của trang (tên, logo, chân trang…). Sửa file này rồi tải lại trang là xong, không cần khởi động lại máy chủ.
// Xem docs/HUONG-DAN-ADMIN.md mục "Cấu hình nhận diện". Nhớ sửa thêm assets/manifest.webmanifest nếu đổi tên.
window.SITE = {
  name: 'Chánh Điện Online',       // tên đầy đủ: tiêu đề tab, trang đăng nhập, hướng dẫn
  shortName: '',                   // tên ngắn trên thanh trên cùng trong chánh điện; '' để ẩn
  tagline: 'Nhập pháp danh, chọn y phục rồi vào an tọa tụng kinh, trò chuyện cùng đại chúng.',
  logo: 'assets/logo.svg',         // đường dẫn logo (SVG/PNG vuông); '' để ẩn
  footer: '',                      // dòng cuối trang đăng nhập, ví dụ '© 2026 Tên đơn vị'
  contact: '',                     // liên hệ hỗ trợ hiện trong hướng dẫn, ví dụ 'support@ten-mien.vn'
  banner: '',                      // dòng chữ hiện thoáng qua trên chánh điện mỗi 5–10 phút; '' để tắt
};
