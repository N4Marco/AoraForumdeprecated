# User Flows — AoraForum

## Tổng quan

Tài liệu này mô tả các luồng người dùng chính bằng Mermaid flowchart. Mỗi flow trình bày hành trình từ điểm khởi đầu đến kết quả cuối cùng, bao gồm cả happy path và các nhánh xử lý lỗi chính.

---

## Flow 1 — Onboarding (Đăng ký & Đăng nhập)

```mermaid
flowchart TD
    A([Mở app lần đầu]) --> B{Đã có session?}
    B -- Có --> C[Load GlobalProvider\n getCurrentUser]
    B -- Không --> D[Màn hình Sign In]

    C --> E{User tồn tại?}
    E -- Có --> HOME([Vào Home])
    E -- Không --> D

    D --> F{Đã có tài khoản?}
    F -- Có --> G[Nhập Email + Mật khẩu]
    F -- Không --> H[Nhấn 'Đăng ký']

    G --> I[createEmailPasswordSession]
    I --> J{Thành công?}
    J -- Thành công --> K[Đăng ký Device Token\n Push Notification]
    J -- Thất bại --> L[Toast: Sai email/mật khẩu]
    L --> G

    K --> M{Người dùng cấp quyền\nnoti?}
    M -- Có --> N[registerPushTarget\ntrên Appwrite]
    M -- Không --> HOME
    N --> HOME

    H --> O[Nhập Username + Email + Pass]
    O --> P[Appwrite Function\n/users/create]
    P --> Q{Thành công?}
    Q -- Thành công --> I
    Q -- Thất bại\nEmail đã dùng --> R[Toast: Email tồn tại]
    R --> O
```

---

## Flow 2 — Tạo bài viết và Kiểm duyệt

```mermaid
flowchart TD
    A([Tab Create]) --> B[Nhập tiêu đề]
    B --> C[Chọn Topic\ntừ danh sách]
    C --> D[Soạn nội dung\nRichTextBlockEditor]

    D --> E{Thêm media?}
    E -- Thêm ảnh --> F[expo-image-picker\nChọn từ gallery/camera]
    E -- Thêm video --> G[expo-image-picker\nChọn video]
    E -- Không --> H

    F --> D
    G --> D

    D --> H[Nhấn Đăng bài]
    H --> I[Validate:\nTiêu đề + Nội dung không trống?]
    I -- Không hợp lệ --> J[Toast lỗi]
    J --> D

    I -- Hợp lệ --> K{Có media blocks?}
    K -- Có --> L[Upload từng file\nlên Appwrite Storage]
    L --> M{Upload thành công?}
    M -- Thất bại --> N[Cleanup uploaded files\nHiển thị lỗi]
    N --> D

    M -- Thành công --> O[Thay mediaRefKey → fileId\ntrong contentRaw]
    K -- Không --> O

    O --> P[Tạo document posts\nstatus = PENDING]
    P --> Q[Toast: Đã gửi - chờ duyệt]
    Q --> R([Về Home])

    subgraph Moderator Queue
        S([Tab Moderate]) --> T[Load PENDING posts\noffset-based 7/trang]
        T --> U[Chọn bài để review]
        U --> V[Xem full nội dung\nảnh video]
        V --> W{Quyết định}
        W -- Duyệt --> X[Modal xác nhận Duyệt]
        W -- Từ chối --> Y[Modal xác nhận Từ chối]
        X --> Z[Function /posts/review\naction = accept]
        Y --> AA[Function /posts/review\naction = deny]
        Z --> AB[Post status → PUBLISHED\nGửi noti đến tác giả]
        AA --> AC[Post bị xóa\nGửi noti đến tác giả]
        AB --> T
        AC --> T
    end

    P -.->|Bài mới vào queue| S
```

---

## Flow 3 — Vote bài viết

```mermaid
flowchart TD
    A([User nhìn thấy PostCard]) --> B{Đã đăng nhập?}
    B -- Không --> C[Nút vote bị disabled
(không gọi API)]
    B -- Có --> D{Trạng thái vote hiện tại?}

    D -- Chưa vote --> E[Nhấn Upvote]
    D -- Chưa vote --> F[Nhấn Downvote]
    D -- Đã upvote --> G[Nhấn Upvote lại\ntoggle off]
    D -- Đã upvote --> H[Nhấn Downvote\nchuyển chiều]
    D -- Đã downvote --> I[Nhấn Downvote lại\ntoggle off]
    D -- Đã downvote --> J[Nhấn Upvote\nchuyển chiều]

    E & F & G & H & I & J --> K[Optimistic UI update\nHiện số vote mới ngay]
    K --> L{Cooldown 400ms\ncòn không?}
    L -- Còn --> M[Debounce - bỏ qua]
    L -- Hết --> N[Gọi Function /vote\npostId + action]
    N --> O{Thành công?}
    O -- Có --> P[Sync vote count từ server]
    O -- Không --> Q[Rollback UI về trạng thái cũ\nToast lỗi]
```

