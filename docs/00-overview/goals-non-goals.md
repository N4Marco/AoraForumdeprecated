# Goals và Non-Goals — AoraForum

## 1. Goals (Mục tiêu)

### G1 — Nền tảng nội dung do cộng đồng tạo ra (UGC)
Cung cấp công cụ để bất kỳ người chơi Wuthering Waves nào cũng có thể tạo, chia sẻ, và đánh giá nội dung: hướng dẫn, phân tích, lore discussion, hỏi đáp.

### G2 — Kiểm soát chất lượng nội dung
Mọi bài viết phải đi qua luồng kiểm duyệt (PENDING → PUBLISHED) trước khi được hiển thị cho cộng đồng. Moderator có toàn quyền duyệt hoặc từ chối bài.

### G3 — Hệ thống tín hiệu chất lượng dân chủ
Vote (upvote/downvote) giúp cộng đồng tự lọc nội dung có giá trị. Không có cơ chế ẩn bài dựa trên vote — việc ẩn bài là quyết định của Moderator.

### G4 — Phân loại nội dung có hệ thống
Hệ thống Topic (chủ đề) giúp người dùng lọc và tìm kiếm nội dung theo category (Guide, Meta, Lore, Thảo luận...).

### G5 — Thông báo đúng người, đúng lúc
Người dùng nhận push notification khi có hành động liên quan trực tiếp đến họ (bình luận, duyệt bài, hệ thống).

### G6 — Cross-platform từ một codebase
Ứng dụng chạy native trên cả Android và iOS từ cùng một codebase Expo/React Native.

### G7 — Trải nghiệm người dùng mượt mà
Infinite scroll, skeleton loading, toast feedback, và animation mượt ngay cả trên thiết bị Android tầm trung.

---

## 2. Non-Goals (Ngoài phạm vi)

### NG1 — Nội dung chính thức từ Kuro Games
AoraForum **không** là kênh thông tin chính thức của Kuro Games. Tất cả nội dung đều là UGC từ cộng đồng.

### NG2 — Real-time chat / messaging (Phase 1)
Không có tính năng chat trực tiếp, live discussion thread, hay WebSocket-based real-time comments trong Phase 1.

### NG3 — Matchmaking / LFG (Looking For Group)
Ứng dụng không hỗ trợ ghép đội, tìm người chơi cùng, hay tournament bracket.

### NG4 — Tích hợp API game chính thức
Không fetch dữ liệu nhân vật thực từ account game của người dùng (game UID trên hồ sơ là self-reported).

### NG5 — Monetization (Phase 1)
Không có quảng cáo, premium membership, donation, hay virtual economy trong Phase 1.

### NG6 — Đa ngôn ngữ (Phase 1)
Ứng dụng chỉ hỗ trợ tiếng Việt trong Phase 1. Việc thêm tiếng Anh là optional trong Phase 3+.

### NG7 — Desktop / Web app (Phase 1)
Mặc dù Expo hỗ trợ web build, Phase 1 tập trung 100% vào mobile experience. Web build không được optimize.

---

## 3. Điều kiện thành công (Success Criteria)

| # | Tiêu chí | Đo lường bằng |
|---|---|---|
| SC-01 | Người dùng có thể tạo tài khoản, đăng nhập, tạo bài trong < 3 phút | Usability test (5 người dùng) |
| SC-02 | Bài viết mới hiện trên feed ≤ 5 giây sau khi được Moderator duyệt | Manual testing |
| SC-03 | Push notification đến thiết bị trong ≤ 30 giây sau trigger | Appwrite Messaging log |
| SC-04 | Tải feed trang chủ (10 bài đầu) trong ≤ 2 giây trên 4G | Performance test |
| SC-05 | Ứng dụng không crash khi scroll feed > 50 bài | Manual regression test |
| SC-06 | Moderator xử lý hàng đợi bài chờ duyệt trong < 24 giờ (SLA cộng đồng) | Appwrite dashboard |

---

## 4. Assumptions (Giả định)

- Quy mô Phase 1: ≤ 1,000 người dùng đồng thời — Free tier của Appwrite Cloud là đủ
- Moderator là những thành viên tin cậy được chỉ định thủ công bởi admin — không có cơ chế tự apply
- Người dùng có kết nối internet ổn định khi dùng app (offline mode không được thiết kế)
- Nội dung game (tên Resonator, Echo, vũ khí) viết theo chuẩn tiếng Anh của Kuro Games (không Việt hóa)

---

## 5. Constraints (Ràng buộc)

| Loại | Mô tả |
|---|---|
| **Kỹ thuật** | Giữ nguyên stack: Expo + React Native + Appwrite + Firebase |
| **Nhân sự** | Solo developer — tính năng phải đơn giản, maintainable |
| **Chi phí** | Ưu tiên Appwrite Cloud free tier; Firebase Spark plan |
| **Thời gian** | Phase 1 MVP đã hoàn thành (Q1/2026). Phase 2 target Q3/2026 |

---

*Cập nhật lần cuối: Tháng 4/2026*
