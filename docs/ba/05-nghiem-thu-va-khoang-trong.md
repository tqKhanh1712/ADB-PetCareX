# 05. Nghiệm thu và khoảng trống

## Truy vết quy tắc đến kiểm thử

Test nằm ở [`api.test.js`](../../src/backend/test/api.test.js), chạy trên MySQL thật; dữ liệu thử được hoàn tác sau mỗi test.

| Quy tắc | Test tự động | Quy tắc | Test tự động |
|---|:-:|---|:-:|
| BR-01 Giờ hẹn, dịch vụ | – | BR-08 Không hạ hạng trong năm | ✔ |
| BR-02 Chủ thú cưng | ✔ | BR-09 Loại dịch vụ tiêm | ✔ |
| BR-03 Trạng thái phiếu | Chuyển "Đã khám" | BR-10 Giảm giá gói | – |
| BR-04 Kết quả khám | ✔ | BR-11 Số lượng, trừ kho | ✔ (trừ trả kho) |
| BR-05 Tổng hóa đơn | Phiếu khám | BR-12 Điều chuyển | – |
| BR-06 Điểm | ✔ | BR-13 Số điện thoại | – |
| BR-07 Đạt hạng | ✔ | BR-14 Đánh giá | – |
| BR-15 Giữ hạng cuối năm | ✔ | BR-16 Nhắc giữ hạng | ✔ |

Ngoài ra, 28 endpoint đọc dữ liệu và doanh thu theo ngày, tháng, quý, năm đều có test.

## Kịch bản nghiệm thu (UAT)

Ngày 31/12/2026, cả 16 ca đều **đạt** khi chạy tự động bằng trình duyệt trên database cục bộ. Ca ghi rõ "gọi API" hoặc "stored procedure" không đi qua giao diện. **Chưa có người dùng nghiệm thu.**

| Mã | Kịch bản | Kết quả mong đợi | Kết quả thực tế | Yêu cầu |
|---|---|---|---|---|
| UAT-01 | Tìm thức ăn cho mèo dưới 500.000 đồng | Chỉ hiện hàng còn trong kho, đúng khoảng giá | 11 sản phẩm, đều đúng loại, giá và còn hàng | FR-01 |
| UAT-02 | Mở lịch sử khám của một thú cưng | Lần khám mới nhất ở trên cùng | 2 lần khám, mới nhất ở trên cùng | FR-02 |
| UAT-03 | Đặt lịch ngày mai | Báo thành công; phiếu có trong hàng chờ của bác sĩ | Phiếu "Đã đặt lịch" xuất hiện trong hàng chờ | FR-03, FR-15 |
| UAT-04 | Đặt lịch vào giờ đã qua | Từ chối, nêu lý do | Từ chối: "Ngày hẹn phải lớn hơn thời điểm hiện tại." | FR-03 |
| UAT-05 | Tìm số điện thoại chưa có, tạo khách và thú cưng, lập phiếu khám | Hoàn tất trong một màn hình | Tạo khách, thú cưng và phiếu trong một màn hình; khách được 3 điểm | FR-06 đến FR-09 |
| UAT-06 | Đăng ký lại số điện thoại đã có | Từ chối, không tạo hồ sơ thứ hai | Từ chối: số điện thoại đã được đăng ký | FR-07 |
| UAT-07 | Lập phiếu ở chi nhánh khác chi nhánh mặc định | Hóa đơn thuộc đúng chi nhánh đã chọn | Hóa đơn thuộc CN003 như đã chọn | FR-09 |
| UAT-08 | Khách VIP lập phiếu khám 150.000 đồng | Vẫn là VIP, thêm 3 điểm | Vẫn là VIP, thêm 3 điểm | FR-09 |
| UAT-09 | Bác sĩ khám và ghi kết quả có ngày tái khám | Phiếu rời hàng chờ; khách xem được kết quả | Phiếu rời hàng chờ; lịch sử khám có chẩn đoán (đọc qua API) | FR-18, FR-02 |
| UAT-10 | Vào đúng ngày tái khám, bác sĩ mở trang chính | Thấy thú cưng trong danh sách tái khám | Thú cưng có trong danh sách tái khám (đổi ngày hẹn thành hôm nay để thử) | FR-14 |
| UAT-11 | Ghi kết quả lần hai cho cùng phiếu (gọi API) | Từ chối | Từ chối: "Phiếu này đã được khám xong rồi." | FR-18 |
| UAT-12 | So doanh thu tháng hiện tại với tổng các hóa đơn trong tháng | Hai số bằng nhau | Khớp: 621.000 đồng trên 4 hóa đơn | FR-20 |
| UAT-13 | Xem xếp hạng bác sĩ, tăng lương 10% cho người đứng đầu | Lương mới bằng 110% lương cũ | Lương 8.000.000 thành 8.800.000 đồng | FR-22, FR-23 |
| UAT-14 | Bán quá số lượng tồn kho (gọi stored procedure) | Từ chối, tồn kho không đổi | Từ chối: "Số Lượng sản phẩm tồn kho không đủ"; tồn kho giữ nguyên | FR-12 |
| UAT-15 | Khách VIP còn thiếu mốc mở trang chính, bấm "Đã hiểu", mở lại trang | Thấy số tiền còn thiếu, hạn chót và hạng sẽ xuống; lời nhắc không hiện lại | Lời nhắc không hiện lại, thanh tiến độ vẫn còn | FR-26, FR-27 |
| UAT-16 | Khách Thân thiết còn thiếu mốc dùng thêm dịch vụ cho đủ, không bấm "Đã hiểu" | Lời nhắc tự ẩn, thanh tiến độ báo đã đủ | Chi tiêu từ 1.695.000 đồng lên đủ mốc; lời nhắc tự ẩn | FR-26, FR-27 |

