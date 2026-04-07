# Database Design — AoraForum

## Tổng quan

AoraForum sử dụng Appwrite Database (TablesDB) với 6 collections chính. Appwrite tự động thêm các metadata fields: `$id`, `$createdAt`, `$updatedAt`, `$collectionId`, `$databaseId`, `$permissions`.

---

## ERD (Entity Relationship Diagram)

```mermaid
erDiagram
    USERS {
        string $id PK
        string accountId UK
        string username UK
        string email
        string avatar
        string bio
        string dateOfBirth
        string sex
        string gameAccountID
        int totalPosts
        int publishedPostsQty
        int publishedUpVoteQty
        int publishedDownVoteQty
    }

    USER_ROLES {
        string $id PK
        string role FK
        string user FK
    }

    ROLES {
        string $id PK
        string name
        string description
    }

    POSTS {
        string $id PK
        string title
        json contentRaw
        string status
        int upVoteQty
        int downVoteQty
        string creator FK
        string topic FK
    }

    TOPICS {
        string $id PK
        string name
        string description
        string icon
    }

    COMMENTS {
        string $id PK
        string content
        int upVoteQty
        int downVoteQty
        string parentId
        string post FK
        string creator FK
    }

    VOTES {
        string $id PK
        int voteValue
        string post FK
        string user FK
    }

    NOTIFICATIONS {
        string $id PK
        string type
        boolean isRead
        string readAt
        string content
        int count
        json lastActors
        string groupKey
        string recipient FK
        string actor FK
        string post FK
        string comment FK
    }

    USERS ||--o{ POSTS : "creator"
    USERS ||--o{ COMMENTS : "creator"
    USERS ||--o{ VOTES : "user"
    USERS ||--o{ NOTIFICATIONS : "recipient"
    USERS ||--o{ NOTIFICATIONS : "actor"
    USERS ||--o| USER_ROLES : "has"
    USER_ROLES }o--|| ROLES : "role"
    POSTS }o--|| TOPICS : "topic"
    POSTS ||--o{ COMMENTS : "post"
    POSTS ||--o{ VOTES : "post"
    POSTS ||--o{ NOTIFICATIONS : "post"
    COMMENTS ||--o{ NOTIFICATIONS : "comment"
    COMMENTS ||--o{ COMMENTS : "parentId (self-ref)"
```

---

## Collection: `users`

> Lưu thông tin hồ sơ công khai của người dùng. Tách biệt với Appwrite Auth account.

| Field | Type | Required | Unique | Mô tả |
|---|---|:---:|:---:|---|
| `accountId` | String | ✓ | ✓ | Appwrite Auth `$id` — liên kết với Auth account |
| `username` | String | ✓ | ✓ | Tên hiển thị, 3–20 ký tự |
| `email` | String | ✓ | ✓ | Email đăng ký |
| `avatar` | String | ✓ | — | URL ảnh đại diện (Appwrite Storage hoặc URL mặc định) |
| `bio` | String | — | — | Giới thiệu ngắn |
| `dateOfBirth` | String | — | — | Ngày sinh (ISO 8601 string) |
| `sex` | String | — | — | Giới tính: `'male'` \| `'female'` \| `'other'` |
| `gameAccountID` | String | — | — | UID game Wuthering Waves (self-reported) |
| `totalPosts` | Integer | ✓ | — | Tổng số bài đã tạo (kể cả PENDING) |
| `publishedPostsQty` | Integer | ✓ | — | Số bài đã được publish |
| `publishedUpVoteQty` | Integer | ✓ | — | Tổng upvote nhận được trên các bài published |
| `publishedDownVoteQty` | Integer | ✓ | — | Tổng downvote nhận được |
| `votes` | Relationship (1:N) | — | — | Expand sang `votes` collection (lazy) |
| `userRole` | Relationship (1:1) | — | — | Expand sang `userRoles` |

**Indexes:** `accountId` (unique), `username` (unique)

**Permissions:** Read = `any`; Write = `user:{$id}` (chỉ owner)

