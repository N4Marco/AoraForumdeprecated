# Environments — AoraForum

## Tổng quan

AoraForum có **3 môi trường** chạy song song, mỗi môi trường kết nối vào Appwrite project riêng biệt để tránh ảnh hưởng dữ liệu production.

```
Development → Staging → Production
```

---

## Bảng so sánh 3 môi trường

| Tiêu chí | Development | Staging | Production |
|---|---|---|---|
| **Target** | Emulator / physical device | Physical device | Người dùng thật |
| **Appwrite project** | Project ID riêng (DEV) | Project ID riêng (STAGING) | Project ID riêng (PROD) |
| **Database** | Dev database, seed data | Staging database | Production database |
| **Push Notification** | Expo Go / Dev Client | EAS Preview APK | Play Store APK |
| **Logging** | `REQUIRE_LOG=true` | `REQUIRE_LOG=true` | `REQUIRE_LOG=false` |
| **EAS Profile** | `development` | `preview` | `production` |
| **OTA Branch** | N/A | `preview` | `production` |

---

## Environment Variables

### Development (`.env.development` hoặc `.env.local`)

Không được commit vào git (thêm vào `.gitignore`).

```env
# Appwrite
EXPO_PUBLIC_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
EXPO_PUBLIC_APPWRITE_PROJECT_ID=<dev-project-id>
EXPO_PUBLIC_APPWRITE_DATABASE_ID=<dev-database-id>
EXPO_PUBLIC_APPWRITE_STORAGE_ID=<dev-storage-id>

# Collections
EXPO_PUBLIC_USERS_COLLECTION_ID=<dev-users-col-id>
EXPO_PUBLIC_POSTS_COLLECTION_ID=<dev-posts-col-id>
EXPO_PUBLIC_TOPICS_COLLECTION_ID=<dev-topics-col-id>
EXPO_PUBLIC_VOTES_COLLECTION_ID=<dev-votes-col-id>
EXPO_PUBLIC_COMMENTS_COLLECTION_ID=<dev-comments-col-id>
EXPO_PUBLIC_NOTIFICATIONS_COLLECTION_ID=<dev-notifications-col-id>
EXPO_PUBLIC_USER_ROLES_COLLECTION_ID=<dev-user-roles-col-id>
EXPO_PUBLIC_MODERATION_LOGS_COLLECTION_ID=<dev-mod-logs-col-id>

# Functions
EXPO_PUBLIC_APPWRITE_USERS_FUNCTION_ID=<dev-users-fn-id>
EXPO_PUBLIC_APPWRITE_POSTS_FUNCTION_ID=<dev-posts-fn-id>

# Feature flags
EXPO_PUBLIC_APPWRITE_REQUIRE_LOG=true
```

### Staging (`.env.staging`)

```env
EXPO_PUBLIC_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
EXPO_PUBLIC_APPWRITE_PROJECT_ID=<staging-project-id>
EXPO_PUBLIC_APPWRITE_DATABASE_ID=<staging-database-id>
EXPO_PUBLIC_APPWRITE_STORAGE_ID=<staging-storage-id>
# ... (staging collection/function IDs)
EXPO_PUBLIC_APPWRITE_REQUIRE_LOG=true
```

### Production (`.env.production`)

```env
EXPO_PUBLIC_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
EXPO_PUBLIC_APPWRITE_PROJECT_ID=<prod-project-id>
EXPO_PUBLIC_APPWRITE_DATABASE_ID=<prod-database-id>
EXPO_PUBLIC_APPWRITE_STORAGE_ID=<prod-storage-id>
# ... (prod collection/function IDs)
EXPO_PUBLIC_APPWRITE_REQUIRE_LOG=false
```

---

## Cấu hình `app.json` theo môi trường

Expo sử dụng `app.config.js` (dynamic config) để đọc env vars:

