# Use Cases — AoraForum

## Tổng quan

Tài liệu này liệt kê các use case chính của AoraForum, tổ chức theo actor (người tham gia). Mỗi use case mô tả một luồng tương tác hoàn chỉnh giữa người dùng và hệ thống.

---

## Danh sách Actor

| Actor | Mô tả |
|---|---|
| **Guest** | Người chưa đăng nhập — chỉ xem được danh sách bài đã publish |
| **User** | Người dùng đã đăng nhập — có thể tạo bài, bình luận, vote |
| **Moderator** | User được cấp quyền đặc biệt — có thể duyệt/từ chối bài viết |
| **System** | Appwrite backend / Functions — xử lý automation (vote, moderation, notification) |

---

## UC-01: Đăng ký tài khoản

| Mục | Chi tiết |
|---|---|
| **Actor** | Guest |
| **Mục tiêu** | Tạo tài khoản mới để sử dụng đầy đủ tính năng |
| **Tiền điều kiện** | Chưa có tài khoản với email đó |
| **Hậu điều kiện** | Tài khoản được tạo, user tự động đăng nhập, device token được đăng ký |

**Luồng chính:**
1. User nhập email, mật khẩu, username
2. Hệ thống gọi Appwrite Function `/users/create`
3. Function tạo Auth account + document trong `users` collection
4. Hệ thống tự động tạo session (đăng nhập)
5. Hệ thống xin quyền push notification và đăng ký device token lên Appwrite
6. Redirect về màn hình Home

**Luồng thay thế:**
- *Email đã tồn tại:* Hệ thống hiển thị lỗi "Email đã được sử dụng"
- *Từ chối quyền notification:* Bỏ qua bước đăng ký token — app vẫn hoạt động bình thường

---

## UC-02: Đăng nhập

| Mục | Chi tiết |
|---|---|
| **Actor** | Guest |
| **Mục tiêu** | Đăng nhập vào tài khoản hiện có |
| **Tiền điều kiện** | Đã có tài khoản hợp lệ |
| **Hậu điều kiện** | Session active, device token được cập nhật/đăng ký |

**Luồng chính:**
1. User nhập email + mật khẩu
2. Hệ thống tạo email-password session qua Appwrite Auth
3. Hệ thống đăng ký device token mới (xử lý login từ thiết bị mới)
4. GlobalProvider load thông tin user từ `users` collection
5. Redirect về Home

**Luồng thay thế:**
- *Sai email/mật khẩu:* Hệ thống hiển thị thông báo lỗi, không redirect

---

## UC-03: Xem feed trang chủ

| Mục | Chi tiết |
|---|---|
| **Actor** | User (Guest cũng có thể xem nhưng không thấy trạng thái vote của mình) |
| **Mục tiêu** | Duyệt danh sách bài viết mới nhất |
| **Tiền điều kiện** | App đã khởi động |
| **Hậu điều kiện** | Danh sách bài PUBLISHED hiển thị, trạng thái vote của user được ghép vào mỗi bài |

**Luồng chính:**
1. Hệ thống query `posts` collection: `status = PUBLISHED`, sort by `$createdAt DESC`, limit 10
2. Nếu đã đăng nhập: hệ thống fetch vote history của user và merge `userVote` vào mỗi post
3. Danh sách hiển thị dưới dạng FlatList với PostCard
4. Khi scroll đến cuối: load thêm 10 bài tiếp (cursor-based pagination)

---

## UC-04: Tạo bài viết

| Mục | Chi tiết |
|---|---|
| **Actor** | User |
| **Mục tiêu** | Tạo bài viết mới với nội dung rich text (text, ảnh, video) |
| **Tiền điều kiện** | Đã đăng nhập |
| **Hậu điều kiện** | Bài viết được tạo với status `PENDING`, chờ moderator duyệt |

**Luồng chính:**
1. User nhập tiêu đề bài
2. User chọn Topic từ danh sách
3. User soạn nội dung bằng RichTextBlockEditor:
   - Thêm block văn bản (paragraph)
   - Upload ảnh từ thư viện / camera
   - Upload video từ thư viện
