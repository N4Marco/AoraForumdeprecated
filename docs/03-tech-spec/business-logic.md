# Business Logic — AoraForum

## Tổng quan

Tài liệu này mô tả các quy tắc nghiệp vụ cốt lõi của AoraForum: state machines, RBAC (Role-Based Access Control), voting logic, và notification triggers.

---

## 1. Post Lifecycle (State Machine)

```mermaid
stateDiagram-v2
    [*] --> PENDING : User tạo bài viết\n(createPost)
    PENDING --> PUBLISHED : Moderator duyệt\n(action = accept)
    PENDING --> DELETED : Moderator từ chối\n(action = deny)
    PUBLISHED --> DELETED : Owner xóa bài\n(deletePost)
    PENDING --> DELETED : Owner xóa bài\n(deletePost)
    DELETED --> [*]
```

**Quy tắc:**
- Mọi bài viết mới **bắt buộc** đi qua trạng thái PENDING trước
- Chỉ bài PUBLISHED mới hiển thị trên feed trang chủ và search
- Khi bị từ chối (deny): document bị **xóa hoàn toàn** (hard delete), không giữ lại
- Media files (ảnh, video) bị xóa trên Appwrite Storage khi post bị delete
- Thống kê user (`publishedPostsQty`, `publishedUpVoteQty`) chỉ tính bài PUBLISHED

---

## 2. RBAC — Phân quyền theo Role

### 2.1 Roles

| Role | Mô tả | Cấp bởi |
|---|---|---|
| `USER` | Người dùng thông thường — mặc định | Hệ thống (inject client-side nếu không có record) |
| `MODERATOR` | Có quyền kiểm duyệt bài viết | Admin cấp thủ công qua Appwrite Console |

### 2.2 Ma trận quyền

| Hành động | Guest | USER | MODERATOR |
|---|:---:|:---:|:---:|
| Xem feed bài PUBLISHED | ✓ | ✓ | ✓ |
| Xem bài PENDING | ✗ | ✗ | ✓ |
| Tạo bài viết | ✗ | ✓ | ✓ |
| Xóa bài của mình | ✗ | ✓ | ✓ |
| Vote bài | ✗ | ✓ | ✓ |
| Bình luận | ✗ | ✓ | ✓ |
| Xóa bình luận của mình | ✗ | ✓ | ✓ |
| Duyệt / Từ chối bài | ✗ | ✗ | ✓ |
| Xem tab Moderate | ✗ | ✗ | ✓ |
| Xem thông báo của mình | ✗ | ✓ | ✓ |
| Chỉnh sửa profile | ✗ | ✓ | ✓ |

### 2.3 Kiểm tra role phía client

```js
// app/(tabs)/_layout.jsx
const isModerator = serverUser?.userRole?.role?.name === 'MODERATOR'
// Tab Moderate chỉ render nếu isModerator = true
```

### 2.4 Kiểm tra role phía server (Appwrite Function)

```js
// Trong Function /posts/review
const userDoc = await db.getDocument(usersCollectionId, userId)
if (userDoc.userRole?.role?.name !== 'MODERATOR') {
  throw new Error('Unauthorized: MODERATOR role required')
}
```

---

## 3. Voting Logic

### 3.1 Vote State Machine

```mermaid
stateDiagram-v2
    [*] --> NO_VOTE : User chưa vote
    NO_VOTE --> UPVOTED : action = upVote\n(+1 upVoteQty)
    NO_VOTE --> DOWNVOTED : action = downVote\n(+1 downVoteQty)
    UPVOTED --> NO_VOTE : action = upVote lại\n(toggle off, -1 upVoteQty)
    UPVOTED --> DOWNVOTED : action = downVote\n(-1 upVote, +1 downVote)
    DOWNVOTED --> NO_VOTE : action = downVote lại\n(toggle off, -1 downVoteQty)
    DOWNVOTED --> UPVOTED : action = upVote\n(-1 downVote, +1 upVote)
```

### 3.2 Quy tắc Vote

1. **Mỗi user chỉ có 1 vote record cho mỗi post** — constraint ở level DB
2. **Optimistic UI:** UI cập nhật ngay khi user nhấn, không chờ server response
3. **Cooldown 400ms:** Debounce giữa hai lần click — tránh spam API. Implement bằng `useRef` timestamp trong `usePostVote`
4. **Rollback on error:** Nếu server trả lỗi, UI rollback về trạng thái trước đó + hiện toast
5. **Business rule — không vote bài của mình:** *Hiện chưa enforce — là enhancement Phase 2*

### 3.3 Counter Updates

Khi vote xảy ra, Appwrite Function cập nhật **2 nơi đồng thời:**
- `votes` table: thêm/xóa/sửa vote record
- `posts` table: `upVoteQty` và/hoặc `downVoteQty` (integer counters)
- `users` table: `publishedUpVoteQty` / `publishedDownVoteQty` của creator (statistics)

---

## 4. Notification Triggers

