# Cấu trúc Frontend — AoraForum

## Tổng quan

Frontend AoraForum được tổ chức theo mô hình **Expo Router (file-based routing)** kết hợp với layered architecture: Screens → Components → Hooks → Services → Infrastructure.

---

## 1. Route Tree

```
app/
├── _layout.jsx              # Root layout — GlobalProvider, SplashScreen, font loading
├── index.jsx                # Entry point — redirect về Home hoặc Sign In
│
├── (auth)/                  # Auth group (no tab bar)
│   ├── _layout.jsx          # Stack navigator cho auth screens
│   ├── sign-in.jsx          # Màn đăng nhập
│   └── sign-up.jsx          # Màn đăng ký
│
├── (tabs)/                  # Tab group (có tab bar)
│   ├── _layout.jsx          # Tab navigator — hiển thị tab có điều kiện (Moderate = Moderator only)
│   ├── home.jsx             # 🏠 Feed trang chủ — infinite scroll
│   ├── create.jsx           # ✏️ Tạo bài viết — rich content editor
│   ├── moderate.jsx         # 🛡️ Hàng đợi kiểm duyệt (Moderator only)
│   ├── notification.jsx     # 🔔 Thông báo — filter + mark read
│   └── profile.jsx          # 👤 Hồ sơ cá nhân — stats + posts
│
├── comments/
│   └── [postId].jsx         # Màn bình luận — dynamic route theo postId
│
├── moderation/
│   └── [postId].jsx         # Màn review chi tiết bài (Moderator) — dynamic route
│
└── search/
    └── [query].jsx          # Kết quả tìm kiếm — dynamic route theo query string
```

---

## 2. Màn hình (Screens)

### `app/(auth)/sign-in.jsx`
- **Mục đích:** Form đăng nhập
- **State:** email, password, isSubmitting
- **Actions:** `signIn()` → `setIsLoggedIn(true)` → navigate Home
- **Components dùng:** `FormField`, `CustomButton`

### `app/(auth)/sign-up.jsx`
- **Mục đích:** Form đăng ký tài khoản mới
- **State:** form fields (username, email, password), isSubmitting
- **Actions:** `signUp()` → tự động `signIn()` → navigate Home
- **Components dùng:** `FormField`, `CustomButton`

### `app/(tabs)/home.jsx`
- **Mục đích:** Feed bài viết chính, tìm kiếm nhanh
- **Hooks:** `useInfiniteScroll(getPostsInHome)`, `useGlobalContext`
- **Features:** Infinite FlatList, skeleton loader, pull-to-refresh, search input
- **Components dùng:** `PostCard`, `SearchInput`, `EmptyState`, `Trending`

### `app/(tabs)/create.jsx`
- **Mục đích:** Tạo bài viết mới với rich content
- **State:** title, selectedTopic, contentBlocks, mediaAssets, isSubmitting
- **Hooks:** `useAppwrite(getTopics)`, `useGlobalContext`
- **Components dùng:** `RichTextBlockEditor`, `FormField`, `CustomButton`

### `app/(tabs)/moderate.jsx`
- **Mục đích:** Hiển thị hàng đợi bài chờ duyệt (Moderator only)
- **Hooks:** `usePagination(getPendingPosts)`, `useGlobalContext`
- **Features:** Offset pagination, page number UI, auto-refresh after action
- **Components dùng:** `ModerationCard`, `EmptyState`

### `app/(tabs)/notification.jsx`
- **Mục đích:** Feed thông báo với filter và mark-read
- **Hooks:** `useNotificationFeed`, `useGlobalContext`
- **Features:** Filter chips (All/Follow/Podcaster/System), infinite scroll, mark all read
- **Components dùng:** `NotificationCard`

### `app/(tabs)/profile.jsx`
- **Mục đích:** Hồ sơ user — stats, danh sách bài, edit profile
- **State:** localUser (sync từ server), showAvatarModal, showEditModal
- **Hooks:** `useInfiniteScroll(getPostsInProfile)`, `useGlobalContext`
- **Components dùng:** `PostCard`, `ProfileAvatarModal`, `ProfileEditModal`, `ProfileRoleInfoCard`

