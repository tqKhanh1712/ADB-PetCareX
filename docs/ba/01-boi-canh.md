# 01. Bối cảnh và các bên liên quan

## Vấn đề

Bối cảnh giả định: PetCareX là chuỗi phòng khám thú y có 10 chi nhánh, vừa khám bệnh, tiêm phòng, làm đẹp, vừa bán thức ăn, phụ kiện và thuốc.

| Vấn đề | Ai chịu ảnh hưởng | Tác động |
|---|---|---|
| Hồ sơ thú cưng nằm riêng ở từng chi nhánh | Bác sĩ, khách hàng | Bác sĩ không biết tiền sử bệnh khi khách sang chi nhánh khác |
| Khách phải đến quầy mới biết còn dịch vụ hay không | Khách hàng, lễ tân | Chờ lâu, quầy quá tải |
| Tổng tiền, điểm và hạng thành viên tính bằng tay | Lễ tân, khách hàng | Sai số, khách khiếu nại |
| Doanh thu các chi nhánh tổng hợp cuối tháng | Giám đốc | Quyết định chậm |

## Mục tiêu

1. Một hồ sơ thú cưng dùng chung cho mọi chi nhánh.
2. Khách đặt lịch trước được mà không cần gọi điện.
3. Tổng tiền, tồn kho, điểm và hạng được tính tự động theo cùng một quy tắc.
4. Giám đốc xem được doanh thu và hiệu suất theo kỳ bất cứ lúc nào.

## Các bên liên quan

| Bên | Cần gì ở hệ thống | Ảnh hưởng | Quan tâm |
|---|---|:-:|:-:|
| Giám đốc | Doanh thu theo chi nhánh, hiệu suất bác sĩ, sản phẩm bán chạy | Cao | Cao |
| Bác sĩ thú y | Hàng chờ khám, tiền sử bệnh, thuốc còn hàng | Cao | Cao |
| Lễ tân, nhân viên bán hàng | Tìm khách nhanh, lập phiếu ít bước, không tính tiền bằng tay | Trung bình | Cao |
| Khách hàng | Đặt lịch, xem lại kết quả khám, quyền lợi thành viên | Trung bình | Cao |
| Kế toán | Số liệu doanh thu khớp với tiền thực thu | Trung bình | Trung bình |

Hệ thống chưa có vai trò kế toán. Đây là một lý do khiến khoảng trống về thanh toán ([GAP-02](05-nghiem-thu-va-khoang-trong.md#khoảng-trống)) chưa được phát hiện khi thiết kế.

## Phạm vi

**Trong phạm vi:** 5 kịch bản gồm khách hàng online, tiếp nhận khách vãng lai, khám bệnh, tiêm phòng và bán thêm, quản trị.

**Ngoài phạm vi:** thanh toán trực tuyến, nhắc lịch qua tin nhắn, bảng lương, nhập hàng từ nhà cung cấp, giường lưu trú.
