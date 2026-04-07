# User Stories — AoraForum

## Về tài liệu này

User Stories được viết theo chuẩn:
> **Là [role], tôi muốn [hành động] để [lợi ích mang lại]**

Mỗi story bao gồm **Acceptance Criteria (AC)** ở dạng checkbox kiểm tra.
Ưu tiên: **P1** (Must-have / Phase 1), **P2** (Phase 2), **P3** (Phase 3)

---

## Epic 1 — Xác thực người dùng

### US-01 — Đăng ký tài khoản
> Là **khách truy cập**, tôi muốn **tạo tài khoản bằng email và mật khẩu** để **có thể đăng bài, bình luận và vote trong cộng đồng**.

**Priority:** P1

**AC:**
- [ ] Form yêu cầu: email, mật khẩu (≥ 8 ký tự), username (3–20 ký tự)
- [ ] Hiển thị lỗi rõ ràng nếu email đã tồn tại
- [ ] Sau đăng ký thành công, user tự động được đăng nhập
- [ ] App xin quyền push notification ngay sau đăng nhập
- [ ] Không thể tạo hai tài khoản với cùng email

---

### US-02 — Đăng nhập
> Là **người dùng đã đăng ký**, tôi muốn **đăng nhập bằng email/mật khẩu** để **truy cập tài khoản từ bất kỳ thiết bị nào**.

**Priority:** P1

**AC:**
- [ ] Đăng nhập thành công chuyển thẳng vào Home
- [ ] Hiển thị thông báo lỗi nếu sai thông tin đăng nhập
- [ ] Session được giữ giữa các lần mở app (không cần đăng nhập lại)
- [ ] Đăng ký push token mới mỗi lần đăng nhập (để hỗ trợ đổi thiết bị)

---

### US-03 — Đăng xuất
> Là **người dùng đã đăng nhập**, tôi muốn **đăng xuất khỏi tài khoản** để **bảo vệ quyền riêng tư trên thiết bị chia sẻ**.

**Priority:** P1

**AC:**
- [ ] Nút Đăng xuất hiển thị trong tab Profile
- [ ] Sau đăng xuất, app redirect về Home (có thể tiếp tục lướt với guest mode)
- [ ] Session phía Appwrite bị xóa (không dùng lại được)

---

## Epic 2 — Forum & Bài viết

### US-04 — Duyệt feed bài viết
> Là **người dùng**, tôi muốn **xem danh sách bài viết mới nhất trên trang chủ** để **cập nhật tin tức và thảo luận mới nhất của cộng đồng**.

**Priority:** P1

**AC:**
- [ ] Feed hiển thị bài PUBLISHED, mới nhất trên đầu
- [ ] Mỗi PostCard hiển thị: tiêu đề, tên tác giả, avatar, topic, thời gian đăng, số upvote/downvote
- [ ] Infinite scroll: tải thêm 10 bài khi scroll đến cuối
- [ ] Hiển thị skeleton loader trong lúc load
- [ ] Có thể pull-to-refresh để tải lại từ đầu

---

### US-05 — Tạo bài viết với nội dung phong phú
> Là **người dùng đã đăng nhập**, tôi muốn **tạo bài viết với văn bản, hình ảnh và video** để **chia sẻ guide, phân tích, hoặc thông tin game một cách rõ ràng**.

**Priority:** P1

**AC:**
- [ ] Bắt buộc nhập tiêu đề và chọn topic trước khi đăng
- [ ] Editor hỗ trợ thêm block: paragraph, image, video
- [ ] Upload ảnh: chọn từ gallery hoặc chụp bằng camera
- [ ] Upload video: chọn từ gallery
- [ ] Giới hạn file: ảnh (JPEG, PNG), video (MP4, MOV, QuickTime)
- [ ] Sau khi đăng, bài ở trạng thái PENDING với toast confirm
- [ ] Nếu upload media thất bại, hiển thị lỗi và không tạo bài

---

### US-06 — Xóa bài viết của mình
> Là **người dùng**, tôi muốn **xóa bài viết đã đăng** để **loại bỏ nội dung không còn phù hợp**.

**Priority:** P1

