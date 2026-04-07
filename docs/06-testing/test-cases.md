# Test Cases — AoraForum

## Tổng quan

Danh sách test cases chi tiết theo feature. Bao gồm cả unit test cases (Jest) và manual test cases cho QA.

**Legend:**  
`[U]` = Unit test (Jest) | `[M]` = Manual test | `P` = Pass | `F` = Fail | `-` = Not run

---

## TC-01: Authentication

### TC-01-01 — Sign Up

| ID | Test case | Type | Input | Expected | Status |
|---|---|---|---|---|---|
| 01-01-01 | Đăng ký với email hợp lệ | U+M | email + pass + username | User document tạo, session active | - |
| 01-01-02 | Đăng ký email đã tồn tại | U+M | Email đã dùng | Error "Email đã được sử dụng", không tạo user | - |
| 01-01-03 | Đăng ký password < 8 ký tự | M | pass = "abc" | Validation error trước khi call API | - |
| 01-01-04 | Đăng ký username trống | M | username = "" | Validation error | - |

### TC-01-02 — Sign In

| ID | Test case | Type | Input | Expected | Status |
|---|---|---|---|---|---|
| 01-02-01 | Đăng nhập đúng thông tin | M | email + pass | Redirect về Home, isLoggedIn = true | - |
| 01-02-02 | Đăng nhập sai mật khẩu | M | email hợp lệ, sai pass | Toast lỗi, không redirect | - |
| 01-02-03 | `getAccount()` với 401 | U | mock account.get() throws 401 | Return null (không throw) | - |
| 01-02-04 | Push target đăng ký sau login | M | Đăng nhập trên device mới | Device token được tạo trong Appwrite | - |

### TC-01-03 — Session Persistence

| ID | Test case | Type | Expected | Status |
|---|---|---|---|---|
| 01-03-01 | Close app, mở lại | M | Không cần đăng nhập lại | - |
| 01-03-02 | `getCurrentUser()` với user không có userRole | U | Inject default role {name: 'USER'} | - |

---

## TC-02: Post Creation

| ID | Test case | Type | Input | Expected | Status |
|---|---|---|---|---|---|
| 02-01 | `applyUploadedMediaFileIds()` thay đúng fileId | U | contentRaw với mediaRefKey + uploaded map | fileId được thay, mediaRefKey bị xóa | - |
| 02-02 | `applyUploadedMediaFileIds()` không ảnh hưởng paragraph blocks | U | contentRaw có paragraph + image blocks | Chỉ image block được thay | - |
| 02-03 | Upload media với MIME không hợp lệ | U | asset.mimeType = "image/gif" | `isAllowedPostMedia()` return false, error thrown | - |
| 02-04 | Upload thất bại → cleanup | U | mock 2nd upload throws | Cleanup `deleteFile` được gọi cho file đã upload | - |
| 02-05 | Tạo bài text-only | M | Tiêu đề + 1 paragraph, không media | Bài tạo với status PENDING | - |
| 02-06 | Tạo bài với ảnh | M | Tiêu đề + 1 image block | Ảnh hiển thị đúng trong review screen | - |
| 02-07 | Tạo bài thiếu tiêu đề | M | Tiêu đề trống | Validation error, không submit | - |
| 02-08 | Tạo bài thiếu topic | M | Không chọn topic | Validation error, không submit | - |

---

## TC-03: Vote

| ID | Test case | Type | Input | Expected | Status |
|---|---|---|---|---|---|
| 03-01 | `mergeUserVotes()` với empty votesMap | U | posts[] + {} | Tất cả posts.userVote = null | - |
| 03-02 | `mergeUserVotes()` với upvote | U | posts[] + {postId: 1} | post.userVote = "upVote" | - |
| 03-03 | `mergeUserVotes()` với downvote | U | posts[] + {postId: -1} | post.userVote = "downVote" | - |
| 03-04 | Cooldown 400ms | U | 2 calls trong 300ms | 2nd call bị reject (cooldown active) | - |
| 03-05 | Optimistic UI upvote | M | Nhấn upvote | Số tăng ngay trước khi server response | - |
| 03-06 | Toggle off upvote | M | Nhấn upvote 2 lần | Lần 1: tăng, lần 2: về số cũ | - |
| 03-07 | Đổi từ upvote sang downvote | M | Upvote → Downvote | upVote -1, downVote +1, UI đúng | - |
| 03-08 | Vote khi chưa đăng nhập | M | Guest nhấn vote | Nút vote bị disabled, không gọi API | - |
| 03-09 | Rollback khi server lỗi | M | Mock server error | UI rollback + toast lỗi | - |

---

## TC-04: Comments

| ID | Test case | Type | Input | Expected | Status |
|---|---|---|---|---|---|
| 04-01 | Load comments sort newest | M | Mở Comments screen | Comments sắp xếp mới nhất đầu | - |
| 04-02 | Đổi sort sang oldest | M | Tap "Cũ nhất" | List reset, load lại theo oldest | - |
| 04-03 | Đổi sort sang relevant | M | Tap "Liên quan" | List sort theo upVoteQty desc | - |
| 04-04 | Infinite scroll comments | M | Scroll đến cuối (10+ comments) | Tải thêm 10 comments | - |
| 04-05 | Gửi comment rỗng | M | Empty input, tap Gửi | Không submit | - |
| 04-06 | Gửi comment hợp lệ | M | Nhập text, gửi | Comment xuất hiện đầu list (sort newest) | - |

