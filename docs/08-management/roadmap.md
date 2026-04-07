# Roadmap — AoraForum

## Tầm nhìn sản phẩm

AoraForum trở thành **nền tảng cộng đồng Wuthering Waves hàng đầu cho người dùng Việt Nam**, kết hợp forum thảo luận, wiki game, công cụ build hỗ trợ, và mạng xã hội nhẹ.

---

## Timeline tổng quan

```mermaid
timeline
    title AoraForum Product Roadmap
    section Q1 2026 — MVP
        Đăng bài + moderation : Post với rich text & media
                               : Moderation queue (Moderator role)
                               : Vote (upvote/downvote)
                               : Comment cơ bản
                               : Push notification
                               : Profile cơ bản
    section Q3 2026 — Social Layer
        Search nâng cao : Filter theo topic, vote, ngày
        Bookmark : Lưu bài viết yêu thích
        Nested comments : Reply comment (1 cấp)
        Follow user : Theo dõi người dùng khác
        Hệ thống DM : Nhắn tin riêng tư
    section Q1 2027 — Game Tools
        Wiki DB : Resonator / Echo / Weapon database
        Tier List cộng đồng : Bình chọn tier list
        Build Calculator : Tính damage, tối ưu build
        Event Tracker : Theo dõi event game đang diễn ra
```

---

## Phase 1 — MVP (Q1 2026) ✅ Hoàn thành

**Mục tiêu:** Nền tảng cộng đồng cơ bản, stable, moderated.

| Feature | Mô tả | Status |
|---|---|---|
| Auth | Đăng ký / đăng nhập email-password | ✅ Done |
| Post creation | Rich text + đính kèm ảnh/video | ✅ Done |
| Moderation | Duyệt bài trước khi published | ✅ Done |
| Voting | Upvote / downvote bài viết | ✅ Done |
| Comment | Bình luận phẳng (flat) | ✅ Done |
| Topics | Phân loại bài viết theo chủ đề | ✅ Done |
| Profile | Xem thông tin, avatar, lịch sử bài viết | ✅ Done |
| Push notification | Thông báo post mới, system notification | ✅ Done |
| Search | Tìm kiếm full-text theo tiêu đề/nội dung | ✅ Done |
| RBAC | User / Moderator / Admin roles | ✅ Done |

---

## Phase 2 — Social Layer (Q3 2026)

**Mục tiêu:** Tăng tương tác và giữ chân người dùng.

### 2.1 Search nâng cao — Filter

| Detail | Mô tả |
|---|---|
| **Scope** | Filter kết quả search theo topic / vote count / ngày đăng |
| **UI** | Thêm filter panel trong search screen |
| **Backend** | Mở rộng queries trong `post.service.js` với dynamic query builder |
| **Priority** | P1 — phục vụ trực tiếp trải nghiệm khám phá nội dung |

### 2.2 Bookmark

| Detail | Mô tả |
|---|---|
| **Scope** | Save bài viết, xem danh sách bookmarks trong profile |
| **DB** | Collection `bookmarks`: `{userId, postId, createdAt}` |
| **UI** | Icon bookmark trên PostCard; tab "Đã lưu" trong Profile |
| **Priority** | P1 |

### 2.3 Nested Comments (Reply 1 cấp)

| Detail | Mô tả |
|---|---|
| **Scope** | Reply vào comment (1 cấp, không đệ quy sâu) |
| **DB** | Thêm field `parentCommentId` vào collection `comments` |
| **UI** | Nút Reply dưới mỗi comment; hiển thị thread UI |
| **Notification** | Notify author khi có reply |
| **Priority** | P1 |

### 2.4 Follow User

| Detail | Mô tả |
|---|---|
| **Scope** | Follow/unfollow người dùng khác; nhận notification khi họ đăng bài |
| **DB** | Collection `follows`: `{followerId, followingId, createdAt}` |
| **Notification** | Push khi user được follow đăng bài mới (loại `FOLLOW_POST`) — đã có infrastructure sẵn |
| **UI** | Nút Follow trên profile; tab "Following" trên Home feed |
| **Priority** | P2 |

### 2.5 Direct Message (DM)

| Detail | Mô tả |
|---|---|
| **Scope** | Nhắn tin 1-1 giữa 2 người dùng |
| **DB** | Collections `conversations` + `messages` |
| **Realtime** | Appwrite Realtime subscription cho messages |
| **UI** | Tab Inbox; màn hình Chat |
| **Priority** | P2 |

---

## Phase 3 — Game Tools (Q1 2027)

**Mục tiêu:** Trở thành nền tảng công cụ game toàn diện cho WuWa players Việt.

### 3.1 Wiki DB (Resonator / Echo / Weapon)

| Detail | Mô tả |
|---|---|
| **Scope** | Database game data: nhân vật (Resonator), tiếng vang (Echo), vũ khí (Weapon) |
| **Data source** | Dữ liệu game official + cộng đồng đóng góp |
| **DB** | Collections: `resonators`, `echoes`, `weapons` với stats chi tiết |
| **UI** | Tab Wiki riêng; trang detail từng item; search trong wiki |
| **Priority** | P1 |

### 3.2 Tier List cộng đồng

| Detail | Mô tả |
|---|---|
| **Scope** | Người dùng bình chọn tier (S/A/B/C/D) cho Resonators; hiển thị aggregated tier list |
| **DB** | Collection `tier_votes`: `{userId, resonatorId, tier}` |
| **Logic** | Tính tier trung bình cộng đồng theo weighted votes |
| **UI** | Trang Tier List với drag-drop UI (nếu dùng bản cá nhân) hoặc hiển thị community average |
| **Priority** | P1 |

### 3.3 Build Calculator

| Detail | Mô tả |
|---|---|
| **Scope** | Tính toán damage output, stat optimization cho build Resonator |
| **Logic** | Client-side calculation dựa trên damage formulas của game |
| **UI** | Form nhập stats; hiển thị kết quả breakdown; lưu build |
| **Data** | Dựa vào Wiki DB (resonator stats, weapon buffs, echo set bonuses) |
| **Priority** | P2 |

### 3.4 Event Tracker

| Detail | Mô tả |
|---|---|
| **Scope** | Danh sách event đang active trong game + countdown |
| **Data** | Nhập tay bởi Admin hoặc sync từ WuWa API (nếu có) |
| **DB** | Collection `game_events`: `{name, description, startAt, endAt, banner}` |
| **UI** | Tab Events; card event với countdown timer; thông báo event sắp kết thúc |
| **Priority** | P2 |

---

## Điều kiện để chuyển Phase

### MVP → Phase 2

- Đạt 50 DAU (Daily Active Users) ổn định trong 2 tuần
- Không có bug critical nào open
- App store rating ≥ 4.0
- Codebase coverage test cơ bản đã có

### Phase 2 → Phase 3

- Đạt 200 DAU ổn định
- Follow feature hoạt động tốt (dữ liệu notification follow_post có traffic)
- Đủ nội dung cộng đồng để wiki có giá trị (ít nhất 100 bài đăng chất lượng)

---

## Features ngoài Roadmap (Cân nhắc tương lai)

| Feature | Lý do chưa prioritize |
|---|---|
| Leaderboard điểm đóng góp | Cần đủ user base trước |
| Stream / video riêng | Content hosting cost cao |
| Native iOS (không qua Expo) | Re-platform cost quá lớn |
| Web version | Tập trung mobile-first trước |
| Ads monetization | Ảnh hưởng UX, defer đến khi có 1000+ MAU |
