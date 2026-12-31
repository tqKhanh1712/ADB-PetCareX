# 04. Dữ liệu và báo cáo

Database có 23 bảng. Sơ đồ dưới đây gồm các bảng chính của nghiệp vụ.

```mermaid
erDiagram
    TaiKhoanThanhVien ||--o{ ThuCung : "sở hữu"
    CapDoThanhVien ||--o{ TaiKhoanThanhVien : "xếp hạng"
    TaiKhoanThanhVien ||--o{ HoaDon : "thanh toán"
    TaiKhoanThanhVien ||--o{ TongChiTieuNam : "chi tiêu theo năm"
    TaiKhoanThanhVien ||--o{ ThongBao : "được nhắc"
    ChiNhanh ||--o{ NhanVien : "có"
    NhanVien ||--o{ LichSuDieuDong : "từng làm tại"
    ChiNhanh ||--o{ ChiNhanh_DichVu : "định giá"
    DichVu ||--o{ ChiNhanh_DichVu : "được cung cấp"
    NhanVien ||--o{ HoaDon : "lập"
    HoaDon ||--o{ PhieuKham : "gồm"
    HoaDon ||--o{ DichVu_TiemPhong : "gồm"
    HoaDon ||--o{ DichVu_MuaHang : "gồm"
    ThuCung ||--o{ PhieuKham : "được khám"
    PhieuKham ||--o| KetQuaKham : "có"
    SanPham ||--o{ DichVu_MuaHang : "được bán"
```

## Từ điển dữ liệu

| Bảng | Ý nghĩa | Trường cần lưu ý |
|---|---|---|
| `TaiKhoanThanhVien` | Khách hàng | `Phone`: khóa tra cứu, chưa có ràng buộc duy nhất; `SoDiem`: điểm tích lũy |
| `ThuCung` | Hồ sơ thú cưng | `ID_TaiKhoan`: chủ; `ID_Giong`: giống, từ đó suy ra loài |
| `CapDoThanhVien` | Hạng thành viên | `MucChiTieuToiThieu`: mức đạt hạng; `MucChiTieuGiuHang`: mức giữ hạng mỗi năm |
| `TongChiTieuNam` | Chi tiêu của khách theo năm | `TongTienNamNay`: dùng để xét lên hạng và giữ hạng; `TongTienNamTruoc`: chưa được dùng |
| `ThongBao` | Lời nhắc giữ hạng | `Dot`: giữa năm hoặc cuối năm, mỗi khách một dòng cho mỗi đợt; `SoTienConThieu`: số tiền lúc nhắc; `NgayDoc`: trống là chưa đọc |
| `ChiNhanh_DichVu` | Giá của một dịch vụ tại một chi nhánh | Phiếu khám và phiếu tiêm trỏ vào bảng này, không trỏ vào `DichVu` |
| `HoaDon` | Một lần giao dịch | `TongTien`: do trigger tính; `KhuyenMai`: chưa được dùng; không có trạng thái thanh toán |
| `PhieuKham` | Một lượt khám của một thú cưng | `NgayDangKy`: giờ hẹn nếu đặt online, giờ tạo nếu tại quầy; `TrangThai`: xem BR-03 |
| `KetQuaKham` | Kết quả của phiếu khám | Tối đa một dòng cho mỗi phiếu; `ToaThuoc`: văn bản tự do, 200 ký tự |
| `DichVu_TiemPhong` | Một mũi tiêm hoặc gói | `GoiTiem`: số mũi trong gói, trống là tiêm lẻ; `KhuyenMai`: phần trăm giảm |
| `DichVu_MuaHang` | Dòng sản phẩm trên hóa đơn | `SoLuong`; không lưu giá tại thời điểm bán |
| `NhanVien`, `LichSuDieuDong` | Nhân viên và các chi nhánh đã làm | `NhanVien.ID_ChiNhanh`: chi nhánh hiện tại |

Các bảng còn lại là danh mục (`ChiNhanh`, `DichVu`, `SanPham`, `Loai_SanPham`, `Loai`, `Giong`, `Loai_Vacxin`, `ChucVu`, `HinhThucThanhToan`) và bảng `DanhGia`.

## Dữ liệu mẫu về hạng thành viên

Hạng trong dữ liệu gốc được sinh ngẫu nhiên, không khớp với chi tiêu. `setup-loyalty-sample.js` thay bằng 300 khách có hạng (75 VIP, 225 Thân thiết), mỗi người có một đơn năm trước và một đơn năm nay để giải thích hạng đó. Các khách còn lại ở hạng Cơ bản.

Trong 300 khách, 290 người đủ mốc giữ hạng. 10 người còn thiếu để làm ví dụ: 3 VIP sẽ xuống Thân thiết, 1 VIP và 6 Thân thiết sẽ xuống Cơ bản. Cả 10 đều nằm trong danh sách chọn ở trang khách hàng. Đơn mẫu tính theo năm chạy lệnh, nên sang năm mới cần chạy lại `npm run setup`.

## Định nghĩa số liệu báo cáo

| Số liệu | Công thức | Mốc thời gian | Cần hiểu đúng |
|---|---|---|---|
| Doanh thu chi nhánh | Tổng `TongTien` của hóa đơn do nhân viên chi nhánh lập | Ngày lập hóa đơn | Gồm cả lịch chưa khám và chưa trả tiền; tính theo chi nhánh **hiện tại** của nhân viên |
| Số lượt khám | Số phiếu khám trên các hóa đơn đó | Ngày lập hóa đơn | Gồm cả phiếu chưa khám |
| Doanh thu sản phẩm | Số lượng bán × giá bán **hiện tại** | Ngày lập hóa đơn | Đổi giá làm thay đổi doanh thu đã qua |
| Doanh thu khám của bác sĩ | Tổng giá dịch vụ của các phiếu bác sĩ đã ghi kết quả | Ngày hẹn hoặc ngày tạo phiếu | Không gồm tiêm phòng và bán thuốc |
| Top dịch vụ | Tổng giá dịch vụ khám trong 6 tháng gần nhất, 10 dịch vụ đầu | Ngày lập hóa đơn | Không gồm phiếu tiêm |
| Cơ cấu thành viên | Số khách mỗi hạng / tổng số khách | Lúc xem | |

Các lưu ý ở cột cuối là hành vi hiện tại của hệ thống, không phải mong muốn; hướng xử lý nằm ở [phần khoảng trống](05-nghiem-thu-va-khoang-trong.md#khoảng-trống).
