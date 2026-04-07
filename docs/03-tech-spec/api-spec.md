# API Specification — AoraForum

## Tổng quan

AoraForum không có REST API truyền thống. Toàn bộ data access đi qua **Appwrite SDK** (TablesDB, Auth, Storage) và **Appwrite Functions** (cho business logic server-side). Tài liệu này spec hóa tất cả service operations dưới dạng pseudo-API.

---

## Quy ước

- **SDK Direct:** Gọi trực tiếp Appwrite SDK từ `appwrite.client.js`
- **Function:** Gọi qua `executePostsFunction()` hoặc `executeUsersFunction()` — request được signed bằng JWT
- Tất cả Function calls yêu cầu `Authorization: Bearer <jwt>` header (tạo bởi `account.createJWT()`)
- Errors được throw dưới dạng `new Error(message)` — component bắt tại tầng UI

---

## Module: User Service (`user.service.js`)

---

### `signUp(email, password, username)`

| Thuộc tính | Chi tiết |
|---|---|
| **Loại** | Function call |
| **Endpoint** | `POST /users/create` |
| **Auth** | Public (không cần session) |
| **Rate limit** | Appwrite default |

**Request body:**
```json
{
  "email": "user@example.com",
  "password": "min8chars",
  "username": "ThanhtVy_WuWa"
}
```

**Response:**
```json
{
  "user": {
    "$id": "userId",
    "accountId": "authAccountId",
    "username": "ThanhtVy_WuWa",
    "email": "user@example.com",
    "avatar": "https://default-avatar-url"
  }
}
```

**Errors:**
| Code | Thông báo | Nguyên nhân |
|---|---|---|
| 409 | Email đã được sử dụng | Email trùng trong Appwrite Auth |
| 422 | Username không hợp lệ | Username < 3 ký tự hoặc đã tồn tại |

---

### `signIn(email, password)`

| Thuộc tính | Chi tiết |
|---|---|
| **Loại** | SDK Direct |
| **SDK call** | `account.createEmailPasswordSession({email, password})` |
| **Auth** | Public |

**Response:** Appwrite Session object

**Post-action:** `registerDeviceForPushNotifications()` được gọi sau khi sign in thành công.

---

### `signOut()`

| Thuộc tính | Chi tiết |
|---|---|
| **Loại** | SDK Direct |
| **SDK call** | `account.deleteSession({sessionId: 'current'})` |

---

### `getCurrentUser(options?)`

| Thuộc tính | Chi tiết |
|---|---|
| **Loại** | SDK Direct |
| **SDK call** | `account.get()` → `tablesDB.listRows(users, {accountId = account.$id})` |

**Query:**
```js
Query.equal('accountId', currentAccount.$id)
Query.select(['*', 'userRole.$createdAt', 'userRole.role.name', 'userRole.role.description'])
Query.limit(1)
```

**Response:** User document với role expanded. Nếu `userRole` null → inject `{role: {name: 'USER'}}`.

---

### `updateUserProfile(userId, data)`

| Thuộc tính | Chi tiết |
|---|---|
| **Loại** | SDK Direct |
| **SDK call** | `tablesDB.updateRow(users, userId, data)` |
| **Auth** | Cần session; chỉ user chính mình |

**Updatable fields:** `bio`, `dateOfBirth`, `sex`, `gameAccountID`, `avatar`

---

## Module: Post Service (`post.service.js`)

---

### `getPostsInHome({cursor, pageSize, currentUserId})`

| Thuộc tính | Chi tiết |
|---|---|
| **Loại** | SDK Direct |
| **SDK call** | `tablesDB.listRows(posts, queries)` |
| **Auth** | Optional (nếu có currentUserId thì merge vote) |

**Query:**
```js
Query.equal('status', 'PUBLISHED')
Query.select(['*', 'creator.$id', 'creator.username', 'creator.avatar', 'topic.$id', 'topic.name'])
Query.orderDesc('$createdAt')
Query.limit(pageSize)       // default: 10
Query.cursorAfter(cursor)   // omit cho page đầu
```