### `app/comments/[postId].jsx`
- **Mục đích:** Đọc và tương tác với comments của một bài viết
- **Params:** `postId` (từ Expo Router dynamic segment)
- **Features:** Sort tabs, infinite scroll, comment input, floating back button
- **Components dùng:** `CommentCard`

### `app/moderation/[postId].jsx`
- **Mục đích:** Xem chi tiết và review bài đang PENDING (Moderator only)
- **Params:** `postId`
- **Actions:** `reviewPost({postId, action: 'accept'|'deny'})` → notification → navigate back
- **Components dùng:** `RichTextBlockEditor` (view mode), `CustomButton`

### `app/search/[query].jsx`
- **Mục đích:** Hiển thị kết quả tìm kiếm
- **Params:** `query` (từ SearchInput trên Home)
- **Hooks:** `useAppwrite(searchPosts, query)`
- **Components dùng:** `PostCard`, `EmptyState`

---

## 3. Component Library

### `PostCard`
| Prop | Type | Mô tả |
|---|---|---|
| `post` | Post object | Dữ liệu bài viết (bao gồm `userVote`) |
| `onDeletePost` | Function | Callback khi xóa (chỉ profile) |

**Nội dung hiển thị:** Avatar tác giả, tên, topic chip, thời gian, tiêu đề, preview nội dung, số upvote/downvote, nút vote.

---

### `CommentCard`
| Prop | Type | Mô tả |
|---|---|---|
| `comment` | Comment object | Dữ liệu bình luận |

**Nội dung:** Avatar, username, nội dung, thời gian, upvote count.

---

### `ModerationCard`
| Prop | Type | Mô tả |
|---|---|---|
| `post` | Post (PENDING) | Bài chờ duyệt |
| `onPress` | Function | Navigate đến review screen |

---

### `NotificationCard`
| Prop | Type | Mô tả |
|---|---|---|
| `notification` | Notification object | Dữ liệu thông báo |
| `onPress` | Function | Mark read + navigate |

**Visual:** isRead state → background color khác (unread = highlight).

---

### `RichTextBlockEditor`
| Prop | Type | Mô tả |
|---|---|---|
| `blocks` | Block[] | Danh sách blocks hiện tại |
| `onChange` | Function | Callback khi blocks thay đổi |
| `viewOnly` | Boolean | Chỉ hiển thị không edit (dùng ở review screen) |

**Block types hỗ trợ:** `paragraph` (text input), `image` (Image component), `video` (Expo Video component)

---

### `FormField`
Input field tái sử dụng cho auth forms và profile edit. Props: `label`, `value`, `onChangeText`, `placeholder`, `secureTextEntry`, `keyboardType`.

---

### `CustomButton`
Button với loading state. Props: `title`, `onPress`, `isLoading`, `containerStyles`, `textStyles`, `variant`.

---

### `SearchInput`
Search bar với submit handler. Props: `initialQuery`, `onSearch`. Navigate đến `search/[query]` khi submit.

---

### `EmptyState`
Placeholder UI khi không có data. Props: `title`, `subtitle`, `showButton`.

---

### `GlobalToast`
Toast notification wrapper dùng `react-native-toast-message`. Mount tại root layout.

---

### `ProfileAvatarModal`
Bottom sheet modal để thay avatar. Props: `visible`, `onClose`, `onAvatarUpdated`.

### `ProfileEditModal`
Modal form chỉnh sửa thông tin profile. Props: `visible`, `onClose`, `user`, `onSaved`.

### `ProfileRoleInfoCard`
Card hiển thị role badge với animation (dùng `useRoleInfoAnimation`). Props: `role`.

### `HelpPopover`
Tooltip/popover giải thích tính năng. Props: `content`, `visible`.

### `InforBox`
Info box alert dạng banner. Props: `type` (`info`|`warning`|`error`), `message`.

---

## 4. Hooks

### `GlobalProvider` / `useGlobalContext`
- **State:** `isLoggedIn`, `setIsLoggedIn`, `serverUser`, `setServerUser`, `isLoading`
- **Init:** Chạy `getCurrentUser()` khi mount — check session hiện có

