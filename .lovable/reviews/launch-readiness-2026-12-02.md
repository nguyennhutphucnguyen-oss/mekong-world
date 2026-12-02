# Rà soát trước ra mắt — 02/12/2026

## Nguyên nhân lỗi /welcome
- Yêu cầu `getLegacyPiAccess` lúc 11:46:17 UTC trả lỗi `Test access expired or unavailable outside preview` từ `requireActiveAccount`, trước khi hàm xác minh Pi chạy.
- Phiên Cloud Auth vẫn hợp lệ (yêu cầu lấy user trả 200), nhưng phiên thử 30 phút của Khách thử 1 hết hạn lúc 10:59:54 UTC. Tài khoản thử vẫn bật. Không gia hạn ngầm hoặc nới kiểm tra host.
- Đọc hồ sơ trả 0 dòng vì giới hạn phiên thử đã hết; đây không phải hồ sơ bị xóa.
- Phần chặn ban đầu thay toàn trang bằng thông báo chung và không có đường đăng nhập lại. Đã phân biệt hết hạn / host từ chối / thử nghiệm bị tắt / lỗi kết nối, tự bỏ phiên cục bộ hết hạn và hiện màn đăng nhập. Lỗi mạng giữ phiên và có nền/logo, Thử lại, Đăng nhập lại.
- Log máy chủ dev không có dòng tương ứng do đường lỗi cũ không ghi console; kết luận dựa trên network chính request và dữ liệu phiên thật, sau đó tái hiện bằng phiên riêng.

## Dọn và hiệu năng
- Xóa 10 phần giao diện mẫu không có import: carousel, chart wrapper, form wrapper, input-otp, resizable, drawer, hover-card, menubar, navigation-menu, sidebar; xóa hook use-mobile chỉ dùng bởi sidebar.
- Xóa 9 dependency độc quyền các phần mẫu đó; giữ Recharts vì Founder Console, doanh nghiệp và thu nhập Pi đang dùng.
- Xóa PNG Mekong 2.04 MB sau khi chuyển sang WebP 91.4 KB (giảm ~95.5%, giữ 1104×1472) và ảnh sign-in @2x 225 KB không có người dùng. Giữ ảnh sign-in fallback đang dùng.
- Bỏ 13 nhóm style onboarding cũ; bỏ truy vấn ảnh quốc gia ở /welcome vì ảnh này không còn hiển thị. Home dùng dữ liệu onboarding sẵn có thay truy vấn country/language thứ hai; cache xác minh và hồ sơ 60 giây.
- Gộp màn lỗi/loading thành AccountStatus, thêm trạng thái chờ chuyển trang. TanStack Start đã tự tách code theo route; không thêm hệ thống routing mới.
- Không tìm thấy console.log/console.debug trong src; giữ console.error chẩn đoán cần thiết. Không xóa test, trang đang dùng, Founder Console, khách thử hay dữ liệu.
- Giữ các UI primitive còn lại và PriceConversion chưa có import: chưa xóa thêm vì cần kiểm tra đầy đủ style/helper/tài liệu liên quan. Giữ công cụ build, font emoji cục bộ và các dependency quản lý cấu hình.

## Cảnh báo
Kết quả truy xuất có 8 Warning và 1 Info, không khớp con số 7 trong giao diện:
1. Nhạc đã tắt vẫn phát trong tối đa 5 phút: signed URL đã cấp; giữ TTL hiện tại, không hứa thu hồi tức thì.
2. Ảnh địa điểm đã ẩn còn xem tối đa 5 phút: cùng cơ chế; giữ quyền ký URL và TTL.
3. Admin tự duyệt bình luận lấy điểm: database đã có trigger `guard_independent_comment_review` chặn chính tác giả sửa trạng thái/quyết định/metric; cần quét lại để cập nhật kết quả cũ, không bỏ trigger.
4. Founder tự duyệt business claim: đã thay hàm, chặn `_approve AND claimant=current user`; không sửa lịch sử. Đã xác nhận định nghĩa mới trong database. Kiểm thử giao dịch với role thật chưa chạy được vì kết nối sandbox không được SET ROLE authenticated; test được giữ, chỉ chạy khi có kết nối kiểm thử phù hợp, không cấp thêm quyền.
5. Ảnh hồ sơ bị gỡ còn xem tối đa 5 phút: giới hạn signed URL; giữ.
6. Link ảnh kiểm duyệt của admin còn dùng tối đa 5 phút sau thu hồi quyền: cùng giới hạn; giữ.
7. policy_versions đọc công khai: dữ liệu chính sách cần công khai; không đổi sang owner-only.
8. post_pins đọc công khai: giữ trong đợt này; nội dung bài vẫn qua RLS, nhưng metadata ghim cần rà soát khả năng lọc theo quyền xem bài trước khi ra mắt.
Info: ảnh địa điểm chính thức công khai là chủ ý; không khóa ảnh công khai.
Không có quét mới trong lượt này; không coi các cảnh báo đã được hệ thống đánh dấu giải quyết.

## Kiểm tra
- Luồng thật bằng khách thử riêng: đăng nhập mật khẩu → hồ sơ → lưu thật/đọc lại completion+consent → chúc mừng → Home/lời chào → reload giữ phiên; đổi VI/EN; kiểm tra 360/393/430px.
- /explore, /explore?category=food, /world, /integration?section=pi, /flow đều tải nội dung hiện có. Hồ sơ chưa hoàn tất vào Flow được đưa về bước hồ sơ.
- Cố tình hết hạn phiên thử riêng: quay về poster đăng nhập, không lặp lỗi trắng. Giả lập mất mạng: nền/logo tải, Thử lại và Đăng nhập lại hoạt động.
- Tài khoản thử riêng đã xóa sau kiểm tra; tài khoản thử của owner không bị sửa.
- Pi Browser thực trên Android/iOS và đăng nhập Pi SDK chưa kiểm tra trong sandbox; không thay logic Pi.
- Build/typecheck tự động mới nhất OK. Toàn bộ test được chạy; xem tóm tắt kết quả cuối trong chat. Test ngôn ngữ hiện có vẫn báo nhiều literal VI nằm ngoài từ điển; không bỏ test hay làm giả kết quả.
- Chưa xuất bản. Trước ra mắt cần xử lý test từ điển, kiểm tra Pi trên thiết bị, kiểm thử quyền duyệt độc lập và xem lại metadata ghim; các điều khiển đăng nhập thử vẫn giữ theo yêu cầu lượt này.
