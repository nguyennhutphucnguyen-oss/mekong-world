# Kiểm tra đăng nhập, bình luận, Chuyến đi và hiệu năng — 02/12/2026

## Hoàn tất đã kiểm chứng
- Liên kết đăng nhập thử không bị dọn code xóa; commit faf1b7c đổi sang ẩn khi developerLoginAvailable không trả true. DEV_LOGIN_ENABLED hiện không tồn tại trong cấu hình, DEV_LOGIN_CODE còn. Tách quyền khách thử khỏi quyền developer chủ app, giữ kiểm tra cùng nguồn, slot bật, vai trò khách, giới hạn 5/10 phút và phiên 30 phút. Chủ app/Pi không đổi. Link ở dưới Pi; Khách thử 1/2 vẫn bật, mật khẩu không thay đổi. Chủ app tự nhập mật khẩu Khách thử 1; kiểm tra tự động dùng tài khoản cô lập.
- Rà đúng hai lượt dọn 9ad8430 và a63a0fe: không xác nhận được chức năng đang dùng nào bị xóa nhầm. Mười UI wrapper/hook sidebar không có consumer còn dùng; BeautyFlowSettings chỉ có import thừa, SmartShowcase đã bỏ theo yêu cầu; nền PNG được thay WebP.
- Bình luận dùng parent_id đã có, giao diện bong bóng, avatar ba mức, đường nối từ đúng cha, con cũ→mới, thu gọn con và nội dung, hành động dưới nội dung, báo cáo trong menu, không cây dừa; dịch không gọi lúc mở.
- Gửi trả lời đã duyệt hiện ngay, tải lại vẫn thấy. Chuông phản hồi/thích có nội dung ngắn, đếm chưa đọc, mở đúng comment và nháy sáng; đã xác nhận mark-read khi bắt đầu từ URL chưa chọn chính comment đó. Hai account cô lập, không sửa account thật.
- /journey chỉ bỏ TravelCare và Explore ở tiêu đề; giữ nút tạo hành trình. TravelCare còn tại /explore, /explore và các link Home còn. Đã kiểm tra signed-in/guest 360/393/430, máy tính 1280; không tràn ngang.
- 106 focused tests passed trước bổ sung mention; 4 real-DB notification tests passed gồm self-exclusion, grouping, muted preferences, RLS/mark read/client insertion rejection.

## Bổ sung thẻ tên cuối cùng
- Migration 0137 thêm reply_mention_user_id; trigger lấy user_id từ parent_id, không tin client, gốc/self null. Parent/user/post identity immutable. Không backfill nội dung cũ.
- UI lấy tên/handle hiện tại của cha và gắn một mention linked cho cross-account reply. Chip có thể xóa nhưng server luôn gắn đúng ID khi gửi. Không chèn tên vào body. Legacy prefix trùng tên cha hiện tại bị bỏ ở lớp hiển thị.
- Trigger comment bỏ duplicate text mention dành cho parent; chỉ một reply notice tới parent.
- Unit/UI tests cho root/self/cross mention đã pass. Real-DB bổ sung và phone chip-removal→submit cuối cùng bị dừng bởi hosted Cloud unreachable; không báo đã xác minh đầy đủ bước này.

## Giới hạn và việc còn chờ
- Auth/database hosted API không ổn định; cloud_status xác nhận database/auth-to-database unreachable lúc 14:58. Restart lần đầu bị hủy trước chạy do tin nhắn mới; lần thứ hai đã requested. Trạng thái sau đó còn starting, không thay instance size.
- Một fixture chính và actor phụ còn chờ dọn khi API hoạt động; không dọn bất kỳ account thật nào.
- /skill:database-pressure: snapshot 14:36 Tiny 70% memory, 25% disk, 25/60 connections, không exhaustion alert; API unreachable về sau nên không coi snapshot cũ là sức khỏe hiện tại. Report chi phí riêng đã ghi, không upgrade.
- Performance production baseline blocked: no local .output/dist; automatic hosted preview latest commit differs during running build, external host redirects to lovable.dev/login. Cần shared-preview link đọc được; không dùng dev số đo thay production và không chạy build thủ công/publish.
- Full suite trước mention: 851 pass, 1 known ui-copy literal failure, 11 skips. Full rerun cuối đang được kiểm tra; không sửa toàn bộ legacy dictionary ngoài scope.
- Hiệu năng còn nguyên task: baseline 4G production→fix targeted→measure again; virtualization/pagination/background lifecycle/bundle budgets chưa triển khai vì yêu cầu đo trước và các việc trước còn chờ Cloud.