---

## Flow 4 — Xem và đăng bình luận

```mermaid
flowchart TD
    A([Nhấn vào PostCard]) --> B[Màn hình Comments\npostId]
    B --> C[Load comments\nsort: Newest, limit: 10]
    C --> D[Hiển thị danh sách CommentCard]

    D --> E{Scroll đến cuối?}
    E -- Có --> F[Load thêm 10 comments\ncursor-based]
    F --> D

    D --> G{User muốn đổi sort?}
    G -- Chọn Oldest --> H[Re-query với orderAsc createdAt]
    G -- Chọn Relevant --> I[Re-query với orderDesc upVoteQty]
    H & I --> D

    D --> J{User muốn bình luận?}
    J -- Không --> D
    J -- Có --> K{Đã đăng nhập?}
    K -- Không --> L[Stack màn hình Sign In lên]
    K -- Có --> M[Nhập nội dung comment]
    M --> N[Nhấn Gửi]
    N --> O[Tạo document comments\npost = postId, creator = userId]
    O --> P[Thêm comment mới\nvào đầu danh sách]
```

---

## Flow 5 — Thông báo đẩy (Push Notification lifecycle)

```mermaid
sequenceDiagram
    participant App as 📱 App (Client)
    participant AWS as Appwrite
    participant FCM as Firebase FCM
    participant FN as Appwrite Function

    App->>AWS: Đăng nhập thành công
    App->>FCM: Xin Device Token
    FCM-->>App: deviceToken (FCM token)
    App->>AWS: account.createPushTarget(deviceToken)
    AWS-->>App: Push target registered

    Note over FN: Moderator duyệt bài
    FN->>AWS: updatePost(status=PUBLISHED)
    FN->>AWS: createMessage(target=authorUserId, type=SYSTEM_POST_APPROVED)
    AWS->>FCM: Send push payload
    FCM->>App: Push Notification hiển thị
    App->>AWS: Khi user mở noti tab: markAsRead
```

---

## Flow 6 — Quản lý hồ sơ cá nhân

```mermaid
flowchart TD
    A([Tab Profile]) --> B{Đã đăng nhập?}
    B -- Không --> C[Hiển thị nút Đăng nhập\nkhông có dữ liệu]
    B -- Có --> D[Load user data từ GlobalContext]

    D --> E[Hiển thị:\nAvatar, Username, Bio\nStats: bài đăng, upvote, downvote]
    D --> F[Load danh sách bài viết\ncủa user - cursor-based]

    E --> G{Nhấn vào Avatar?}
    G -- Có --> H[ProfileAvatarModal]
    H --> I[Chọn ảnh mới]
    I --> J[Upload lên Storage\nCập nhật users.avatar]
    J --> E

    E --> K{Nhấn Edit Profile?}
    K -- Có --> L[ProfileEditModal]
    L --> M[Chỉnh: bio, ngày sinh\ngiới tính, game UID]
    M --> N[Lưu → update users document]
    N --> E

    F --> O{Nhấn Delete bài?}
    O -- Có --> P[Confirm Modal]
    P -- Xác nhận --> Q[Function /post/delete]
    Q --> R[Optimistic: badge Đang xóa...\nRồi biến mất khỏi list]
```

---

## Flow 7 — App Initialization (Cold start)

```mermaid
flowchart TD
    A([App khởi động]) --> B[SplashScreen hiện]
    B --> C[GlobalProvider.useEffect chạy]
    C --> D[account.get - kiểm tra session]
    D --> E{Session hợp lệ?}
    E -- Có --> F[tablesDB.listRows users\nQuery accountId = user.$id]
    F --> G{Tìm thấy user document?}
    G -- Có --> H[setServerUser, setIsLoggedIn=true]
    G -- Không --> I[setIsLoggedIn=false]
    E -- Không\n401 --> I

    H --> J[SplashScreen hideAsync]
    I --> J
    J --> K{isLoggedIn?}
    K -- Có --> L([Render tab navigator\nHome, Create, Moderate*, Notification, Profile])
    K -- Không --> M([Render tab navigator\nHome, Create, Notification, Profile])

    L --> N[useAppInitialization\nxin quyền notification]
    M --> O[Profile / Notification tab:\nhiển CTA đăng nhập cho guest]
```

*\*Tab Moderate chỉ hiển thị với MODERATOR role*
