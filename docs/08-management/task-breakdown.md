# Task Breakdown — AoraForum

## Ký hiệu

- **Size:** S = 1–2 giờ, M = nửa ngày, L = 1 ngày, XL = 2+ ngày
- **Priority:** P1 = bắt buộc, P2 = quan trọng, P3 = nice-to-have
- **Status:** `[ ]` = chưa, `[~]` = đang làm, `[x]` = xong

---

## Phase 2 — Social Layer (Target: Q3 2026)

### 2.1 Search nâng cao — Filter

| ID | Task | Size | Priority | Status |
|---|---|---|---|---|
| S2.1.1 | Thiết kế filter UI panel cho search screen | S | P1 | `[ ]` |
| S2.1.2 | Thêm params `filterTopic`, `filterMinVote`, `filterDateRange` vào `searchPosts()` | M | P1 | `[ ]` |
| S2.1.3 | Mở rộng Appwrite queries trong `post.service.js` với dynamic query builder | M | P1 | `[ ]` |
| S2.1.4 | Update `SearchInput` component để truyền filter params | S | P1 | `[ ]` |
| S2.1.5 | Viết test cases cho search filter | S | P2 | `[ ]` |

**Ước tính tổng:** 2–3 ngày

---

### 2.2 Bookmark

| ID | Task | Size | Priority | Status |
|---|---|---|---|---|
| S2.2.1 | Tạo collection `bookmarks` trong Appwrite (attributes + permissions + indexes) | S | P1 | `[ ]` |
| S2.2.2 | Viết `bookmark.service.js`: `addBookmark`, `removeBookmark`, `getBookmarks` | M | P1 | `[ ]` |
| S2.2.3 | Tạo `useBookmark.js` hook với optimistic update | M | P1 | `[ ]` |
| S2.2.4 | Thêm icon Bookmark lên `PostCard` (toggle state fill/outline) | S | P1 | `[ ]` |
| S2.2.5 | Thêm tab "Đã lưu" trong Profile screen | M | P1 | `[ ]` |
| S2.2.6 | Xử lý edge case: bookmark bài đã bị xoá | S | P2 | `[ ]` |

**Ước tính tổng:** 2–3 ngày

---

### 2.3 Nested Comments (Reply 1 cấp)

| ID | Task | Size | Priority | Status |
|---|---|---|---|---|
| S2.3.1 | Thêm field `parentCommentId` (optional string) vào collection `comments` | S | P1 | `[ ]` |
| S2.3.2 | Cập nhật `comment.service.js`: `getComments` trả về nested structure, `createReply` | L | P1 | `[ ]` |
| S2.3.3 | Tạo component `ReplyCard.jsx` | M | P1 | `[ ]` |
| S2.3.4 | Cập nhật `CommentCard.jsx` để hiển thị danh sách replies bên dưới | M | P1 | `[ ]` |
| S2.3.5 | Thêm nút "Trả lời" + input reply form | M | P1 | `[ ]` |
| S2.3.6 | Trigger notification cho author comment khi có reply mới | M | P1 | `[ ]` |
| S2.3.7 | Test nested comment render performance với nhiều replies | S | P2 | `[ ]` |

**Ước tính tổng:** 3–4 ngày

---

### 2.4 Follow User

| ID | Task | Size | Priority | Status |
|---|---|---|---|---|
| S2.4.1 | Tạo collection `follows` (followerId, followingId, createdAt) + indexes | S | P1 | `[ ]` |
| S2.4.2 | Viết `follow.service.js`: `followUser`, `unfollowUser`, `getFollowing`, `getFollowers` | M | P1 | `[ ]` |
| S2.4.3 | Tạo `useFollow.js` hook | S | P1 | `[ ]` |
| S2.4.4 | Thêm nút Follow/Unfollow trên Profile screen | S | P1 | `[ ]` |
| S2.4.5 | Thêm "Follow count" + "Follower count" vào Profile header | S | P2 | `[ ]` |
| S2.4.6 | Trigger `FOLLOW_POST` notification khi người được follow đăng bài | M | P1 | `[ ]` |
| S2.4.7 | Thêm "Following feed" tab hoặc filter trên Home screen | L | P2 | `[ ]` |

**Ước tính tổng:** 3–4 ngày

---

### 2.5 Direct Message (DM)

| ID | Task | Size | Priority | Status |
|---|---|---|---|---|
| S2.5.1 | Thiết kế schema `conversations` + `messages` collections | M | P1 | `[ ]` |
| S2.5.2 | Viết `message.service.js`: `getConversations`, `getMessages`, `sendMessage` | L | P1 | `[ ]` |
| S2.5.3 | Setup Appwrite Realtime subscription cho messages | L | P1 | `[ ]` |
| S2.5.4 | Tạo `useMessages.js` hook với realtime updates | L | P1 | `[ ]` |
| S2.5.5 | Tạo màn hình Inbox (danh sách conversations) | M | P1 | `[ ]` |
| S2.5.6 | Tạo màn hình Chat (thread messages với FlatList) | L | P1 | `[ ]` |
| S2.5.7 | Thêm icon Inbox vào tab navigation | S | P1 | `[ ]` |
| S2.5.8 | Xử lý unread count badge | M | P2 | `[ ]` |
| S2.5.9 | Report / block user trong DM | M | P2 | `[ ]` |

**Ước tính tổng:** 7–10 ngày

---

## Phase 3 — Game Tools (Target: Q1 2027)

### 3.1 Wiki DB — Resonator / Echo / Weapon

