# Tài liệu phân tích nghiệp vụ PetCareX

> **English summary.** Business analysis of a pet clinic chain system with four user groups. It covers the business context, 27 functional requirements with their real implementation status, 16 business rules, 3 use cases, two BPMN 2.0 processes, a data dictionary, report definitions, 16 acceptance test cases and a gap analysis. Checking the rules against the running database exposed 9 defects, now fixed, and 14 open gaps.

| Tài liệu | Trả lời câu hỏi |
|---|---|
| [01. Bối cảnh và các bên liên quan](01-boi-canh.md) | Hệ thống phục vụ ai, giải quyết vấn đề gì |
| [02. Yêu cầu và quy tắc nghiệp vụ](02-yeu-cau.md) | Hệ thống phải làm gì, theo quy tắc nào, đã làm đến đâu |
| [03. Quy trình và use case](03-quy-trinh.md) | Công việc chạy qua những ai, theo thứ tự nào |
| [04. Dữ liệu và báo cáo](04-du-lieu-va-bao-cao.md) | Dữ liệu nghĩa là gì, con số trong báo cáo tính thế nào |
| [05. Nghiệm thu và khoảng trống](05-nghiem-thu-va-khoang-trong.md) | Điều gì đã được kiểm chứng, còn thiếu gì |

## Cách tài liệu được tạo ra

- **Nguồn yêu cầu:** 5 kịch bản nghiệp vụ của nhóm trong đồ án Cơ sở dữ liệu nâng cao. File gốc đã bị xóa khỏi repo nhưng còn trong lịch sử: `git show 114f7f7^:sql/Scenario.pdf > Scenario.pdf`.
- **Thời điểm:** viết **sau** khi phát triển, đối chiếu với code và database ngày 31/12/2026. Không có khách hàng thật; các bên liên quan là vai trò giả định.
- **Người thực hiện:** [@tqKhanh1712](https://github.com/tqKhanh1712). Hệ thống ban đầu và 5 kịch bản là sản phẩm của cả nhóm 4 người.
