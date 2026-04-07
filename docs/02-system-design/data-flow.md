# Data Flow — AoraForum

## Tổng quan

Tài liệu này mô tả chi tiết cách dữ liệu di chuyển qua từng tầng của hệ thống cho các tình huống chính. Mỗi flow bao gồm: nguồn dữ liệu, transformations, và đích đến cuối cùng.

---

## Flow 1 — Post Creation & Media Upload

```mermaid
flowchart LR
    subgraph UserDevice["📱 User Device"]
        Editor["RichTextBlockEditor\n{type, content/uri, mediaRefKey}"]
        MediaPicker["expo-image-picker\n{uri, mimeType, fileName, fileSize}"]
    end

    subgraph PostService["post.service.js"]
        Validate["Validate\nmimeType whitelist\nJPEG · PNG · MP4 · MOV"]
        UploadMedia["uploadPostMedias()\nforeach media:\n  storage.createFile()"]
        MergeContent["applyUploadedMediaFileIds()\nthay mediaRefKey → fileId\ntrong contentRaw JSON"]
        CreatePost["tablesDB.createRow()\nposts collection\nstatus = PENDING"]
    end

    subgraph AppwriteStorage["☁️ Appwrite Storage"]
        Bucket["Media Bucket\nbucketId = storageId"]
    end

    subgraph AppwriteDB["☁️ Appwrite DB"]
        PostsCollection["posts collection\n{title, contentRaw, status=PENDING\ncreator, topic}"]
    end

    MediaPicker --> Editor
    Editor -- "List of media assets\n+ blocks with mediaRefKey" --> Validate
    Validate -- "Allowed media" --> UploadMedia
    UploadMedia -- "createFile(bucketId, fileId, file)" --> Bucket
    Bucket -- "fileId" --> MergeContent
    Editor -- "contentRaw (raw blocks)" --> MergeContent
    MergeContent -- "contentRaw (fileId replaced)" --> CreatePost
    CreatePost -- "document" --> PostsCollection
```

**contentRaw structure:**
```json
{
  "blocks": [
    { "type": "paragraph", "content": "Đây là text block" },
    { "type": "image", "fileId": "abc123xyz", "mediaRefKey": null },
    { "type": "video", "fileId": "def456uvw", "mediaRefKey": null }
  ]
}
```
*Trước upload: `fileId: null, mediaRefKey: "local_key_1"`*  
*Sau upload: `fileId: "abc123xyz", mediaRefKey` bị xóa*

---

## Flow 2 — Feed Loading với Vote Merge

```mermaid
flowchart TD
    subgraph HomeScreen["app/tabs/home.jsx"]
        UseInfiniteScroll["useInfiniteScroll\ngetPostsInHome(cursor, pageSize=10)"]
    end

    subgraph PostService["post.service.js"]
        ListPublished["listPublishedPosts()\nQuery.equal(status, PUBLISHED)\nQuery.orderDesc(createdAt)\nQuery.limit(10)\nQuery.cursorAfter(cursor)"]
        GetVotes["getUserVotesMap(userId)\nQuery.equal(id, userId)\nQuery.select(votes.$id, votes.voteValue, votes.post)"]
        MergeVotes["mergeUserVotes(posts, votesMap)\nthêm userVote: 'upVote'|'downVote'|null\nvào mỗi post"]
    end

    subgraph AppwriteDB["☁️ Appwrite DB"]
        PostsTable["posts collection"]
        UsersTable["users collection\n(join votes relationship)"]
    end

    UseInfiniteScroll --> ListPublished
    ListPublished -- "tablesDB.listRows" --> PostsTable
    PostsTable -- "rows[]" --> MergeVotes
    ListPublished --> GetVotes
    GetVotes -- "tablesDB.listRows\nwith votes expand" --> UsersTable
    UsersTable -- "votesMap {postId: voteValue}" --> MergeVotes
    MergeVotes -- "posts[] with userVote" --> UseInfiniteScroll
    UseInfiniteScroll -- "state update" --> HomeScreen
```

---

## Flow 3 — Vote Processing (qua Appwrite Function)

```mermaid
flowchart LR
    subgraph Client["📱 Client"]
        VoteHook["usePostVote\noptimistic update"]
        JWT["account.createJWT()\nshort-lived JWT"]
    end

    subgraph PostService["post.service.js"]
        VotePost["votePost(postId, action)\nexecutePostsFunction(/vote)"]
    end

    subgraph AppwriteFn["☁️ Appwrite Function: postsFunction"]
        AuthVerify["Verify Bearer JWT\nExtract userId"]
        CheckVote{"Vote record\ntồn tại?"}
        ToggleOff["Xóa vote record\nDecrement counter"]
        FlipVote["Update vote record\nAdjust both counters"]
        NewVote["Tạo vote record\nIncrement counter"]
        ReturnPost["Return: updatedPost"]
    end

    subgraph AppwriteDB["☁️ DB"]
        Votes["votes table"]
        Posts["posts table"]
    end

    VoteHook -- "optimistic UI" --> Client
    JWT --> VotePost
    VotePost -- "POST /vote\n{postId, action, jwt}" --> AuthVerify
    AuthVerify --> CheckVote
    CheckVote -- "Same action" --> ToggleOff
    CheckVote -- "Opposite action" --> FlipVote
    CheckVote -- "No record" --> NewVote
    ToggleOff & FlipVote & NewVote --> Votes
    ToggleOff & FlipVote & NewVote --> Posts
    Posts --> ReturnPost
    ReturnPost -- "updatedPost" --> VoteHook
    VoteHook -- "sync real data" --> Client
```