**Response:** `Post[]` với `userVote: 'upVote' | 'downVote' | null` nếu có `currentUserId`.

---

### `getPostsInProfile(userId, {cursor, pageSize, currentUserId})`

Query tương tự `getPostsInHome` nhưng thêm `Query.equal('creator', userId)`. Trả về cả bài PENDING và PUBLISHED của user.

---

### `getPendingPosts({offset, pageSize})`

| Thuộc tính | Chi tiết |
|---|---|
| **Role yêu cầu** | MODERATOR |
| **Pagination** | Offset-based (không dùng cursor) |

**Query:**
```js
Query.equal('status', 'PENDING')
Query.orderDesc('$createdAt')
Query.limit(pageSize)     // default: 7
Query.offset(offset)
```

**Response:** `{serverPosts: Post[], total: number}`

---

### `getPostById(postId)`

| Thuộc tính | Chi tiết |
|---|---|
| **SDK call** | `tablesDB.listRows(posts, [Query.equal('$id', postId)])` |

**Response:** Full post document với creator và topic expanded.

---

### `createPost({title, topicId, contentRaw, mediaAssets})`

**Luồng phức tạp — xem [data-flow.md](../02-system-design/data-flow.md) Flow 1:**

1. Validate media MIME types
2. Upload từng media file lên Storage → lấy `fileId`
3. `applyUploadedMediaFileIds()` — merge fileId vào contentRaw
4. `tablesDB.createRow(posts, {title, contentRaw, status:'PENDING', creator, topic})`

**Allowed MIME types:** `image/jpeg`, `image/png`, `video/mp4`, `video/quicktime`, `video/x-m4v`, `video/mov`

---

### `votePost({postId, action})`

| Thuộc tính | Chi tiết |
|---|---|
| **Loại** | Function call |
| **Endpoint** | `POST /vote` |
| **Auth** | JWT required |

**Request body:**
```json
{
  "postId": "postDocumentId",
  "action": "upVote"
}
```

**Actions:** `"upVote"` \| `"downVote"` \| (same as current = toggle off)

**Response:**
```json
{ "post": { "$id": "...", "upVoteQty": 5, "downVoteQty": 1, ... } }
```

---

### `reviewPost({postId, action})`

| Thuộc tính | Chi tiết |
|---|---|
| **Loại** | Function call |
| **Endpoint** | `POST /review` |
| **Auth** | JWT required; role = MODERATOR |

**Request body:**
```json
{
  "postId": "postDocumentId",
  "action": "accept"
}
```

**Actions:** `"accept"` → status = PUBLISHED; `"deny"` → document bị xóa

**Response:** `{ "message": "Post approved" | "Post denied" }`

---

### `deletePost({postId})`

| Thuộc tính | Chi tiết |
|---|---|
| **Loại** | Function call |
| **Endpoint** | `POST /post/delete` |
| **Auth** | JWT required; chỉ creator |

**Response:** `{ "message": "Post deleted" }`

**Side effect:** Function cũng xóa media files liên quan trên Storage.

---

### `searchPosts(keyword, {currentUserId})`

| Thuộc tính | Chi tiết |
|---|---|
| **SDK call** | `tablesDB.listRows(posts, [Query.search('title', keyword)])` |
| **Limit** | 100 kết quả |

---

### `getTopics()`

| Thuộc tính | Chi tiết |
|---|---|
| **SDK call** | `tablesDB.listRows(topics)` |

**Response:** `Topic[]` — toàn bộ danh mục, không phân trang.

---

## Module: Comment Service (`comment.service.js`)

---

### `getComments({postId, cursor, pageSize, sortOrder})`

> Trả về **tất cả comments** của một bài viết dưới dạng flat list (không phân biệt top-level hay replies). `parentId` được select về để client tự xử lý nếu cần nhóm replies.