| ID | Task | Size | Priority | Status |
|---|---|---|---|---|
| S3.1.1 | Thiết kế schema cho `resonators`, `echoes`, `weapons` collections | M | P1 | `[ ]` |
| S3.1.2 | Nhập dữ liệu ban đầu (seed data) cho ~30 resonators | XL | P1 | `[ ]` |
| S3.1.3 | Nhập dữ liệu echoes + weapons | XL | P1 | `[ ]` |
| S3.1.4 | Viết `wiki.service.js`: `getResonators`, `getResonatorById`, tương tự cho echoes/weapons | L | P1 | `[ ]` |
| S3.1.5 | Tạo màn hình Wiki tab (list view) | M | P1 | `[ ]` |
| S3.1.6 | Tạo màn hình detail Resonator | L | P1 | `[ ]` |
| S3.1.7 | Tạo màn hình detail Echo | L | P1 | `[ ]` |
| S3.1.8 | Tạo màn hình detail Weapon | M | P1 | `[ ]` |
| S3.1.9 | Search trong Wiki | M | P2 | `[ ]` |
| S3.1.10 | Admin API để cập nhật wiki data khi game update | L | P2 | `[ ]` |

**Ước tính tổng:** 10–15 ngày

---

### 3.2 Tier List cộng đồng

| ID | Task | Size | Priority | Status |
|---|---|---|---|---|
| S3.2.1 | Thiết kế schema collection `tier_votes` | S | P1 | `[ ]` |
| S3.2.2 | Viết logic tính weighted tier list từ votes | M | P1 | `[ ]` |
| S3.2.3 | Tạo màn hình Tier List với hiển thị S/A/B/C/D rows | L | P1 | `[ ]` |
| S3.2.4 | Cho phép user vote tier cho từng resonator | M | P1 | `[ ]` |
| S3.2.5 | Hiển thị "% người chọn tier này" cho mỗi resonator | S | P2 | `[ ]` |
| S3.2.6 | Snapshot lịch sử tier list theo version game | M | P3 | `[ ]` |

**Ước tính tổng:** 4–6 ngày

---

### 3.3 Build Calculator

| ID | Task | Size | Priority | Status |
|---|---|---|---|---|
| S3.3.1 | Nghiên cứu + document damage formula của WuWa | M | P1 | `[ ]` |
| S3.3.2 | Viết calculation engine (pure JS, unit testable) | XL | P1 | `[ ]` |
| S3.3.3 | Tạo UI form nhập stats (ATK, CRIT Rate, CRIT DMG, etc.) | L | P1 | `[ ]` |
| S3.3.4 | Hiển thị breakdown kết quả (damage per hit, DPS estimate) | M | P1 | `[ ]` |
| S3.3.5 | Tích hợp với Wiki DB để chọn Resonator/Weapon | M | P1 | `[ ]` |
| S3.3.6 | Lưu build vào profile (collection `saved_builds`) | M | P2 | `[ ]` |
| S3.3.7 | So sánh 2 builds song song | L | P3 | `[ ]` |

**Ước tính tổng:** 7–10 ngày

---

### 3.4 Event Tracker

| ID | Task | Size | Priority | Status |
|---|---|---|---|---|
| S3.4.1 | Thiết kế schema collection `game_events` | S | P1 | `[ ]` |
| S3.4.2 | Tạo Admin UI để nhập event mới | L | P1 | `[ ]` |
| S3.4.3 | Viết `event.service.js`: `getActiveEvents`, `getUpcomingEvents` | M | P1 | `[ ]` |
| S3.4.4 | Tạo màn hình Events tab | M | P1 | `[ ]` |
| S3.4.5 | EventCard component với countdown timer | M | P1 | `[ ]` |
| S3.4.6 | Push notification nhắc event sắp kết thúc (Appwrite scheduled function) | L | P2 | `[ ]` |

**Ước tính tổng:** 4–6 ngày

---

## Tổng ước tính Phase 2

| Feature | Ước tính |
|---|---|
| Search nâng cao | 2–3 ngày |
| Bookmark | 2–3 ngày |
| Nested Comments | 3–4 ngày |
| Follow User | 3–4 ngày |
| Direct Message | 7–10 ngày |
| **Tổng Phase 2** | **~17–24 ngày làm việc** |

## Tổng ước tính Phase 3

| Feature | Ước tính |
|---|---|
| Wiki DB | 10–15 ngày |
| Tier List | 4–6 ngày |
| Build Calculator | 7–10 ngày |
| Event Tracker | 4–6 ngày |
| **Tổng Phase 3** | **~25–37 ngày làm việc** |

---

## Thứ tự ưu tiên thực hiện (Solo Dev)

### Phase 2 — Thứ tự đề xuất

```
Bước 1: Search nâng cao (ít risk, giá trị cao ngay)
Bước 2: Bookmark (đơn giản nhất, UX rõ)
Bước 3: Nested Comments (giá trị cộng đồng cao)
Bước 4: Follow User (prerequisite cho DM)
Bước 5: DM (complex nhất, để sau)
```

### Phase 3 — Thứ tự đề xuất

```
Bước 1: Wiki DB (foundation cho tất cả game tools)
Bước 2: Tier List (dựa trên Wiki DB, tương tác cao)
Bước 3: Event Tracker (quick win, giữ chân DAU)
Bước 4: Build Calculator (phức tạp nhất, giá trị cao nhất)
```

---

## Dependencies giữa features

```mermaid
graph TD
    WikiDB["Wiki DB\n(Resonators, Echoes, Weapons)"] --> TierList["Tier List"]
    WikiDB --> BuildCalc["Build Calculator"]
    FollowUser["Follow User"] --> DM["Direct Message"]
    NestedComments["Nested Comments"] --> DM
```