---

## Flow 4 — Moderation & Notification Pipeline

```mermaid
flowchart TD
    subgraph Moderator["👮 Moderator Client"]
        ReviewAction["Nhấn Duyệt / Từ chối\nreviewPost(postId, 'accept'|'deny')"]
    end

    subgraph PostService["post.service.js"]
        ExecReview["executePostsFunction\nPOST /review\n{postId, action, jwt}"]
    end

    subgraph AppwriteFn["☁️ Appwrite Function: postsFunction"]
        VerifyMod["Verify JWT\nCheck role = MODERATOR"]
        UpdateStatus["Update posts.status\n'accept' → PUBLISHED\n'deny' → delete document"]
        CreateNoti["Create notification document\ntype: SYSTEM_POST_APPROVED\n    | SYSTEM_POST_REJECTED\nrecipient: post.creator"]
        SendPush["Appwrite Messaging\ncreateMessage(target: creatorId)"]
    end

    subgraph AppwriteDB["☁️ DB"]
        PostsCol["posts collection"]
        NotiCol["notifications collection"]
    end

    subgraph Firebase["🔥 Firebase → 📱 Device"]
        FCM["FCM → Push Notification"]
    end

    ReviewAction --> ExecReview
    ExecReview --> VerifyMod
    VerifyMod --> UpdateStatus
    UpdateStatus --> PostsCol
    UpdateStatus --> CreateNoti
    CreateNoti --> NotiCol
    CreateNoti --> SendPush
    SendPush --> FCM
```

---

## Flow 5 — Notification Feed Loading

```mermaid
flowchart TD
    subgraph NotificationScreen["app/tabs/notification.jsx"]
        UseNotiFeed["useNotificationFeed\ngetNotifications(userId, filter, cursor)"]
        UnreadBadge["Unread badge count\ncount(isRead=false)"]
    end

    subgraph NotiService["notification.service.js"]
        GetNotis["getNotifications()\nQuery.equal(recipient, userId)\nQuery.orderDesc(updatedAt)\nOptional: Query.startsWith(type, filterPrefix)\nQuery.cursorAfter(cursor)"]
        MarkRead["markNotificationAsRead(id)\ntablesDB.updateRow\n{isRead:true, readAt:now}"]
        MarkAllRead["markAllNotificationsAsRead(userId)\n1. List all unread (limit 200)\n2. Promise.all updateRow"]
    end

    subgraph AppwriteDB["☁️ DB"]
        NotiCollection["notifications collection\n{type, isRead, content, count\nlastActors[], actor, post, comment}"]
    end

    UseNotiFeed --> GetNotis
    GetNotis -- "tablesDB.listRows" --> NotiCollection
    NotiCollection -- "notification rows[]" --> UseNotiFeed
    UseNotiFeed --> UnreadBadge

    UseNotiFeed -- "User taps noti" --> MarkRead
    UseNotiFeed -- "User taps Mark All" --> MarkAllRead
    MarkRead --> NotiCollection
    MarkAllRead --> NotiCollection
```

---

## Flow 6 — Global Auth State (App boot)

```mermaid
flowchart TD
    AppBoot([App._layout.jsx\nmounts GlobalProvider]) --> CheckSession["account.get()\nAppwrite SDK"]
    CheckSession -- "session exists" --> GetUser["tablesDB.listRows\nusers WHERE accountId = account.$id\ninclude: userRole.role.name"]
    CheckSession -- "401 Unauthorized" --> SetLoggedOut["setIsLoggedIn(false)\nsetServerUser(null)"]
    GetUser -- "User document found" --> CheckRole{"userRole\nnull?"}
    CheckRole -- "null\n(normal user)" --> InjectDefault["userRole = {role: {name:'USER'}}"]
    CheckRole -- "has role" --> SetLoggedIn
    InjectDefault --> SetLoggedIn["setIsLoggedIn(true)\nsetServerUser(userDoc)\nsetIsLoading(false)"]
    SetLoggedOut --> SetIsLoading["setIsLoading(false)"]
    SetIsLoading --> RenderLayout
    SetLoggedIn --> RenderLayout{{"isLoggedIn ?"}}
    RenderLayout -- "true" --> TabsNav["Render tabs layout\nHome · Create · Moderate* · Noti · Profile"]
    RenderLayout -- "false" --> AuthNav["Render auth layout\nSign In / Sign Up"]
```

---

## Data Transformations Summary

| Điểm dữ liệu | Raw format | Transformed format | Nơi transform |
|---|---|---|---|
| contentRaw (trước upload) | `{blocks: [{type: 'image', mediaRefKey: 'key1', fileId: null}]}` | `{blocks: [{type: 'image', fileId: 'abc123'}]}` | `post.service.js → applyUploadedMediaFileIds()` |
| userVote state | `votes[].voteValue: 1 \| -1` | `userVote: 'upVote' \| 'downVote' \| null` | `post.service.js → mergeUserVotes()` |
| userRole | `null` (no role record) | `{role: {name: 'USER', description: '...'}}` | `user.service.js → getCurrentUser()` |
| notification timestamp | ISO string | Relative time ("3 phút trước") | `utils/datetime.js` |
| file URL | `fileId` | Full HTTPS URL | `post.service.js → getPostMediaViewUrl()` |
