# Tổng quan sản phẩm — AoraForum

## 1. Giới thiệu

**AoraForum** là ứng dụng cộng đồng cross-platform (Android & iOS) dành riêng cho người chơi game **Wuthering Waves** tại thị trường Việt Nam. Ứng dụng kết hợp hai mô hình nội dung:

- **Forum UGC (User-generated Content):** Người chơi tạo bài viết, bình luận, bỏ phiếu — thảo luận meta, lore, event, hỏi đáp.
- **Community Wiki:** Nền tảng để cộng đồng đóng góp hướng dẫn, database nhân vật (Resonator), echo, vũ khí, và build guide.

---

## 2. Tầm nhìn (Vision)

> *Trở thành điểm đến trung tâm của cộng đồng Wuthering Waves Việt Nam — nơi người chơi mới tìm được câu trả lời, người chơi cũ chia sẻ kiến thức, và mọi thông tin game được cộng đồng kiểm chứng.*

---

## 3. Vấn đề đang giải quyết

| Vấn đề | Bối cảnh hiện tại |
|---|---|
| Thông tin phân tán | Người chơi VN phải tìm thông tin từ nhiều nguồn (Facebook Group, Discord, YouTube) — không có một nơi tập trung |
| Nội dung không được kiểm duyệt | Các group mạng xã hội thiếu cơ chế kiểm duyệt chất lượng — thông tin sai lan truyền nhanh |
| Barrier ngôn ngữ | Wiki quốc tế (WutheringWaves.gg, Fandom) hầu hết bằng tiếng Anh |
| Thiếu tương tác có cấu trúc | Discord/Zalo Group không hỗ trợ upvote, search, hay categorize nội dung theo chủ đề |

---

## 4. Đối tượng người dùng mục tiêu

| Phân khúc | Mô tả |
|---|---|
| **Người chơi mới** | Cần hướng dẫn cơ bản, build nhân vật đầu game, team synergy |
| **Người chơi mid-game** | Tìm kiếm thông tin meta, hướng dẫn tối ưu Echo/Resonator |
| **Content Creator** | Muốn chia sẻ guide, tier list, analysis với cộng đồng và nhận cộng đồng phản hồi |
| **Moderator / Wiki Contributor** | Đóng góp nội dung có chất lượng, kiểm duyệt bài viết của người khác |

**Địa lý:** Việt Nam (tiếng Việt là ngôn ngữ chính)
**Nền tảng:** Android (ưu tiên), iOS

---

## 5. Tính năng cốt lõi (Phase 1 — MVP)

### 5.1 Hệ thống Forum
- **Tạo bài viết** với Rich Content Editor hỗ trợ: đoạn văn, hình ảnh, video
- **Hệ thống chủ đề (Topic):** Phân loại bài viết theo category (vd: Guide, Lore, Meta, Hỏi đáp...)
- **Tìm kiếm bài viết** theo tiêu đề
- **Bỏ phiếu (Upvote/Downvote)** cho bài viết
- **Bình luận** với nhiều chế độ sắp xếp (Mới nhất, Cũ nhất, Liên quan)
- **Feed trang chủ** dạng timeline, phân trang vô tận (infinite scroll)

### 5.2 Hệ thống người dùng
- **Đăng ký / Đăng nhập** bằng email + mật khẩu
- **Hồ sơ cá nhân:** Avatar, bio, ngày sinh, giới tính, ID tài khoản game (UID)
- **Thống kê cá nhân:** Số bài đăng, tổng upvote/downvote nhận được
- **Phân quyền:** USER (mặc định) và MODERATOR

### 5.3 Kiểm duyệt nội dung
- **Luồng PENDING → PUBLISHED:** Mọi bài viết mới cần qua kiểm duyệt trước khi hiện lên feed
- **Hàng đợi kiểm duyệt** dành riêng cho Moderator (tab riêng)
- **Quyết định Duyệt / Từ chối** cho từng bài viết
- **Thông báo kết quả** tự động gửi đến tác giả

### 5.4 Thông báo đẩy (Push Notification)
- Thông báo khi bài viết được duyệt/từ chối
- Thông báo khi có bình luận mới trên bài viết của mình
- Thông báo hệ thống (maintenance, announcements)
- **Lọc thông báo** theo loại
- **Đánh dấu đã đọc** từng cái hoặc tất cả

---

## 6. Kiến trúc công nghệ (tóm tắt)

| Layer | Công nghệ |
|---|---|
| Mobile Client | Expo (React Native) — Android & iOS |
| Routing | Expo Router (file-based) |
| Backend as a Service | Appwrite (Database, Storage, Auth, Functions, Messaging) |
| Push Notifications | Firebase Cloud Messaging (Android) + Apple Push Notification Service (iOS) |
| Styling | NativeWind v4 (Tailwind CSS cho React Native) |
| State Management | React Context (Global) + Custom Hooks |

---

## 7. Phạm vi Phase tiếp theo (Roadmap Preview)

| Phase | Tính năng chính |
|---|---|
| Phase 2 | Search nâng cao (filter theo topic/vote), Bookmark bài viết, Comment nested (replies), Social (follow user, DM) |
| Phase 3 | Wiki Database (Resonator, Echo, Weapon), Tier List cộng đồng, Build Calculator, Event Tracker |

> Chi tiết xem tại [docs/08-management/roadmap.md](../08-management/roadmap.md)

---

## 8. Chỉ số thành công (Success Metrics)

| Metric | Target (6 tháng sau launch) |
|---|---|
| Người dùng đăng ký | ≥ 500 tài khoản |
| Bài viết được publish | ≥ 200 bài |
| Bình luận | ≥ 800 comments |
| Tỷ lệ bài qua kiểm duyệt | ≥ 70% |
| DAU / MAU ratio | ≥ 20% |
| Crash-free sessions | ≥ 99% |

---

*Cập nhật lần cuối: Tháng 4/2026 — Phase 1 hoàn thành*
