# Sequence Diagrams — AoraForum

## Tổng quan

Các sequence diagram dưới đây mô tả chi tiết thứ tự tương tác giữa các thành phần hệ thống cho những luồng quan trọng nhất.

---

## SD-01: Đăng ký tài khoản

```mermaid
sequenceDiagram
    actor User as 👤 User
    participant App as 📱 App (SignUp Screen)
    participant UserSvc as user.service.js
    participant FnUsers as Appwrite Function\n/users/create
    participant Auth as Appwrite Auth
    participant DB as Appwrite DB\n(users collection)
    participant Noti as expo-notifications

    User->>App: Nhập email, password, username
    User->>App: Nhấn "Đăng ký"
    App->>UserSvc: signUp(email, password, username)
    UserSvc->>FnUsers: POST /create {email, password, username}
    FnUsers->>Auth: createUser(email, password)
    Auth-->>FnUsers: {accountId, ...}
    FnUsers->>DB: createRow(users)\n{accountId, username, email, default avatar}
    DB-->>FnUsers: userDocument
    FnUsers-->>UserSvc: {user: userDocument}
    UserSvc->>Auth: createEmailPasswordSession(email, pass)
    Auth-->>UserSvc: session
    UserSvc->>Noti: registerForPushNotificationsAsync()
    Noti-->>UserSvc: deviceToken (FCM token)
    UserSvc->>Auth: account.createPushTarget(deviceToken)
    Auth-->>UserSvc: push target registered
    UserSvc-->>App: user
    App->>App: GlobalProvider: setIsLoggedIn(true)\nsetServerUser(user)
    App-->>User: Redirect → Home
```

---

## SD-02: Tạo bài viết với media

```mermaid
sequenceDiagram
    actor User as 👤 User
    participant CreateScreen as 📱 Create Screen
    participant PostSvc as post.service.js
    participant Storage as Appwrite Storage
    participant DB as Appwrite DB\n(posts collection)

    User->>CreateScreen: Nhập tiêu đề, chọn topic
    User->>CreateScreen: Thêm block ảnh → chọn file từ gallery
    User->>CreateScreen: Nhấn "Đăng bài"

    CreateScreen->>PostSvc: createPost({title, topic, contentRaw, mediaAssets})

    loop Mỗi media asset
        PostSvc->>PostSvc: Validate mimeType (whitelist)
        PostSvc->>Storage: storage.createFile(bucketId, ID.unique(), file)
        alt Upload thành công
            Storage-->>PostSvc: {$id: fileId}
            PostSvc->>PostSvc: Lưu {mediaRefKey, fileId} vào uploadedMedias[]
        else Upload thất bại
            Storage-->>PostSvc: Error
            PostSvc->>Storage: Cleanup: deleteFile() cho tất cả đã upload
            PostSvc-->>CreateScreen: throw Error("Upload failed")
            CreateScreen-->>User: Toast lỗi
        end
    end

    PostSvc->>PostSvc: applyUploadedMediaFileIds()\nThay mediaRefKey → fileId trong contentRaw
    PostSvc->>DB: tablesDB.createRow(posts)\n{title, contentRaw(with fileIds), status:PENDING,\ncreator: userId, topic: topicId}
    DB-->>PostSvc: postDocument
    PostSvc-->>CreateScreen: postDocument
    CreateScreen-->>User: Toast "Bài đã gửi - chờ duyệt"
    CreateScreen->>CreateScreen: Reset form, navigate Home
```

---

## SD-03: Luồng kiểm duyệt bài viết (Moderator)