## Lỗi đã sửa nhờ đối chiếu quy tắc

| Lỗi | Tác động | Cách phát hiện |
|---|---|---|
| Khách khám tại quầy không được cộng điểm và chi tiêu, khách đặt online thì được | Khách mất quyền lợi | So sánh BR-06 giữa hai kênh |
| Khách VIP hoặc Thân thiết bị hạ hạng ở đơn đầu tiên trong năm | Mất khách trung thành | Thử BR-07 với khách VIP |
| Màn hình tại quầy luôn dùng một nhân viên cố định của chi nhánh 1 | Phiếu và doanh thu ghi sai chi nhánh | Theo dõi UC-02 từ màn hình đến database |
| Đặt lịch được cho thú cưng của người khác | Sai hồ sơ và hóa đơn | Thử ngoại lệ của UC-01 |
| Lễ tân ghi được kết quả khám | Sai trách nhiệm chuyên môn | Thử ngoại lệ của UC-03 |
| Không ghi được phiếu tiêm nào, vì hệ thống tìm dịch vụ tên "Tiêm Phòng" không có trong danh mục | Kịch bản 4 dừng ở bước đầu | Chạy từng bước của kịch bản |
| Tổng hợp tháng của giám đốc gồm cả ngày cuối tháng trước; giờ hẹn gợi ý là 2 giờ sáng thay vì 9 giờ, do lệch múi giờ | Số liệu tháng sai; khách dễ đặt nhầm giờ | Đối chiếu kỳ báo cáo với định nghĩa số liệu |
| Database chạy theo giờ UTC nên đặt được lịch vào giờ đã qua tới 7 tiếng | Lịch hẹn không thể thực hiện | Đối chiếu BR-01 với giờ Việt Nam khi thiết kế các đợt nhắc |
| Bán được số lượng âm, tổng hóa đơn âm | Sai tồn kho và doanh thu | Thử giá trị biên của BR-11 |

Lỗi màn hình tại quầy và giờ hẹn gợi ý được kiểm tra trên trình duyệt; giờ database được kiểm tra bằng tay. Các lỗi còn lại có test tự động.

## Khoảng trống