---

## TC-05: Notification

| ID | Test case | Type | Input | Expected | Status |
|---|---|---|---|---|---|
| 05-01 | Load notifications lần đầu | M | Mở tab Notification | 10 notifications đầu hiển thị | - |
| 05-02 | Filter "Hệ thống" | U+M | filter = 'system' | Query dùng `startsWith('type', 'SYSTEM_')` | - |
| 05-03 | Filter "Follow" | U | filter = 'follow' | Query dùng `startsWith('type', 'FOLLOW_POST')` | - |
| 05-04 | Mark 1 notification read | M | Tap vào notification | isRead = true, visual thay đổi | - |
| 05-05 | Mark all read | M | Tap "Đọc tất cả" | Tất cả unread → isRead = true, badge = 0 | - |
| 05-06 | `markAllNotificationsAsRead` với 0 unread | U | unread list rỗng | Return sớm, không gọi updateRow | - |
| 05-07 | Push notification khi bài được duyệt | M | Moderator approve bài | Notification đến device trong ≤30s | - |

---

## TC-06: Moderation

| ID | Test case | Type | Input | Expected | Status |
|---|---|---|---|---|---|
| 06-01 | Tab Moderate ẩn với USER | M | Login với USER role | Tab Moderate không hiển thị | - |
| 06-02 | Tab Moderate hiện với MODERATOR | M | Login với MODERATOR role | Tab Moderate hiển thị | - |
| 06-03 | Queue hiển thị đúng bài PENDING | M | Tạo bài mới | Bài xuất hiện trong queue | - |
| 06-04 | Duyệt bài | M | Tap Duyệt → Confirm | Bài chuyển PUBLISHED, biến khỏi queue | - |
| 06-05 | Duyệt bài → notification tác giả | M | Moderator duyệt | Tác giả nhận SYSTEM_POST_APPROVED notification | - |
| 06-06 | Từ chối bài | M | Tap Từ chối → Confirm | Bài bị xóa, biến khỏi queue | - |
| 06-07 | Từ chối bài → notification tác giả | M | Moderator từ chối | Tác giả nhận SYSTEM_POST_REJECTED notification | - |
| 06-08 | Phân trang queue (7/trang) | M | >7 bài PENDING | Page 1 hiện 7 bài, trang 2 có bài tiếp | - |

---

## TC-07: Profile

| ID | Test case | Type | Input | Expected | Status |
|---|---|---|---|---|---|
| 07-01 | Stats hiển thị đúng | M | Profile với bài đã đăng | totalPosts, publishedPostsQty, vote stats đúng | - |
| 07-02 | Danh sách bài cá nhân | M | Profile có nhiều bài | Danh sách đúng, bao gồm cả PENDING | - |
| 07-03 | Đổi avatar | M | Chọn ảnh mới | Avatar cập nhật, hiển thị mới ngay | - |
| 07-04 | Chỉnh sửa bio | M | Nhập bio mới, lưu | Bio cập nhật trong DB và UI | - |
| 07-05 | Xóa bài trong profile | M | Long press → Delete → Confirm | Bài biến khỏi list |  - |

---

## TC-08: Search

| ID | Test case | Type | Input | Expected | Status |
|---|---|---|---|---|---|
| 08-01 | Search với keyword có kết quả | M | "Jinhsi build" | Danh sách bài chứa từ đó | - |
| 08-02 | Search với keyword không có kết quả | M | "xyzxyzxyz" | EmptyState hiển thị | - |
| 08-03 | Search chỉ trả về PUBLISHED | U | Mock + status PENDING exist | Chỉ bài PUBLISHED trong kết quả | - |

---

## TC-09: Utils

| ID | Test case | Type | Function | Expected | Status |
|---|---|---|---|---|---|
| 09-01 | `parseContentRaw` đúng JSON | U | `parseContentRaw('{"blocks":[...]}')` | Return parsed object | - |
| 09-02 | `parseContentRaw` invalid JSON | U | `parseContentRaw("not-json")` | Return `{blocks: []}` hoặc throw gracefully | - |
| 09-03 | `formatDate` hôm nay | U | Date trong vòng 1 giờ | "X phút trước" | - |
| 09-04 | `formatDate` hôm qua | U | Date = yesterday | "Hôm qua" hoặc relative | - |
| 09-05 | `formatDate` > 7 ngày | U | Date = 2 tuần trước | Format ngày "DD/MM/YYYY" | - |

---

## Tổng hợp Coverage

| Feature | Total TCs | Unit | Manual | Phase |
|---|---|---|---|---|
| Auth | 9 | 4 | 5 | 1 |
| Post Creation | 8 | 4 | 4 | 1 |
| Vote | 9 | 4 | 5 | 1 |
| Comments | 6 | 0 | 6 | 1 |
| Notifications | 7 | 2 | 5 | 1 |
| Moderation | 8 | 0 | 8 | 1 |
| Profile | 5 | 0 | 5 | 1 |
| Search | 3 | 1 | 2 | 1 |
| Utils | 5 | 5 | 0 | 1 |
| **Total** | **60** | **20** | **40** | |
