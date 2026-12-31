# 02. Yêu cầu và quy tắc nghiệp vụ

## Yêu cầu chức năng

Cột **Hiện trạng**: *Đủ* là dùng được từ giao diện; *API* là có API nhưng chưa có màn hình; *Database* là mới có stored procedure.

Mức ưu tiên theo MoSCoW: **M** phải có, **S** nên có, **C** có thì tốt.

| Mã | Yêu cầu | Ưu tiên | Hiện trạng |
|---|---|:-:|---|
| **Khách hàng** | | | |
| FR-01 | Tìm sản phẩm theo tên, loại, khoảng giá; chỉ hiện hàng còn trong kho | S | Đủ |
| FR-02 | Xem lịch sử khám của thú cưng | M | Đủ |
| FR-03 | Đặt lịch khám online | M | Đủ |
| FR-04 | Xem bác sĩ đang làm ở chi nhánh nào | S | Đủ |
| FR-05 | Đánh giá chi nhánh | C | Database |
| FR-26 | Xem hạng, tiến độ giữ hạng và tiến độ lên hạng tiếp theo | S | Đủ |
| FR-27 | Nhận lời nhắc khi chưa đủ mốc giữ hạng | S | Đủ |
| **Lễ tân, bán hàng** | | | |
| FR-06 | Tìm khách theo tên hoặc số điện thoại | M | Đủ |
| FR-07 | Đăng ký khách hàng mới | M | Đủ |
| FR-08 | Thêm hồ sơ thú cưng | M | Đủ |
| FR-09 | Lập phiếu khám tại quầy | M | Đủ |
| FR-10 | Ghi phiếu tiêm phòng | M | Database |
| FR-11 | Đăng ký gói tiêm có giảm giá | S | Database, một phần |
| FR-12 | Bán sản phẩm kèm theo hóa đơn | M | Database |
| FR-13 | Tra cứu hóa đơn của khách | S | Đủ |
| **Bác sĩ** | | | |
| FR-14 | Xem chi nhánh trực và danh sách tái khám trong ngày | M | Đủ |
| FR-15 | Xem hàng chờ khám | M | Đủ |
| FR-16 | Xem hồ sơ bệnh án cũ | M | Đủ |
| FR-17 | Tra cứu thuốc còn hàng và giá | S | Đủ |
| FR-18 | Ghi triệu chứng, chẩn đoán, đơn thuốc, ngày tái khám | M | Đủ |
| **Quản lý** | | | |
| FR-19 | Tổng hợp doanh thu và lượt khám theo chi nhánh | M | Đủ |
| FR-20 | Doanh thu chi nhánh theo ngày, tháng, quý, năm | M | API đủ 4 kỳ; giao diện chỉ có tháng hiện tại |
| FR-21 | Doanh thu theo sản phẩm | S | Đủ |
| FR-22 | Xếp hạng hiệu suất bác sĩ theo tháng | S | Đủ |
| FR-23 | Điều chỉnh lương theo phần trăm | C | Đủ |
| FR-24 | Top dịch vụ và cơ cấu hạng thành viên | C | API |
| FR-25 | Quản lý nhân viên, điều chuyển, nhập kho | S | Database |

Trong 27 yêu cầu có 20 yêu cầu dùng được đầy đủ từ giao diện. Kịch bản tiêm phòng và bán thêm (FR-10 đến FR-12) là phần lớn nhất chưa có màn hình.

## Quy tắc nghiệp vụ