```mermaid
sequenceDiagram
    actor Mod as 👮 Moderator
    participant ModScreen as 📱 Moderate Screen
    participant ReviewScreen as 📱 Review Screen
    participant PostSvc as post.service.js
    participant FnPosts as Appwrite Function\n/posts/review
    participant DB as Appwrite DB
    participant Messaging as Appwrite Messaging
    participant FCM as Firebase FCM
    participant AuthorDevice as 📱 Author's Device

    Mod->>ModScreen: Mở tab Moderate
    ModScreen->>PostSvc: getPendingPosts({offset: 0, pageSize: 7})
    PostSvc->>DB: listRows(posts)\nWHERE status = PENDING\nORDER BY $createdAt ASC\nOFFSET 0 LIMIT 7
    DB-->>PostSvc: {rows: pendingPosts[], total: N}
    PostSvc-->>ModScreen: pendingPosts, total

    Mod->>ModScreen: Nhấn vào bài
    ModScreen->>ReviewScreen: navigate /moderation/{postId}
    ReviewScreen->>PostSvc: getPostById(postId)
    PostSvc->>DB: listRows WHERE $id = postId
    DB-->>PostSvc: fullPostDocument
    PostSvc-->>ReviewScreen: post (với content, creator, topic)
    ReviewScreen-->>Mod: Hiển thị full nội dung

    Mod->>ReviewScreen: Nhấn "Duyệt"
    ReviewScreen-->>Mod: Modal xác nhận "Duyệt bài này?"
    Mod->>ReviewScreen: Xác nhận

    ReviewScreen->>PostSvc: reviewPost({postId, action: 'accept'})
    PostSvc->>PostSvc: account.createJWT()
    PostSvc->>FnPosts: POST /review\n{postId, action:'accept', jwt}

    FnPosts->>FnPosts: Verify JWT, check role = MODERATOR
    FnPosts->>DB: updateRow(posts, postId)\n{status: 'PUBLISHED'}
    DB-->>FnPosts: OK
    FnPosts->>DB: createRow(notifications)\n{type: SYSTEM_POST_APPROVED,\nrecipient: post.creator,\nisRead: false}
    DB-->>FnPosts: OK
    FnPosts->>Messaging: createMessage(target: creatorId)
    Messaging->>FCM: Push payload
    FCM->>AuthorDevice: 🔔 "Bài viết của bạn đã được duyệt!"

    FnPosts-->>PostSvc: {message: "Post approved"}
    PostSvc-->>ReviewScreen: success
    ReviewScreen-->>Mod: Toast "Đã duyệt"
    ReviewScreen->>ReviewScreen: emit DeviceEventEmitter\n'moderationAction'
    ReviewScreen->>ModScreen: navigate back
    ModScreen->>PostSvc: Refresh queue (bài vừa duyệt biến mất)
```

---

## SD-04: Vote bài viết

```mermaid
sequenceDiagram
    actor User as 👤 User
    participant PostCard as 📱 PostCard
    participant VoteHook as usePostVote hook
    participant PostSvc as post.service.js
    participant FnPosts as Appwrite Function\n/vote
    participant DB as Appwrite DB

    User->>PostCard: Nhấn nút Upvote
    PostCard->>VoteHook: handleVote('upVote')

    VoteHook->>VoteHook: Kiểm tra cooldown (400ms)
    alt Cooldown chưa hết
        VoteHook-->>PostCard: Bỏ qua (debounce)
    else Cooldown đã hết
        VoteHook->>VoteHook: Optimistic update\nUI hiện upVoteQty + 1
        PostCard-->>User: Số vote tăng ngay lập tức

        VoteHook->>PostSvc: votePost({postId, action:'upVote'})
        PostSvc->>PostSvc: account.createJWT()
        PostSvc->>FnPosts: POST /vote\n{postId, action:'upVote', jwt}

        FnPosts->>FnPosts: Verify JWT → userId
        FnPosts->>DB: Query votes WHERE post=postId AND user=userId

        alt Chưa có vote
            FnPosts->>DB: createRow(votes)\n{post, user, voteValue: 1}
            FnPosts->>DB: updateRow(posts)\n{upVoteQty: +1}
        else Cùng chiều (đã upvote)
            FnPosts->>DB: deleteRow(votes)
            FnPosts->>DB: updateRow(posts)\n{upVoteQty: -1}
        else Ngược chiều (đã downvote)
            FnPosts->>DB: updateRow(votes)\n{voteValue: 1}
            FnPosts->>DB: updateRow(posts)\n{upVoteQty: +1, downVoteQty: -1}
        end

        FnPosts-->>PostSvc: {post: updatedPost}
        PostSvc-->>VoteHook: updatedPost
        VoteHook->>VoteHook: Sync UI với real data từ server
        PostCard-->>User: Số vote chính xác từ server
    end
```