---

## Collection: `posts`

> Bài viết trong forum. Trạng thái PENDING chờ kiểm duyệt, PUBLISHED hiển thị trên feed.

| Field | Type | Required | Mô tả |
|---|---|:---:|---|
| `title` | String | ✓ | Tiêu đề bài viết (full-text search index) |
| `contentRaw` | String (JSON) | ✓ | Nội dung dạng block: `{blocks: [{type, content?: string, fileId?: string}]}` |
| `status` | Enum | ✓ | `'PENDING'` \| `'PUBLISHED'` |
| `upVoteQty` | Integer | ✓ | Tổng số upvote, default = 0 |
| `downVoteQty` | Integer | ✓ | Tổng số downvote, default = 0 |
| `creator` | Relationship (N:1) | ✓ | Reference đến `users.$id` |
| `topic` | Relationship (N:1) | ✓ | Reference đến `topics.$id` |

**Computed field (client-side):** `userVote: 'upVote' | 'downVote' | null` — được merge sau khi fetch (xem data-flow.md)

**Indexes:** `status` (allow search), `$createdAt` (order), `title` (full-text)

**Permissions:** Read = `any`; Create = `users`; Update/Delete = qua Appwrite Function (server key)

**contentRaw block types:**
```json
[
  { "type": "paragraph", "content": "text content here" },
  { "type": "image",     "fileId": "appwrite_file_id" },
  { "type": "video",     "fileId": "appwrite_file_id" }
]
```

---

## Collection: `comments`

> Bình luận trên bài viết. Hỗ trợ nested replies qua `parentId`.

| Field | Type | Required | Mô tả |
|---|---|:---:|---|
| `content` | String | ✓ | Nội dung bình luận (plain text) |
| `upVoteQty` | Integer | ✓ | Upvote count, default = 0 |
| `downVoteQty` | Integer | ✓ | Downvote count, default = 0 |
| `parentId` | String | — | `$id` của comment cha — null = top-level comment |
| `post` | Relationship (N:1) | ✓ | Reference đến `posts.$id` |
| `creator` | Relationship (N:1) | ✓ | Reference đến `users.$id` |

**Indexes:** `post` (filter), `$createdAt` (order), `upVoteQty` (order for relevant sort)

**Permissions:** Read = `any`; Create = `users`; Update/Delete = `user:{creator.$id}`

---

## Collection: `topics`

> Danh mục phân loại bài viết. Data do admin quản lý, không cho user tạo mới.

| Field | Type | Required | Mô tả |
|---|---|:---:|---|
| `name` | String | ✓ | Tên danh mục (vd: "Guide", "Meta", "Lore", "Hỏi đáp") |
| `description` | String | — | Mô tả ngắn về danh mục |
| `icon` | String | — | Icon identifier hoặc emoji |

**Permissions:** Read = `any`; Write = chỉ admin (qua Appwrite Console)

**Dữ liệu mẫu:**

| name | description | icon |
|---|---|---|
| Guide | Hướng dẫn nhân vật, build, team | 📖 |
| Meta | Phân tích meta game, tier list | ⚔️ |
| Lore | Thảo luận câu chuyện, lore WuWa | 📜 |
| Hỏi đáp | Q&A, hỏi thông tin nhanh | ❓ |
| News | Tin tức, update, sự kiện | 📢 |
| Showcase | Chia sẻ thành tích, gameplay | 🎮 |

---

## Collection: `notifications`

> Thông báo gửi đến người dùng. Hỗ trợ grouped notifications (nhiều actor cùng action).