**AC:**
- [ ] Nút xóa chỉ xuất hiện trên bài của chính user đó (trong tab Profile)
- [ ] Confirmation dialog trước khi xóa
- [ ] Sau khi xóa: post document bị xóa + media files trên Storage bị cleanup
- [ ] Bài biến mất khỏi danh sách profile ngay lập tức

---

## Epic 3 — Bình luận

### US-07 — Đọc bình luận
> Là **người dùng**, tôi muốn **đọc bình luận của bài viết** để **hiểu thêm context và ý kiến cộng đồng**.

**Priority:** P1

**AC:**
- [ ] Nhấn vào bài → vào màn Comments
- [ ] Danh sách comment có infinite scroll (10/trang, cursor-based)
- [ ] Mỗi CommentCard hiển thị: avatar, username, nội dung, thời gian, số upvote

---

### US-08 — Đăng bình luận
> Là **người dùng đã đăng nhập**, tôi muốn **đăng bình luận trên bài viết** để **tham gia thảo luận với cộng đồng**.

**Priority:** P1

**AC:**
- [ ] Input field ở cuối màn hình Comments
- [ ] Gửi bình luận thêm vào đầu danh sách (sort: Mới nhất)
- [ ] Không cho gửi comment trống

---

### US-09 — Sắp xếp bình luận
> Là **người dùng**, tôi muốn **sắp xếp bình luận theo tiêu chí khác nhau** để **đọc theo thứ tự phù hợp nhất với mình**.

**Priority:** P1

**AC:**
- [ ] 3 tùy chọn sort: Mới nhất (default), Cũ nhất, Liên quan (upvote nhiều nhất)
- [ ] Đổi sort → danh sách reset và tải lại từ đầu

---

## Epic 4 — Vote

### US-10 — Vote bài viết
> Là **người dùng đã đăng nhập**, tôi muốn **upvote hoặc downvote bài viết** để **phản ánh chất lượng nội dung và giúp cộng đồng lọc bài tốt**.

**Priority:** P1

**AC:**
- [ ] Nút upvote/downvote trên mỗi PostCard
- [ ] Số vote cập nhật ngay lập tức (optimistic UI)
- [ ] Nhấn lại cùng chiều: hủy vote (toggle off)
- [ ] Nhấn ngược chiều: chuyển vote
- [ ] Cooldown 400ms giữa hai lần nhấn liên tiếp
- [ ] Trạng thái vote được lưu và giữ khi reload

---

## Epic 5 — Tìm kiếm

### US-11 — Tìm kiếm bài viết theo từ khóa
> Là **người dùng**, tôi muốn **tìm kiếm bài bằng từ khóa** để **nhanh chóng tìm hướng dẫn hoặc thảo luận cụ thể mà không cần scroll feed**.

**Priority:** P1

**AC:**
- [ ] Thanh tìm kiếm trên màn Home
- [ ] Tìm kiếm full-text trên trường `title` của posts PUBLISHED
- [ ] Hiển thị EmptyState nếu không có kết quả

---

## Epic 6 — Thông báo

### US-12 — Nhận push notification
> Là **người dùng**, tôi muốn **nhận thông báo đẩy về các sự kiện liên quan** để **không bỏ lỡ reply, kết quả kiểm duyệt, hay thông báo hệ thống**.

**Priority:** P1

**AC:**
- [ ] Nhận noti khi: bài được duyệt, bài bị từ chối, có comment mới trên bài mình, bảo trì hệ thống
- [ ] Noti hiển thị trên lock screen và notification tray
- [ ] Tapping noti mở đúng màn hình liên quan

---

### US-13 — Quản lý thông báo trong app
> Là **người dùng**, tôi muốn **xem và quản lý thông báo trong app** để **kiểm soát những gì đã đọc**.

**Priority:** P1

**AC:**
- [ ] Tab Notification có badge số thông báo chưa đọc
- [ ] Danh sách thông báo có infinite scroll
- [ ] Lọc theo loại: Tất cả, Follow, Podcaster, Hệ thống
- [ ] Nhấn vào từng noti: đánh dấu đã đọc
- [ ] Nút "Đọc tất cả": đánh dấu tất cả là đã đọc
- [ ] NotificationCard hiển thị: icon loại, nội dung, thời gian, trạng thái read/unread