---

## SD-05: Loading thông báo và Mark as Read

```mermaid
sequenceDiagram
    actor User as 👤 User
    participant NotiScreen as 📱 Notification Screen
    participant NotiSvc as notification.service.js
    participant DB as Appwrite DB\n(notifications collection)

    User->>NotiScreen: Mở tab Notification
    NotiScreen->>NotiSvc: getNotifications({userId, filter:'all', cursor:null, pageSize:10})
    NotiSvc->>DB: listRows(notifications)\nWHERE recipient = userId\nORDER BY $updatedAt DESC\nLIMIT 10
    DB-->>NotiSvc: notificationRows[]
    NotiSvc-->>NotiScreen: notifications[]
    NotiScreen-->>User: Danh sách thông báo

    User->>NotiScreen: Chọn filter "Hệ thống"
    NotiScreen->>NotiSvc: getNotifications({userId, filter:'system', cursor:null})
    NotiSvc->>DB: listRows\nWHERE recipient = userId\nAND type STARTS_WITH 'SYSTEM_'\nLIMIT 10
    DB-->>NotiSvc: filteredNotifications[]
    NotiSvc-->>NotiScreen: filteredNotifications

    User->>NotiScreen: Nhấn vào một thông báo
    NotiScreen->>NotiSvc: markNotificationAsRead(notificationId)
    NotiSvc->>DB: updateRow(notifications, id)\n{isRead: true, readAt: ISO_NOW}
    DB-->>NotiSvc: OK
    NotiSvc-->>NotiScreen: Cập nhật isRead = true trong state

    User->>NotiScreen: Nhấn "Đọc tất cả"
    NotiScreen->>NotiSvc: markAllNotificationsAsRead(userId)
    NotiSvc->>DB: listRows WHERE recipient=userId AND isRead=false\nLIMIT 200
    DB-->>NotiSvc: unreadList[]
    NotiSvc->>DB: Promise.all:\n  updateRow(id, {isRead:true, readAt:now})\n  × unreadList.length
    DB-->>NotiSvc: All OK
    NotiSvc-->>NotiScreen: Cập nhật tất cả isRead = true
    NotiScreen-->>User: Badge về 0
```

---

## SD-06: App Initialization (Cold Start)

```mermaid
sequenceDiagram
    participant SplashScreen as 🖼️ Splash Screen
    participant Layout as app/_layout.jsx
    participant GlobalProvider as GlobalProvider
    participant UserSvc as user.service.js
    participant Auth as Appwrite Auth
    participant DB as Appwrite DB

    SplashScreen->>Layout: App mount
    Layout->>GlobalProvider: Mount GlobalProvider
    GlobalProvider->>UserSvc: getCurrentUser()
    UserSvc->>Auth: account.get()

    alt Session hợp lệ
        Auth-->>UserSvc: {$id: accountId, email, ...}
        UserSvc->>DB: listRows(users)\nWHERE accountId = account.$id\nSELECT [*, userRole.role.name, ...]
        DB-->>UserSvc: userDocument

        alt userRole is null
            UserSvc->>UserSvc: Inject default role {name: 'USER'}
        end

        UserSvc-->>GlobalProvider: userDocument
        GlobalProvider->>GlobalProvider: setIsLoggedIn(true)\nsetServerUser(user)\nsetIsLoading(false)
        SplashScreen->>SplashScreen: hideAsync()
        Layout-->>Layout: Render tabs navigator
    else Không có session (401)
        Auth-->>UserSvc: AppwriteException 401
        UserSvc-->>GlobalProvider: null
        GlobalProvider->>GlobalProvider: setIsLoggedIn(false)\nsetIsLoading(false)
        SplashScreen->>SplashScreen: hideAsync()
        Layout-->>Layout: Render auth navigator\n(Sign In / Sign Up)
    end
```