### 4.1 Ma trận Trigger

| Sự kiện | Trigger by | Loại noti | Recipient | Actor |
|---|---|---|---|---|
| Bài viết được duyệt | Moderator approve | `SYSTEM_POST_APPROVED` | Post creator | null |
| Bài viết bị từ chối | Moderator deny | `SYSTEM_POST_REJECTED` | Post creator | null |
| Comment mới trên bài | User comment | `COMMENT_POST` | Post creator | Commenter |
| Reply comment | User reply | `REPLY` | Comment owner | Replier |
| Bài bị upvote | User vote | `LIKE_POST` | Post creator | Voter |
| Comment bị upvote | User vote | `LIKE_COMMENT` | Comment creator | Voter |
| Người follow đăng bài | Post published | `FOLLOW_POST` | Followers | Author |
| Podcaster đăng bài | Post published | `PODCASTER_POST` | Subscribers | Podcaster |
| Bảo trì hệ thống | Admin broadcast | `SYSTEM_MAINTENANCE` | All users | null |

### 4.2 Notification Grouping

Để tránh spam notification cùng loại (vd: 100 người upvote cùng 1 bài), hệ thống group notifications:

- `groupKey` = `"{type}_{postId}"` hoặc `"{type}_{commentId}"`
- Khi có trigger mới cho cùng `groupKey`:
  - `count += 1`
  - `lastActors[]` push username actor mới (giữ tối đa 3)
  - `isRead` reset về `false`
  - `$updatedAt` cập nhật → notification nổi lên đầu feed

**Ví dụ hiển thị:** "Jinhsi_Main và 4 người khác đã upvote bài viết của bạn"

### 4.3 Push Notification vs In-App Notification

- **In-app notification:** Luôn tạo document trong `notifications` collection
- **Push notification:** Appwrite Messaging gửi đi với mỗi event — đến device kể cả khi app đóng
- Khi user mở app và vào tab Notification: `markAsRead` được gọi

---

## 5. Content Moderation Policy

### 5.1 Luồng kiểm duyệt

```
Tạo bài (PENDING)
  → Moderator nhận - vào queue
    → Quyết định trong vòng 24 giờ (SLA cộng đồng không chính thức)
      → Duyệt: PUBLISHED, notify creator
      → Từ chối: Hard delete, notify creator với lý do (nếu có)
```

### 5.2 Tiêu chí duyệt bài (hướng dẫn cho Moderator)

| Tiêu chí | Duyệt | Từ chối |
|---|---|---|
| **Liên quan** | Nội dung về Wuthering Waves | Hoàn toàn off-topic |
| **Chất lượng** | Có thông tin hữu ích, đọc được | Chỉ có memes, spam, nội dung vô nghĩa |
| **Ngôn ngữ** | Tiếng Việt (hoặc tiếng Anh có giải thích) | Ngôn ngữ không phù hợp, toxic |
| **Media** | Ảnh/video liên quan đến nội dung | Ảnh không liên quan, NSFW |
| **Duplicate** | Độc đáo hoặc góc nhìn mới | Trùng lặp hoàn toàn bài đã có |

### 5.3 Không có Appeal Process (Phase 1)

Người dùng bị từ chối bài **không có cơ chế appeal** trong Phase 1. Đây là known limitation — Phase 2 có thể thêm "lý do từ chối" trong notification content.

---

## 6. Media Upload Rules

| Rule | Chi tiết |
|---|---|
| **MIME whitelist** | `image/jpeg`, `image/png`, `video/mp4`, `video/quicktime`, `video/x-m4v`, `video/mov` |
| **Max file size** | 50MB per file (Appwrite Storage limit) |
| **Upload order** | Sequential (không parallel) — tránh overload trên thiết bị tầm trung |
| **Cleanup on failure** | Nếu upload file thứ N thất bại: `Promise.allSettled(deleteFile(fileId))` cho tất cả file đã upload |
| **File naming** | Giữ nguyên `asset.fileName` từ expo-image-picker |
| **URL generation** | `storage.getFileViewURL(storageId, fileId)` — URL public, không hết hạn |

---

## 7. Pagination Strategy

| Screen | Loại | Config | Lý do |
|---|---|---|---|
| Home feed | Cursor-based | cursor = last `$id`, pageSize = 10 | Ổn định khi có insert mới — không bị missing/duplicate |
| Profile posts | Cursor-based | cursor = last `$id`, pageSize = 10 | Tương tự |
| Notification feed | Cursor-based | cursor = last `$id`, pageSize = 10 | Order by `$updatedAt` — cursor đảm bảo stable |
| Comments | Cursor-based | cursor = last `$id`, pageSize = 10 | Sort thay đổi theo user — reset khi đổi sort |
| Moderation queue | Offset-based | pageSize = 7, với UI page numbers | Queue là finite set, Moderator cần nhảy trang nhanh |
| Search results | Limit-based (no pagination) | limit = 100 | Search nhỏ, không cần lazy load |