| Mã | Quy tắc | Nơi thực thi |
|---|---|---|
| BR-01 | Giờ hẹn phải sau thời điểm đặt; chi nhánh phải có dịch vụ được chọn | `sp_KhachHang_DatLichOnline` |
| BR-02 | Chỉ đặt lịch được cho thú cưng thuộc chính tài khoản đó | `sp_KhachHang_DatLichOnline` |
| BR-03 | Phiếu đặt online bắt đầu ở "Đã đặt lịch", phiếu tại quầy ở "Chờ khám"; có kết quả thì chuyển "Đã khám" | Hai procedure đặt khám, trigger trên `KetQuaKham` |
| BR-04 | Mỗi phiếu có tối đa một kết quả, và chỉ bác sĩ thú y được ghi | `sp_BacSiGhiKetQua` |
| BR-05 | Tổng hóa đơn = giá dịch vụ tại chi nhánh + giá sản phẩm × số lượng, tính lại sau mỗi thay đổi | `sp_TinhLaiTongTien` và trigger |
| BR-06 | Mỗi 50.000 đồng được 1 điểm, làm tròn đến điểm gần nhất, không phân biệt đặt online hay tại quầy | Trigger trên `HoaDon` |
| BR-07 | Đạt hạng: chi tiêu trong năm đủ mốc đạt hạng thì lên hạng ngay | Hàm `XacDinhHang`, trigger trên `HoaDon` |
| BR-08 | Trong năm, hạng chỉ tăng, không giảm | Trigger trên `HoaDon` |
| BR-09 | Phiếu tiêm phải dùng dịch vụ thuộc loại tiêm (`TIEM`) | `sp_ThemPhieuTiemPhong` |
| BR-10 | Gói từ 6 mũi giảm 5%, từ 12 mũi giảm 15% | Trigger, **chưa trừ vào hóa đơn** ([GAP-04](05-nghiem-thu-va-khoang-trong.md#khoảng-trống)) |
| BR-11 | Số lượng mua lớn hơn 0 và không vượt tồn kho; bán thì trừ kho, hủy dòng hàng thì trả kho | `sp_ThemDonMuaHang` và trigger |
| BR-12 | Điều chuyển nhân viên thì đóng giai đoạn ở chi nhánh cũ và mở giai đoạn mới | `sp_DieuChuyenNhanSu` |
| BR-13 | Một số điện thoại chỉ đăng ký một tài khoản | `sp_DangKiHoiVien` |
| BR-14 | Điểm đánh giá từ 1 đến 5; mỗi khách có một đánh giá cho mỗi chi nhánh, gửi lại thì thay bản cũ | `sp_GuiDanhGia` |
| BR-15 | Giữ hạng: hết năm, khách phải đủ mốc giữ hạng của năm đó, nếu không sẽ tụt xuống hạng cao nhất mà mình còn đủ mốc giữ | `sp_XetGiuHang`, tự chạy lúc 00:05 ngày 1/1 |
| BR-16 | Nhắc giữ hạng tối đa hai lần mỗi năm, ngày 1/7 và 1/12; chỉ nhắc khách chưa đủ mốc giữ hạng. Khách bấm "Đã hiểu" hoặc mua đủ mốc thì lời nhắc ẩn đi | `sp_NhacGiuHang`, khóa duy nhất trên `ThongBao` |

### Hạng thành viên (BR-07, BR-08, BR-15)

| Hạng | Mốc đạt hạng | Mốc giữ hạng mỗi năm | Tỷ lệ giữ / đạt |
|---|--:|--:|--:|
| Cơ bản | 0 | 0 | |
| Thân thiết | 5.000.000 đồng | 3.000.000 đồng | 60% |
| VIP | 12.000.000 đồng | 8.000.000 đồng | 67% |

- Chi tiêu tính theo năm dương lịch, bắt đầu lại từ 0 vào ngày 1/1.
- Mốc giữ hạng thấp hơn mốc đạt hạng để khách quen không phải chi lại từ đầu, nhưng không thấp đến mức hạng mất ý nghĩa. Database chặn mốc giữ cao hơn mốc đạt.
- Hai mốc nằm trong bảng `CapDoThanhVien`, nên đổi mốc không cần sửa code.

| Hạng hiện tại | Chi tiêu năm vừa hết | Hạng sang năm mới |
|---|--:|---|
| VIP | 8.000.000 | VIP |
| VIP | 7.999.999 | Thân thiết |
| VIP | 2.999.999 | Cơ bản |
| Thân thiết | 3.000.000 | Thân thiết |
| Thân thiết | 2.999.999 | Cơ bản |

**Vì sao chỉ nhắc hai lần.** Khách thấy mình sắp mất hạng có lý do để mua thêm, nhưng nhắc nhiều sẽ gây khó chịu. Lần giữa năm để khách còn nhiều thời gian, lần đầu tháng 12 để khách kịp mua thêm. Ngoài hai lần này, khách tự xem thanh tiến độ khi muốn. Hiệu quả của lời nhắc là giả định, chưa được đo. Khi có người dùng thật, nên so tỷ lệ giữ hạng giữa nhóm được nhắc và nhóm không được nhắc.

Nếu việc xét bị chạy muộn, khách đã đạt lại mốc của hạng trong năm mới vẫn được giữ hạng. Chạy lại nhiều lần cho cùng kết quả.

## Yêu cầu phi chức năng

| Mã | Yêu cầu | Kết quả |
|---|---|---|
| NFR-01 | Tra khách theo đúng số điện thoại dưới 100 ms với 36.000 thành viên | Đạt: trung vị 1,13 ms ở tầng database ([số đo](../benchmark.md)) |
| NFR-02 | Danh sách 20 hóa đơn mới nhất dưới 100 ms với 72.000 hóa đơn | Đạt: trung vị 1,19 ms ở tầng database |
| NFR-03 | Quy tắc tính tiền, kho và điểm nằm ở một nơi, mọi kênh dùng chung | Đạt: đặt trong database |
| NFR-04 | Chỉ đúng vai trò mới xem hoặc sửa được dữ liệu | **Chưa đạt** ([GAP-01](05-nghiem-thu-va-khoang-trong.md#khoảng-trống)) |
| NFR-05 | Dựng lại toàn bộ môi trường bằng vài lệnh | Đạt: Docker và `npm run setup` |

Ngưỡng 100 ms do tác giả đặt khi viết tài liệu. Màn hình tìm khách dùng tìm gần đúng `LIKE '%...%'`, không tận dụng được index; trung vị 7,62 ms ở tầng database.