| Field | Type | Required | Mô tả |
|---|---|:---:|---|
| `type` | Enum | ✓ | Xem bảng notification types bên dưới |
| `isRead` | Boolean | ✓ | Trạng thái đọc, default = `false` |
| `readAt` | String | — | ISO timestamp khi đọc |
| `content` | String | ✓ | Nội dung hiển thị cho user |
| `count` | Integer | ✓ | Số lần hành động xảy ra (để group), default = 1 |
| `lastActors` | String Array | — | Username của những actor gần nhất |
| `groupKey` | String | — | Key để group notification cùng loại cùng object |
| `recipient` | Relationship (N:1) | ✓ | User nhận thông báo |
| `actor` | Relationship (N:1) | — | User thực hiện hành động (null cho system) |
| `post` | Relationship (N:1) | — | Post liên quan |
| `comment` | Relationship (N:1) | — | Comment liên quan |

**Notification Types:**

| Type | Trigger | Actor | Mô tả |
|---|---|---|---|
| `FOLLOW_POST` | User được follow đăng bài | Author | Bài mới từ người bạn follow |
| `PODCASTER_POST` | Podcaster đăng bài | Podcaster | Bài từ podcaster bạn theo dõi |
| `COMMENT_POST` | Có comment mới trên bài | Commenter | "[X] đã bình luận bài viết của bạn" |
| `REPLY` | Có reply trên comment | Replier | "[X] đã trả lời bình luận của bạn" |
| `LIKE_POST` | Bài được upvote | Voter | "[X] đã upvote bài viết của bạn" |
| `LIKE_COMMENT` | Comment được upvote | Voter | "[X] đã upvote bình luận của bạn" |
| `SYSTEM_POST_APPROVED` | Moderator duyệt bài | null (system) | "Bài viết '[title]' đã được duyệt" |
| `SYSTEM_POST_REJECTED` | Moderator từ chối bài | null (system) | "Bài viết '[title]' đã bị từ chối" |
| `SYSTEM_MAINTENANCE` | Admin broadcast | null (system) | Thông báo bảo trì hệ thống |

**Indexes:** `recipient` + `isRead` (unread badge count), `$updatedAt` (order)

---

## Collection: `votes` (relationship table)

> Lưu trạng thái vote của từng user trên từng bài viết.

| Field | Type | Required | Mô tả |
|---|---|:---:|---|
| `voteValue` | Integer | ✓ | `1` = upvote, `-1` = downvote |
| `post` | Relationship (N:1) | ✓ | Reference đến `posts.$id` |
| `user` | Relationship (N:1) | ✓ | Reference đến `users.$id` |

**Constraint:** Mỗi cặp (user, post) chỉ có tối đa 1 vote record.

**Note:** Collection này được truy cập qua relationship expand từ `users`, không query trực tiếp từ client.

---

## Collection: `userRoles` & `roles`

> Quản lý phân quyền người dùng.

**`roles` collection:**

| Field | Type | Mô tả |
|---|---|---|
| `name` | String | `'USER'` \| `'MODERATOR'` |
| `description` | String | Mô tả role |

**`userRoles` collection (junction table):**

| Field | Type | Mô tả |
|---|---|---|
| `user` | Relationship | Reference đến `users` |
| `role` | Relationship | Reference đến `roles` |

**Logic:** User không có record trong `userRoles` → role mặc định là `USER` (inject client-side trong `getCurrentUser()`).

---

## Quy tắc phân quyền tổng hợp

| Collection | Read | Create | Update | Delete |
|---|---|---|---|---|
| `users` | `any` | Function only | `user:{$id}` | — |
| `posts` | `any` | `users` | Function only | Function only |
| `comments` | `any` | `users` | `user:{creator}` | `user:{creator}` |
| `topics` | `any` | Admin only | Admin only | Admin only |
| `notifications` | `user:{recipient}` | Function only | `user:{recipient}` | — |
| `votes` | via relationship | Function only | Function only | Function only |

---

## Storage Bucket: `media`

| Thuộc tính | Giá trị |
|---|---|
| Bucket ID | `storageId` (env variable) |
| Max file size | 50MB |
| Allowed MIME types | `image/jpeg`, `image/png`, `video/mp4`, `video/quicktime`, `video/x-m4v`, `video/mov` |
| Read permissions | `any` |
| Create permissions | `users` |
| Update/Delete | `user:{ownerId}` |