### `useAppwrite(fn, options?)`
- **Options:** `{ autoFetch = true, deps = [], initialData = [] }`
- **Returns:** `{ data, serverData, error, isLoading, refetch }`
- **Pattern:** Gọi function `fn` khi mount (nếu `autoFetch = true`), update state khi response về

### `useInfiniteScroll(fetchFn, options?)`
- **Options:** `{ pageSize = 10, deps = [] }`
- **Returns:** `{ posts, isLoading, isFetchingMore, hasMore, error, loadMore, reset }`
- **Methods:** `loadMore()` (trigger bởi FlatList `onEndReached`), `reset()` (reload từ đầu, tự chạy khi deps thay đổi)
- **Pagination:** Cursor-based — cursor giữ trong `ref`, không expose ra ngoài

### `usePagination(fetchFn, options?)`
- **Options:** `{ pageSize = 10, deps = [] }`
- **Mục đích:** Offset-based pagination cho Moderate screen
- **Returns:** `{ posts, totalCount, totalPages, currentPage, isLoading, isRefreshing, error, goToPage, refresh, removePost }`
- **Methods:** `goToPage(n)`, `refresh()` (reset về trang 1), `removePost(id)` (xóa item khỏi local list không gọi API lại)

### `usePostVote(initialPost)`
- **State:** `upVoteQty`, `downVoteQty`, `userVote`, `isVoting`
- **Methods:** `handleVote(action)` — optimistic update + API call + rollback on error
- **Cooldown:** 400ms via `useRef(lastVoteTime)`

### `useNotificationFeed`
- **State:** notifications feed, unread count, active filter
- **Methods:** `markRead(id)`, `markAllRead()`, `setFilter(type)`, `loadMore()`

### `useTopic(serverTopics)`
- **Mục đích:** Sync server topics vào local state cho Create screen
- **Returns:** `{ localTopics, setLocalTopics }`

### `useCommentList(postId)`
- **Mục đích:** Quản lý paginated comments cho một bài viết với sort control
- **Returns:** `{ comments, isLoading, isFetchingMore, hasMore, loadMore, sortOrder, setSortOrder }`
- **Sort options:** `'newest'` | `'oldest'` | `'relevant'`

### `useNotification`
- **Mục đích:** Setup push notification listeners khi app khởi động
- **Exports:** `registerForPushNotificationsAsync()` — xin quyền và lấy FCM token

### `useAppInitialization`
- **Mục đích:** Logic chạy 1 lần sau khi app load: xin các quyền hệ thống (notification, storage)
- **Chạy tại:** `app/_layout.jsx` sau khi fonts loaded

### `useBottomSheetMotion`
- **Mục đích:** Reanimated animation cho bottom sheet UI
- **Returns:** Animated values và handlers cho slide up/down

### `useRoleInfoAnimation`
- **Mục đích:** Entrance animation cho `ProfileRoleInfoCard`

---

## 5. Routing & Navigation

**Auth guard pattern:**
```jsx
// app/_layout.jsx
// Sau khi GlobalProvider load xong:
if (!isLoading) {
  if (isLoggedIn) {
    // render tabs layout
  } else {
    // redirect to sign-in
  }
}
```

**Protected tabs:**
```jsx
// app/(tabs)/_layout.jsx
const isModerator = serverUser?.userRole?.role?.name === 'MODERATOR'
// Tab "Moderate" chỉ render nếu isModerator === true
```

**Deep links (Expo Router):**
- `aora://home` → Home tab
- `aora://comments/{postId}` → Comments screen
- Tap push notification → Expo Router tự handle deeplink

---

## 6. Styling Conventions

**NativeWind utility classes** — sử dụng classnames Tailwind trực tiếp:
```jsx
<View className="flex-1 bg-primary px-4 pt-6">
  <Text className="text-white font-psemibold text-xl">...</Text>
</View>
```

**Design tokens chính:**
| Token | Tailwind class | Value |
|---|---|---|
| Background | `bg-primary` | `#161622` |
| Accent | `bg-secondary` | `#FFA001` |
| Text chính | `text-white` | `#FFFFFF` |
| Text phụ | `text-gray-100` | `#CDCDE0` |

**Custom fonts:**
- `font-pregular` — Poppins Regular
- `font-pmedium`, `font-psemibold`, `font-pbold`