4. User nhấn "Đăng bài"
5. Hệ thống upload media lên Appwrite Storage, lấy `fileId` cho từng file
6. Hệ thống thay thế `mediaRefKey` trong `contentRaw` bằng `fileId` thực
7. Hệ thống tạo document trong `posts` collection với `status = PENDING`
8. Toast thông báo "Bài đã gửi, đang chờ duyệt"

**Luồng thay thế:**
- *Upload media thất bại:* Hệ thống cleanup các file đã upload thành công, hiển thị lỗi
- *Mạng mất giữa chừng:* Hiển thị lỗi, user cần thử lại (không auto-draft)

---

## UC-05: Bỏ phiếu bài viết

| Mục | Chi tiết |
|---|---|
| **Actor** | User |
| **Mục tiêu** | Upvote hoặc downvote một bài viết |
| **Tiền điều kiện** | Đã đăng nhập; bài viết đang PUBLISHED |
| **Hậu điều kiện** | Vote được ghi nhận; `upVoteQty` / `downVoteQty` của bài được cập nhật |

**Luồng chính:**
1. User nhấn nút upvote hoặc downvote trên PostCard
2. UI cập nhật tức thì (optimistic update)
3. Hệ thống gọi Appwrite Function `/vote` với `{postId, action}`
4. Function ghi vote vào bảng `votes`, cập nhật counter trên post
5. Function trả về post đã update — UI sync lại

**Luồng thay thế:**
- *Vote lại cùng chiều:* Action bị hủy (toggle off) — Function xóa vote
- *Cooldown 400ms chưa hết:* Request bị debounce, không gửi lên server
- *Chưa đăng nhập:* Redirect đến màn đăng nhập

---

## UC-06: Bình luận bài viết

| Mục | Chi tiết |
|---|---|
| **Actor** | User |
| **Mục tiêu** | Đọc và đăng bình luận trên một bài viết |
| **Tiền điều kiện** | Đã đăng nhập; bài viết đang PUBLISHED |
| **Hậu điều kiện** | Bình luận được lưu và hiển thị trong danh sách |

**Luồng chính:**
1. User nhấn vào PostCard → vào màn Comments
2. Hệ thống load danh sách comments (mặc định sort: Mới nhất)
3. User có thể đổi sort: Mới nhất / Cũ nhất / Liên quan (upvote nhiều nhất)
4. User nhập nội dung comment, nhấn Gửi
5. Hệ thống tạo document trong `comments` collection
6. Comment mới hiện đầu danh sách (hoặc theo sort order hiện tại)

---

## UC-07: Tìm kiếm bài viết

| Mục | Chi tiết |
|---|---|
| **Actor** | User |
| **Mục tiêu** | Tìm bài theo từ khóa |
| **Tiền điều kiện** | Ứng dụng đang chạy |
| **Hậu điều kiện** | Danh sách bài phù hợp với từ khóa được hiển thị |

**Luồng chính:**
1. User nhập từ khóa vào SearchInput
2. Sau khi submit: hệ thống query `posts` với `Query.search('title', keyword)`, `status = PUBLISHED`
3. Kết quả hiển thị dạng list giống feed

**Luồng thay thế:**
- *Không tìm thấy:* Hiển thị EmptyState "Không có kết quả phù hợp"

---

## UC-08: Xem và chỉnh sửa hồ sơ cá nhân

| Mục | Chi tiết |
|---|---|
| **Actor** | User |
| **Mục tiêu** | Xem thống kê cá nhân và cập nhật thông tin profile |
| **Tiền điều kiện** | Đã đăng nhập |
| **Hậu điều kiện** | Thông tin profile được cập nhật lên Appwrite |

**Luồng chính:**
1. Vào tab Profile
2. Xem avatar, username, bio, thống kê (tổng bài, upvote nhận, downvote nhận)
3. Nhấn Edit → ProfileEditModal mở
4. Chỉnh sửa: bio, ngày sinh, giới tính, game UID
5. Lưu → hệ thống update document `users`

**Luồng thay thế (đổi avatar):**
1. Nhấn vào avatar → ProfileAvatarModal mở
2. Chọn ảnh từ thư viện / camera
3. Upload lên Appwrite Storage → cập nhật `avatar` field trong `users`

