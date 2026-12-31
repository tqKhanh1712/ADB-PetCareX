# 03. Quy trình và use case

Sơ đồ theo BPMN 2.0. Có thể mở file `.bpmn` bằng [bpmn.io](https://demo.bpmn.io) hoặc Camunda Modeler.

## Quy trình 1: Tiếp nhận và khám bệnh (hiện trạng)

![Quy trình tiếp nhận và khám bệnh](processes/exam-process.svg)

[File BPMN](processes/exam-process.bpmn). Gộp kịch bản 1, 2 và 3: khách đặt online và khách đến quầy đi chung một quy trình từ bước kiểm tra. Bước kiểm tra giờ hẹn chỉ áp dụng cho khách đặt online.

Quy trình chưa có bước thu tiền và hủy lịch, vì hệ thống chưa hỗ trợ ([GAP-02](05-nghiem-thu-va-khoang-trong.md#khoảng-trống)).

## Quy trình 2: Tiêm phòng và bán thêm (quy trình đích)

![Quy trình tiêm phòng và bán thêm](processes/vaccination-process.svg)

[File BPMN](processes/vaccination-process.bpmn). Đây là quy trình **mong muốn** theo kịch bản 4, chưa chạy được đầy đủ:

| Bước | Hiện trạng |
|---|---|
| Lập phiếu tiêm | Có trong database, chưa có màn hình |
| Giảm giá theo gói | Phần trăm được lưu nhưng không trừ vào tổng tiền |
| Trừ tồn kho | Có trong database, chưa có màn hình |
| Thu tiền | Chưa có |
| Cộng điểm, nâng hạng | Có, nhưng chạy ngay khi hóa đơn phát sinh tiền, trước khi thu |

Kịch bản gốc cho phép đổi một mũi lẻ đã ghi thành gói. Hiện hệ thống báo trùng ở bước này. Quy trình đích chuyển việc hỏi mua gói lên trước khi lập phiếu, nên không cần sửa phiếu đã ghi.

## UC-01: Đặt lịch khám online

| | |
|---|---|
| Tác nhân | Khách hàng |
| Tiền điều kiện | Khách có tài khoản và ít nhất một thú cưng |
| Kết quả | Có phiếu khám "Đã đặt lịch" và một hóa đơn |
| Yêu cầu, quy tắc | FR-03; BR-01, BR-02, BR-03, BR-05, BR-06 |

**Luồng chính**
1. Khách chọn thú cưng, chi nhánh, dịch vụ và giờ hẹn.
2. Hệ thống kiểm tra giờ hẹn, chủ thú cưng và dịch vụ của chi nhánh.
3. Hệ thống tạo hóa đơn, phiếu khám và báo thành công.

**Ngoại lệ**
- 2a. Giờ hẹn đã qua: "Ngày hẹn phải lớn hơn thời điểm hiện tại."
- 2b. Thú cưng của người khác: "Thú cưng không thuộc tài khoản này."
- 2c. Chi nhánh không có dịch vụ: "Chi nhánh này không cung cấp dịch vụ bạn chọn."

## UC-02: Tiếp nhận khách vãng lai

| | |
|---|---|
| Tác nhân | Lễ tân |
| Kết quả | Có phiếu khám "Chờ khám" tại chi nhánh của nhân viên tiếp nhận |
| Yêu cầu, quy tắc | FR-06 đến FR-09; BR-03, BR-05, BR-06, BR-13 |

**Luồng chính**
1. Lễ tân tìm khách theo số điện thoại.
2. Lễ tân chọn thú cưng, chi nhánh, nhân viên tiếp nhận và dịch vụ.
3. Hệ thống hiện giá tại chi nhánh để xác nhận.
4. Hệ thống tạo hóa đơn, phiếu khám và cộng điểm.

**Luồng thay thế**
- 1a. Khách mới: tạo hồ sơ khách, sau đó tạo hồ sơ thú cưng.

**Ngoại lệ**
- 1b. Số điện thoại đã đăng ký: hệ thống từ chối tạo hồ sơ thứ hai.
- 4a. Chi nhánh không có dịch vụ: hệ thống từ chối và nêu lý do.

## UC-03: Khám và ghi kết quả

| | |
|---|---|
| Tác nhân | Bác sĩ thú y |
| Tiền điều kiện | Phiếu ở trạng thái "Đã đặt lịch" hoặc "Chờ khám" |
| Kết quả | Phiếu "Đã khám"; khách xem được chẩn đoán và đơn thuốc |
| Yêu cầu, quy tắc | FR-14 đến FR-18; BR-03, BR-04 |

**Luồng chính**
1. Bác sĩ mở hàng chờ và chọn phiếu.
2. Hệ thống hiện các lần khám trước của thú cưng.
3. Bác sĩ tra thuốc còn hàng, nhập triệu chứng, chẩn đoán, đơn thuốc và ngày tái khám.
4. Hệ thống lưu kết quả và chuyển phiếu sang "Đã khám".

**Ngoại lệ**
- 3a. Thiếu triệu chứng hoặc chẩn đoán: màn hình yêu cầu nhập đủ.
- 4a. Phiếu đã có kết quả: "Phiếu này đã được khám xong rồi."
- 4b. Người ghi không phải bác sĩ: "Chỉ bác sĩ thú y được ghi kết quả khám."
