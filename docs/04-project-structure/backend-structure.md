# Cấu trúc Backend — AoraForum

## Tổng quan

AoraForum sử dụng **Appwrite Cloud** làm Backend-as-a-Service. Không có custom server — toàn bộ business logic phức tạp được xử lý bởi Appwrite Functions. Push notification đi qua Appwrite Messaging + Firebase FCM/Apple APNs.

---

## 1. Appwrite Project Structure

```
Appwrite Project: AoraForum
│
├── Auth
│   ├── Email/Password enabled
│   ├── Sessions: multi-session allowed
│   └── Push Targets (FCM device tokens)
│
├── Database: "AoraForum DB"
│   ├── Collection: users
│   ├── Collection: posts
│   ├── Collection: comments
│   ├── Collection: topics
│   ├── Collection: notifications
│   ├── Collection: votes
│   ├── Collection: roles
│   └── Collection: userRoles
│
├── Storage
│   └── Bucket: "media" (images + videos)
│
├── Functions
│   ├── usersFunction  (/users/*)
│   └── postsFunction  (/posts/* + /vote + /review)
│
└── Messaging
    └── Push Provider: Firebase FCM (Android) + APNs (iOS)
```

---

## 2. Database Collections

> Chi tiết schema xem tại [docs/03-tech-spec/database-design.md](../03-tech-spec/database-design.md)

### Tóm tắt Collections

| Collection | ID env var | Mô tả |
|---|---|---|
| `users` | `EXPO_PUBLIC_USERS_COLLECTION_ID` | Profile người dùng |
| `posts` | `EXPO_PUBLIC_POSTS_COLLECTION_ID` | Bài viết forum |
| `comments` | `EXPO_PUBLIC_COMMENTS_COLLECTION_ID` | Bình luận |
| `topics` | `EXPO_PUBLIC_TOPICS_COLLECTION_ID` | Danh mục bài viết |
| `notifications` | `EXPO_PUBLIC_NOTIFICATIONS_COLLECTION_ID` | Thông báo |
| `votes` | *(không có env var riêng — query qua user relationship)* | Vote records |
| `roles` | *(managed via Appwrite Console)* | Định nghĩa role |
| `userRoles` | *(managed via Appwrite Console)* | Gán role cho user |

---

## 3. Appwrite Functions

### `usersFunction`

| Thuộc tính | Chi tiết |
|---|---|
| **Runtime** | Node.js |
| **Env var** | `EXPO_PUBLIC_APPWRITE_USERS_FUNCTION_ID` |
| **Execution** | Server-side (có Appwrite server key) |
| **Auth** | Anonymous (public) hoặc JWT-based |

**Endpoints:**

| Method | Path | Auth | Mô tả |
|---|---|---|---|
| `POST` | `/create` | Public | Tạo Auth account + users document |

**Tại sao cần Function thay vì direct SDK?**
Việc tạo user yêu cầu tạo cả Appwrite Auth account (server-key privilege) và document trong `users` collection — không thể làm cả hai từ phía client với permissions thông thường.

---

### `postsFunction`

| Thuộc tính | Chi tiết |
|---|---|
| **Runtime** | Node.js |
| **Env var** | `EXPO_PUBLIC_APPWRITE_POSTS_FUNCTION_ID` |
| **Execution** | Server-side (có Appwrite server key) |
| **Auth** | JWT required cho tất cả endpoints |

**Endpoints:**

| Method | Path | Role | Mô tả |
|---|---|---|---|
| `POST` | `/vote` | USER | Upvote/downvote bài — update votes + post counters |
| `POST` | `/review` | MODERATOR | Duyệt/từ chối bài — update status + trigger notification |
| `POST` | `/post/delete` | OWNER | Xóa bài + cleanup media files |

**JWT Verification pattern (trong Function):**
```js
// Authorization: Bearer <jwt>
const jwt = req.headers['authorization']?.split('Bearer ')[1]
const client = new Client().setJWT(jwt)
const account = new Account(client)
const user = await account.get()
// userId = user.$id
```

---

## 4. Storage Bucket

### Bucket: `media`

| Thuộc tính | Giá trị |
|---|---|
| Bucket ID | `storageId` (từ `EXPO_PUBLIC_APPWRITE_STORAGE_ID`) |
| Max file size | 50 MB |
| Allowed MIME types | `image/jpeg`, `image/png`, `video/mp4`, `video/quicktime`, `video/x-m4v`, `video/mov` |
| Encryption | Appwrite default |
| Antivirus | Appwrite default |