| Thuộc tính | Chi tiết |
|---|---|
| **SDK call** | `tablesDB.listRows(comments, queries)` |
| **Pagination** | Cursor-based |
| **Default sort** | `newest` |

**Sort options:**

| sortOrder | Query |
|---|---|
| `newest` | `Query.orderDesc('$createdAt')` |
| `oldest` | `Query.orderAsc('$createdAt')` |
| `relevant` | `Query.orderDesc('upVoteQty')` |

**Selected fields:** `$id`, `$createdAt`, `content`, `upVoteQty`, `downVoteQty`, `parentId`, `creator.$id`, `creator.username`, `creator.avatar`

---

## Module: Notification Service (`notification.service.js`)

---

### `getNotifications({userId, filter, cursor, pageSize})`

| Thuộc tính | Chi tiết |
|---|---|
| **Pagination** | Cursor-based, default pageSize = 10 |
| **Auth** | Session required |

**Filter mapping:**

| filter | Query |
|---|---|
| `all` | (không thêm type filter) |
| `follow` | `Query.startsWith('type', 'FOLLOW_POST')` |
| `podcaster` | `Query.startsWith('type', 'PODCASTER_POST')` |
| `system` | `Query.startsWith('type', 'SYSTEM_')` |

**Selected fields:** `$id`, `$updatedAt`, `$createdAt`, `type`, `isRead`, `readAt`, `content`, `count`, `lastActors`, `groupKey`, `actor.$id`, `actor.username`, `actor.avatar`, `post.$id`, `post.title`, `comment.$id`

---

### `markNotificationAsRead(notificationId)`

| Thuộc tính | Chi tiết |
|---|---|
| **SDK call** | `tablesDB.updateRow(notifications, id, {isRead: true, readAt: ISO_NOW})` |

---

### `markAllNotificationsAsRead(userId)`

1. `tablesDB.listRows(notifications, [WHERE recipient=userId AND isRead=false, LIMIT 200])`
2. `Promise.all(unread.map(n => updateRow(n.$id, {isRead: true, readAt: now})))`

---

## Appwrite Function Endpoints Summary

| Method | Path | Service | Role | Mô tả |
|---|---|---|---|---|
| `POST` | `/users/create` | `usersFunctionId` | Public | Tạo tài khoản mới |
| `POST` | `/vote` | `postsFunctionId` | User | Upvote/downvote bài |
| `POST` | `/review` | `postsFunctionId` | Moderator | Duyệt/từ chối bài |
| `POST` | `/post/delete` | `postsFunctionId` | Owner | Xóa bài viết |

---

## Environment Variables

```env
EXPO_PUBLIC_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
EXPO_PUBLIC_APPWRITE_PLATFORM=com.uni7mau.aorahomework
EXPO_PUBLIC_APPWRITE_PROJECT_ID=<project_id>
EXPO_PUBLIC_APPWRITE_STORAGE_ID=<storage_bucket_id>
EXPO_PUBLIC_APPWRITE_DATABASE_ID=<database_id>
EXPO_PUBLIC_APPWRITE_REQUIRE_LOG=true|false

EXPO_PUBLIC_APPWRITE_USERS_FUNCTION_ID=<users_function_id>
EXPO_PUBLIC_APPWRITE_POSTS_FUNCTION_ID=<posts_function_id>

EXPO_PUBLIC_USERS_COLLECTION_ID=<users_collection_id>
EXPO_PUBLIC_POSTS_COLLECTION_ID=<posts_collection_id>
EXPO_PUBLIC_TOPICS_COLLECTION_ID=<topics_collection_id>
EXPO_PUBLIC_COMMENTS_COLLECTION_ID=<comments_collection_id>
EXPO_PUBLIC_NOTIFICATIONS_COLLECTION_ID=<notifications_collection_id>
```