| Mã | Ưu tiên | Khoảng trống | Tác động | Đề xuất |
|---|:-:|---|---|---|
| GAP-01 | 1 | Không có đăng nhập và phân quyền; vai trò tự chọn ở trang đầu | Ai cũng xem được dữ liệu khách và sửa lương | Đăng nhập, kiểm tra vai trò ở API trước khi dùng thật |
| GAP-02 | 1 | Không có trạng thái thanh toán và hủy lịch. Hóa đơn phát sinh ngay khi đặt | Doanh thu và điểm gồm cả lịch khách không đến | Thêm "Chưa thu", "Đã thu", "Đã hủy"; chỉ tính doanh thu và điểm khi đã thu |
| GAP-03 | 1 | Tiêm phòng và bán hàng chưa có API và màn hình | Kịch bản 4 không dùng được | Làm theo quy trình đích ở [tài liệu 03](03-quy-trinh.md) |
| GAP-04 | 1 | Giảm giá gói không trừ vào hóa đơn; ghi gói mới thì phần trăm giảm bằng 0; không đổi được mũi lẻ thành gói | Khách không nhận được ưu đãi đã hứa | Chốt cách tính giá gói, sau đó sửa cách tính tổng tiền |
| GAP-05 | 2 | Không giới hạn số lịch mỗi khung giờ, không kiểm tra giờ mở cửa | Hai lịch trùng giờ, hoặc hẹn lúc 3 giờ sáng | Khai báo sức chứa mỗi khung giờ theo chi nhánh |
| GAP-06 | 2 | Điều chuyển nhân viên làm doanh thu cũ chuyển sang chi nhánh mới | Báo cáo quá khứ thay đổi | Lưu chi nhánh trên hóa đơn |
| GAP-07 | 2 | Lời nhắc giữ hạng chỉ hiện trong ứng dụng. Nếu database dừng đúng lúc xét hoặc nhắc, phải gọi procedure bằng tay | Khách không mở ứng dụng thì không biết | Gửi thêm qua email hoặc Zalo, vẫn giữ giới hạn hai lần mỗi năm; kiểm tra tác vụ bị lỡ |
| GAP-08 | 2 | Dòng hàng không lưu giá lúc bán | Đổi giá làm sai hóa đơn và doanh thu cũ | Lưu đơn giá vào từng dòng |
| GAP-09 | 2 | Chỉnh lương không giới hạn mức, không lưu người sửa | Không truy được sai sót | Giới hạn phần trăm, lưu lịch sử |
| GAP-10 | 3 | Đơn thuốc là văn bản tự do, không trừ kho | Tồn kho thuốc không khớp | Lưu đơn thuốc theo từng sản phẩm |
| GAP-11 | 3 | Màn hình đặt lịch hiện cả "Mua Hàng Trực Tiếp" và dịch vụ tiêm | Khách tạo được phiếu khám sai loại | Lọc theo loại dịch vụ |
| GAP-12 | 3 | Lỗi nghiệp vụ trả mã 500 như lỗi hệ thống | Khó phân biệt khi giám sát | Trả 400 hoặc 409 |
| GAP-13 | 3 | Số điện thoại chưa có ràng buộc duy nhất; dữ liệu mẫu có 6 số bị trùng | Tra cứu ra hai khách | Gộp hồ sơ trùng rồi thêm ràng buộc |
| GAP-14 | 3 | Tiền dùng kiểu `FLOAT`; mã mới bằng mã lớn nhất cộng 1 | Sai số; hai người thêm cùng lúc bị lỗi | `DECIMAL` và mã tự tăng |

**Câu hỏi cần giám đốc trả lời trước khi làm tiếp**
1. Khách đặt lịch rồi không đến thì xử lý hóa đơn thế nào?
2. Gói 6 và 12 mũi có giá bằng bao nhiêu lần một mũi lẻ? Khách trả một lần hay từng mũi?
3. Có gửi lời nhắc giữ hạng ra ngoài ứng dụng không, qua kênh nào?