```js
// app.config.js (thay thế app.json khi cần dynamic config)
export default ({ config }) => ({
  ...config,
  name: process.env.APP_VARIANT === 'staging' ? 'AoraForum (Staging)' : 'AoraForum',
  android: {
    ...config.android,
    package: process.env.APP_VARIANT === 'staging'
      ? 'com.uni7mau.aorahomework.staging'
      : 'com.uni7mau.aorahomework',
  },
  extra: {
    eas: { projectId: process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID },
  },
});
```

---

## Appwrite Project Setup per Environment

Mỗi Appwrite project cần cấu hình giống nhau (collections, functions, storage, messaging). Dùng checklist dưới đây khi tạo môi trường mới.

### Checklist Setup Appwrite Project mới

**Database:**
- [ ] Tạo database mới
- [ ] Tạo đủ 8 collections với đúng attributes (xem [database-design.md](../03-tech-spec/database-design.md))
- [ ] Cấu hình permissions cho từng collection
- [ ] Tạo indexes cần thiết

**Storage:**
- [ ] Tạo bucket `post-media` với file size limit 10MB
- [ ] Allowed MIME types: `image/jpeg`, `image/png`, `video/mp4`, `video/quicktime`, `video/x-m4v`, `video/mov`
- [ ] Permissions: users có thể read/write, guests chỉ read

**Functions:**
- [ ] Deploy `users-function` (Node.js 20.x)
- [ ] Deploy `posts-function` (Node.js 20.x)
- [ ] Set environment variables cho mỗi function

**Auth:**
- [ ] Enable Email/Password provider
- [ ] Cấu hình email templates (verification, password reset)

**Messaging:**
- [ ] Cấu hình Firebase Cloud Messaging (FCM credentials)
- [ ] Test push notification delivery

---

## Cách chạy với từng môi trường

```sh
# Development — Expo Dev Client trên emulator/device
npx expo start

# Staging — EAS Preview build (APK)
npx eas build --profile preview --platform android
# Sau đó cài APK và test

# Production — EAS Production build
npx eas build --profile production --platform android
```

### Load đúng `.env` file

Expo tự động load `.env` file theo thứ tự ưu tiên:
1. `.env.local` (override tất cả, không commit)
2. `.env.[profile]` (`.env.development`, `.env.production`)
3. `.env`

---

## Secrets Management

### Không commit vào git

`.gitignore` phải bao gồm:
```
.env
.env.local
.env.development
.env.staging
.env.production
google-play-key.json
google-services.json (KHÔNG — file này cần trong repo cho EAS Build)
```

> **Note:** `google-services.json` chứa non-sensitive config cho Firebase SDK. Tuy nhiên không chứa server keys. File này **được phép commit** theo best practice của Firebase.

### EAS Secrets

Biến nhạy cảm cần cho build time được lưu trong EAS Secrets:

```sh
npx eas secret:create --scope project --name EXPO_PUBLIC_APPWRITE_PROJECT_ID --value "..."
npx eas secret:create --scope project --name EXPO_PUBLIC_APPWRITE_DATABASE_ID --value "..."
# ... tất cả EXPO_PUBLIC_* vars
```

---

## Promote Flow: Dev → Staging → Production

```mermaid
flowchart TD
    Dev["Feature hoàn thành\ntrên branch feature/*"]
    MergeDev["Merge vào dev branch\nTest local / emulator"]
    StagingBuild["eas build --profile preview\n(Staging Appwrite project)"]
    StagingTest["Test manual trên\nphysical device (staging APK)"]
    MergeMain["Merge dev → main\nVersion bump + git tag"]
    ProdBuild["eas build --profile production\n(Production Appwrite project)"]
    Submit["Submit lên Google Play\n(track: internal → production)"]
    OTA["Hotfix nhỏ?\neas update --branch production"]

    Dev --> MergeDev
    MergeDev --> StagingBuild
    StagingBuild --> StagingTest
    StagingTest -- OK --> MergeMain
    StagingTest -- Bug --> Dev
    MergeMain --> ProdBuild
    ProdBuild --> Submit
    ProdBuild --> OTA
```
