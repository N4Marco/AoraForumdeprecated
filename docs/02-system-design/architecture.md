# Kiến trúc hệ thống — AoraForum

## 1. Tổng quan

AoraForum theo mô hình **Backend-as-a-Service (BaaS)**: toàn bộ business logic phía server chạy qua Appwrite (self-hosted hoặc cloud), kết hợp Firebase làm relay cho push notification. Client là ứng dụng Expo/React Native cross-platform.

---

## 2. High-Level Architecture

```mermaid
graph TB
    subgraph Client["📱 Mobile Client (Expo / React Native)"]
        direction TB
        UI["UI Layer\n(NativeWind + Reanimated)"]
        RN["Routing (Expo Router)\napp/ screens"]
        HOOKS["Hooks Layer\nuseAppwrite · useInfiniteScroll\nusePostVote · GlobalProvider"]
        SVCS["Services Layer\npost.service · comment.service\nuser.service · notification.service"]
    end

    subgraph Appwrite["☁️ Appwrite Cloud"]
        direction TB
        AUTH["Authentication\nEmail/Password + Sessions\nPush Targets"]
        DB["Database (TablesDB)\nusers · posts · comments\ntopics · notifications · votes"]
        STORAGE["Storage\nMedia bucket\n(images · videos)"]
        FUNCTIONS["Functions\n/users/* · /posts/*\n/vote · /review"]
        MESSAGING["Messaging\nPush Notification dispatch"]
    end

    subgraph Firebase["🔥 Firebase"]
        FCM["Cloud Messaging (FCM)\nAndroid push relay"]
    end

    subgraph Apple["🍎 Apple]
        APNS["APNs\niOS push relay"]
    end

    UI --> RN --> HOOKS --> SVCS
    SVCS -- "SDK calls\n(react-native-appwrite)" --> AUTH
    SVCS -- "tablesDB.listRows\ntablesDB.updateRow" --> DB
    SVCS -- "storage.createFile\nstorage.getFileViewURL" --> STORAGE
    SVCS -- "executeFunction (JWT auth)" --> FUNCTIONS
    FUNCTIONS --> DB
    FUNCTIONS --> MESSAGING
    MESSAGING --> FCM --> AndroidDevice["📱 Android Device"]
    MESSAGING --> APNS --> iOSDevice["📱 iOS Device"]
    AUTH -- "createPushTarget" --> MESSAGING
```

---

## 3. Layered Architecture (Client-side)

```mermaid
graph LR
    subgraph Presentation["Presentation Layer"]
        Screens["Screens\napp/(tabs)/* · app/comments/*\napp/moderation/* · app/search/*"]
        Components["Components\nPostCard · CommentCard\nModerationCard · NotificationCard\nRichTextBlockEditor · ..."]
    end

    subgraph State["State Management Layer"]
        Global["Global Context\nGlobalProvider\nisLoggedIn · serverUser"]
        LocalHooks["Local Hooks\nuseAppwrite · useInfiniteScroll\nusePagination · usePostVote"]
    end

    subgraph Service["Service Layer"]
        PostSvc["post.service.js"]
        CommentSvc["comment.service.js"]
        UserSvc["user.service.js"]
        NotiSvc["notification.service.js"]
    end

    subgraph Infrastructure["Infrastructure Layer"]
        AppwriteClient["appwrite.client.js\nSDK init · config · helpers\nexecutePostsFunction\nexecuteUsersFunction"]
    end

    Screens --> Components
    Screens --> State
    Components --> State
    State --> Service
    Service --> Infrastructure
```

---

## 4. Luồng xác thực và bảo mật

```mermaid
sequenceDiagram
    participant App as 📱 App
    participant Auth as Appwrite Auth
    participant DB as Appwrite DB
    participant Fn as Appwrite Function

    App->>Auth: createEmailPasswordSession(email, pass)
    Auth-->>App: session (httpOnly cookie/JWT)

    Note over App: Mỗi call TablesDB dùng session cookie

    App->>DB: tablesDB.listRows (authenticated)
    DB-->>App: rows (filtered by permission rules)

    Note over App: Appwrite Functions dùng JWT riêng

    App->>Auth: account.createJWT()
    Auth-->>App: short-lived JWT
    App->>Fn: POST /vote {jwt: Bearer token, body: {postId, action}}
    Fn->>Auth: Verify JWT
    Auth-->>Fn: userId confirmed
    Fn->>DB: updateRow (vote + post counters)
    Fn-->>App: {post: updatedPost}
```

**Quy tắc bảo mật Appwrite:**
- Tất cả Collection permissions: read = `any`, write = `users` (theo document-level)
- Post/Comment write chỉ cho `user:creatorId`
- Appwrite Function chạy với server-key → bypass client rules (cho phép cross-user updates như vote counting)
- Storage bucket: read = `any`, create = `users`, delete = `user:ownerId`

---

## 5. Kiến trúc Push Notification

```mermaid
graph LR
    FN["Appwrite Function\n(trigger: post review)"]
    MSG["Appwrite Messaging"]
    FCM["Firebase FCM\n(Android)"]
    APNS["Apple APNs\n(iOS)"]
    AndroidDev["📱 Android"]
    iOSDev["📱 iOS"]

    FN -- "createMessage\ntarget: userId" --> MSG
    MSG -- "route to FCM\n(Google credentials)" --> FCM
    MSG -- "route to APNs\n(Apple .p8 key)" --> APNS
    FCM --> AndroidDev
    APNS --> iOSDev
```

**Setup yêu cầu:**
- Appwrite Console → Messaging → Push Provider: cấu hình Google Service Account JSON (Android) và Apple .p8 key (iOS)
- Firebase project: tạo app Android với package name = `com.uni7mau.aorahomework`
- Client: `expo-notifications` + `google-services.json` được bundle vào APK/IPA
- Device token được đăng ký qua `account.createPushTarget()` mỗi lần login

---

## 6. Quyết định kiến trúc quan trọng (ADR)

| # | Quyết định | Lý do |
|---|---|---|
| ADR-01 | Dùng Appwrite BaaS thay vì custom Node.js server | Solo developer — giảm ops burden, Appwrite cung cấp Auth + DB + Storage + Functions + Messaging trong một platform |
| ADR-02 | Business logic nhạy cảm (vote, review) qua Appwrite Functions | Không expose trực tiếp DB write permission cho client — tránh vote manipulation |
| ADR-03 | Cursor-based pagination cho feed | Stable pagination khi có insert/delete — không bị skip/duplicate như offset-based |
| ADR-04 | Offset-based pagination cho moderation queue | Queue là tập hữu hạn, Moderator cần nhảy trang nhanh — offset phù hợp hơn cursor |
| ADR-05 | Expo Router (file-based routing) | Code splitting tự động, deep linking dễ cấu hình, tích hợp sẵn với Expo ecosystem |
| ADR-06 | NativeWind v4 + Tailwind CSS | Consistent styling với design tokens, không viết Stylesheet.create thủ công |
| ADR-07 | React Context cho global state | App size nhỏ, không cần Redux/Zustand — GlobalProvider chỉ lưu auth state |