**Permissions:**
- Read: `any` (public access cho file views/previews)
- Create: `users` (any authenticated user can upload)
- Update: per-file `user:{ownerId}` (Appwrite Storage owner)
- Delete: per-file `user:{ownerId}` hoặc qua Function (server key)

**File URL patterns:**
```js
// View URL (public, no expiry)
storage.getFileViewURL(storageId, fileId)
// → https://cloud.appwrite.io/v1/storage/buckets/{bucketId}/files/{fileId}/view

// Preview URL (for images, with transformation)
storage.getFilePreviewURL(storageId, fileId)
// → https://cloud.appwrite.io/v1/storage/buckets/{bucketId}/files/{fileId}/preview
```

---

## 5. Appwrite Messaging (Push Notifications)

### Push Providers

| Provider | Platform | Setup |
|---|---|---|
| Firebase FCM | Android | Service Account JSON từ Firebase → Appwrite Console |
| Apple APNs | iOS | `.p8` key file + Key ID + Team ID → Appwrite Console |

### Push Target Registration

Mỗi lần user đăng nhập:
```js
const deviceToken = await registerForPushNotificationsAsync()  // FCM token
await account.createPushTarget({
  targetId: ID.unique(),
  identifier: deviceToken   // FCM registration token
})
```

### Message Types

Appwrite Messaging gửi **data notification** với payload:
```json
{
  "title": "Bài viết của bạn đã được duyệt!",
  "body": "\"Hướng dẫn build Jinhsi\" đã được publish.",
  "data": {
    "type": "SYSTEM_POST_APPROVED",
    "postId": "abc123"
  }
}
```

---

## 6. Environment Configuration

### Client env vars (`.env` file, prefix `EXPO_PUBLIC_`)

```env
# Appwrite connection
EXPO_PUBLIC_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
EXPO_PUBLIC_APPWRITE_PLATFORM=com.uni7mau.aorahomework
EXPO_PUBLIC_APPWRITE_PROJECT_ID=<project_id>

# Database
EXPO_PUBLIC_APPWRITE_DATABASE_ID=<database_id>

# Collections
EXPO_PUBLIC_USERS_COLLECTION_ID=<id>
EXPO_PUBLIC_POSTS_COLLECTION_ID=<id>
EXPO_PUBLIC_TOPICS_COLLECTION_ID=<id>
EXPO_PUBLIC_COMMENTS_COLLECTION_ID=<id>
EXPO_PUBLIC_NOTIFICATIONS_COLLECTION_ID=<id>

# Storage
EXPO_PUBLIC_APPWRITE_STORAGE_ID=<bucket_id>

# Functions
EXPO_PUBLIC_APPWRITE_USERS_FUNCTION_ID=<id>
EXPO_PUBLIC_APPWRITE_POSTS_FUNCTION_ID=<id>

# Debug
EXPO_PUBLIC_APPWRITE_REQUIRE_LOG=false
```

> **Bảo mật:** Tất cả biến `EXPO_PUBLIC_*` được bundle vào app binary — **không** dùng cho secrets.
> Server keys của Appwrite chỉ được dùng **trong Appwrite Functions**, không bao giờ expose ra client.

---

## 7. Appwrite SDK Initialization

```js
// lib/appwrite.client.js
import { Client, Account, Storage, TablesDB } from 'react-native-appwrite'

const client = new Client()
  .setEndpoint(config.endpoint)
  .setProject(config.projectId)
  .setPlatform(config.platform)

export const account  = new Account(client)
export const storage  = new Storage(client)
export const tablesDB = new TablesDB(client)
```

**Lưu ý:** Dùng package `react-native-appwrite` (không phải `appwrite`) — phiên bản dành riêng cho React Native environment với Hermes engine.

---

## 8. Appwrite Console Setup Checklist

- [ ] Tạo Project mới tại cloud.appwrite.io
- [ ] Enable Email/Password Auth
- [ ] Enable Push Notification trong Auth settings
- [ ] Tạo Database với đúng collection IDs
- [ ] Tạo Storage bucket với MIME type restrictions
- [ ] Deploy `usersFunction` và `postsFunction`
- [ ] Set Function environment variables (Appwrite API key, collection IDs)
- [ ] Cấu hình Push Provider: FCM (upload Google Service Account JSON)
- [ ] Cấu hình Push Provider: APNs (upload `.p8` key)
- [ ] Set CORS/Platform: `com.uni7mau.aorahomework`