---

## Epic 7 — Hồ sơ cá nhân

### US-14 — Xem hồ sơ cá nhân
> Là **người dùng đã đăng nhập**, tôi muốn **xem thống kê và thông tin hồ sơ của mình** để **theo dõi hoạt động trong cộng đồng**.

**Priority:** P1

**AC:**
- [ ] Hiển thị: avatar, username, bio, role badge
- [ ] Thống kê: tổng bài, số bài published, tổng upvote nhận, tổng downvote nhận
- [ ] Danh sách tất cả bài viết của mình (kể cả PENDING)

---

### US-15 — Chỉnh sửa hồ sơ
> Là **người dùng đã đăng nhập**, tôi muốn **cập nhật thông tin hồ sơ** để **cộng đồng biết thêm về mình**.

**Priority:** P1

**AC:**
- [ ] Có thể chỉnh sửa: bio, ngày sinh, giới tính, game UID
- [ ] Thay avatar: chọn từ gallery → upload → cập nhật ngay
- [ ] Lưu thành công hiển thị toast xác nhận

---

## Epic 8 — Kiểm duyệt

### US-16 — Xem hàng đợi kiểm duyệt
> Là **moderator**, tôi muốn **xem danh sách bài đang chờ duyệt** để **xử lý kịp thời, không để bài chờ quá lâu**.

**Priority:** P1

**AC:**
- [ ] Tab Moderate chỉ hiển thị với role MODERATOR
- [ ] Danh sách PENDING posts, sắp xếp cũ nhất trước (FIFO)
- [ ] Phân trang offset-based 7 bài/trang với UI page number
- [ ] Mỗi ModerationCard hiển thị: tiêu đề, tác giả, topic, thời gian tạo

---

### US-17 — Duyệt hoặc từ chối bài viết
> Là **moderator**, tôi muốn **xem toàn bộ nội dung bài và đưa ra quyết định duyệt/từ chối** để **đảm bảo chất lượng nội dung trên platform**.

**Priority:** P1

**AC:**
- [ ] Màn review hiển thị full nội dung bài: tiêu đề, text blocks, ảnh, video
- [ ] Nút "Duyệt" và "Từ chối" đều yêu cầu modal xác nhận
- [ ] Sau khi quyết định: bài biến khỏi queue, tác giả nhận notification
- [ ] Nếu bài đã không còn trong queue: hiển thị thông báo và refresh

---

## Epic 9 — Phase 2 Stories (Preview)

### US-18 — Bookmark bài viết
> Là **người dùng**, tôi muốn **lưu bài viết vào danh sách bookmark** để **đọc lại sau mà không cần search lại**.
**Priority:** P2

### US-19 — Reply comment
> Là **người dùng**, tôi muốn **reply một comment cụ thể** để **cuộc thảo luận có cấu trúc nested rõ ràng hơn**.
**Priority:** P2

### US-20 — Search nâng cao
> Là **người dùng**, tôi muốn **lọc kết quả search theo topic và sort theo vote/date** để **tìm đúng loại nội dung mình cần**.
**Priority:** P2

### US-21 — Follow người dùng khác
> Là **người dùng**, tôi muốn **follow content creator yêu thích** để **nhận thông báo khi họ đăng bài mới**.
**Priority:** P2

---

## Tổng kết User Stories theo Phase

| Phase | Epic | Số stories | Status |
|---|---|---|---|
| Phase 1 | Auth | 3 | ✅ Hoàn thành |
| Phase 1 | Forum/Post | 3 | ✅ Hoàn thành |
| Phase 1 | Comment | 3 | ✅ Hoàn thành |
| Phase 1 | Vote | 1 | ✅ Hoàn thành |
| Phase 1 | Search | 1 | ✅ Hoàn thành |
| Phase 1 | Notification | 2 | ✅ Hoàn thành |
| Phase 1 | Profile | 2 | ✅ Hoàn thành |
| Phase 1 | Moderation | 2 | ✅ Hoàn thành |
| Phase 2 | Social + UX | 4 | 🔜 Planned |
| Phase 3 | Wiki + Tools | TBD | 📋 Backlog |