---

## UC-09: Xem và quản lý thông báo

| Mục | Chi tiết |
|---|---|
| **Actor** | User |
| **Mục tiêu** | Theo dõi các sự kiện liên quan đến mình |
| **Tiền điều kiện** | Đã đăng nhập |
| **Hậu điều kiện** | Thông báo được đọc; badge counter giảm |

**Luồng chính:**
1. Vào tab Notification
2. Hệ thống load thông báo của user (cursor-based, 10/page)
3. Lọc theo loại: Tất cả / Follow / Podcaster / Hệ thống
4. Nhấn vào từng thông báo: đánh dấu đã đọc
5. Nhấn "Đọc tất cả": đánh dấu đã đọc toàn bộ

---

## UC-10: Kiểm duyệt bài viết (Moderator)

| Mục | Chi tiết |
|---|---|
| **Actor** | Moderator |
| **Mục tiêu** | Xem xét và xử lý bài viết đang chờ duyệt |
| **Tiền điều kiện** | Đã đăng nhập với role MODERATOR |
| **Hậu điều kiện** | Bài được chuyển sang PUBLISHED hoặc bị từ chối (xóa khỏi queue) |

**Luồng chính:**
1. Vào tab Moderate (chỉ hiển thị cho Moderator)
2. Hệ thống load danh sách bài PENDING, sắp xếp cũ nhất trước, phân trang offset-based (7 bài/trang)
3. Moderator nhấn vào một bài → vào màn xem chi tiết
4. Đọc full nội dung, xem ảnh/video đính kèm
5. Nhấn **"Duyệt"** hoặc **"Từ chối"** → modal xác nhận
6. Sau khi xác nhận: hệ thống gọi Function `/posts/review` với `{postId, action: 'accept'|'deny'}`
7. Function cập nhật `status` của post; trigger notification đến tác giả
8. Bài biến mất khỏi queue; Moderator quay lại danh sách

**Luồng thay thế:**
- *Bài không còn trong queue (đã xử lý bởi Moderator khác):* Function trả về error, hiển thị thông báo và refresh queue

---

## UC-11: Xóa bài viết của mình

| Mục | Chi tiết |
|---|---|
| **Actor** | User (chủ bài) |
| **Mục tiêu** | Xóa một bài viết đã tạo |
| **Tiền điều kiện** | Đã đăng nhập; bài viết thuộc về user này |
| **Hậu điều kiện** | Bài bị xóa khỏi hệ thống; media files được cleanup |

**Luồng chính:**
1. Vào tab Profile → danh sách bài của mình
2. Long-press hoặc nhấn nút Delete trên bài
3. Hệ thống gọi Function `/post/delete` với `{postId}`
4. Function xóa document post + xóa media files trên Storage
5. Bài biến mất khỏi danh sách (optimistic: hiển thị "Đang xóa..." trước)

---

## Bảng tóm tắt Use Cases

| UC | Tên | Actor chính | Phase |
|---|---|---|---|
| UC-01 | Đăng ký tài khoản | Guest | 1 |
| UC-02 | Đăng nhập | Guest | 1 |
| UC-03 | Xem feed trang chủ | User/Guest | 1 |
| UC-04 | Tạo bài viết | User | 1 |
| UC-05 | Bỏ phiếu bài viết | User | 1 |
| UC-06 | Bình luận bài viết | User | 1 |
| UC-07 | Tìm kiếm bài viết | User | 1 |
| UC-08 | Xem/chỉnh sửa hồ sơ | User | 1 |
| UC-09 | Quản lý thông báo | User | 1 |
| UC-10 | Kiểm duyệt bài viết | Moderator | 1 |
| UC-11 | Xóa bài viết | User | 1 |
| UC-12 | Search nâng cao (filter) | User | 2 |
| UC-13 | Bookmark bài viết | User | 2 |
| UC-14 | Reply comment (nested) | User | 2 |
| UC-15 | Follow người dùng | User | 2 |
| UC-16 | Xem trang wiki Resonator | User | 3 |
| UC-17 | Submit tier list vote | User | 3 |
| UC-18 | Sử dụng Build Calculator | User | 3 |
