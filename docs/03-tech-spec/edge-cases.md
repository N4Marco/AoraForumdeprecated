# Edge Cases — AoraForum

## Tổng quan

Tài liệu này liệt kê các trường hợp biên (edge cases) và cách hệ thống xử lý chúng. Mỗi edge case được phân loại theo feature và mức độ rủi ro.

**Mức độ rủi ro:** 🔴 Cao (data loss / security) | 🟡 Trung bình (UX broken) | 🟢 Thấp (cosmetic)

---

## 1. Authentication & Session

### EC-AUTH-01 — Session hết hạn giữa chừng
🟡 **Tình huống:** User mở app sau nhiều ngày không dùng, session đã expired.

**Hành vi hiện tại:**
- `account.get()` trả về 401
- `getCurrentUser()` return `null`
- `GlobalProvider` set `isLoggedIn = false`
- App render Auth stack

**Xử lý:** Đã handled — 401 được catch và xử lý gracefully trong `getAccount()`.

---

### EC-AUTH-02 — Đăng nhập trên nhiều thiết bị
🟢 **Tình huống:** User đăng nhập trên cả điện thoại cũ và mới.

**Hành vi:** Appwrite hỗ trợ nhiều sessions đồng thời. Mỗi thiết bị sẽ có push target riêng. Push notification gửi đến cả hai thiết bị — đây là behavior mong muốn.

---

### EC-AUTH-03 — Từ chối quyền push notification
🟢 **Tình huống:** User từ chối cấp quyền notification khi app xin.

**Xử lý:** `registerForPushNotificationsAsync()` trả về `null`. Code kiểm tra `if (deviceToken)` trước khi gọi `createPushTarget` — app tiếp tục hoạt động bình thường, chỉ không nhận push.

---

## 2. Post Creation

### EC-POST-01 — Mất mạng giữa chừng khi upload media
🔴 **Tình huống:** Đang upload file thứ 2 trong luồng 3 files thì mạng ngắt.

**Hành vi hiện tại:**
- `uploadPostMedias()` throw error
- `cleanupUploadedPostMedias()` được gọi với `Promise.allSettled` — xóa file đã upload thành công
- Bài viết **không** được tạo
- Toast lỗi hiển thị cho user

**Rủi ro còn lại:** Nếu network lỗi 1 chiều (upload OK nhưng response bị drop), file có thể orphan trên Storage. Không có cron job cleanup hiện tại.

**Mitigation Phase 2:** Scheduled Appwrite Function check orphan files định kỳ.

---

### EC-POST-02 — Content rỗng (chỉ có media, không có text)
🟢 **Tình huống:** User tạo bài chỉ có ảnh, không có text block nào.

**Hành vi:** Không có validation ngăn điều này. Bài được tạo với `contentRaw = {blocks: [{type: 'image', fileId: '...'}]}`. Moderator sẽ quyết định có duyệt không.

---

### EC-POST-03 — Duplicate submit (double tap nút Đăng)
🟡 **Tình huống:** User tap nhanh hai lần vào nút "Đăng bài".

**Hành vi hiện tại:** Nút bị disable trong lúc đang upload (loading state). Không có vấn đề duplicate.

---

### EC-POST-04 — User xóa bài đang trong quá trình được Moderator review
🟡 **Tình huống:** Moderator đang xem chi tiết bài, lúc đó tác giả xóa bài.

**Hành vi:**
- Tác giả xóa → Function `/post/delete` xóa document
- Moderator nhấn "Duyệt" → Function `/review` query bài → trả về error "Post not found"
- ReviewScreen hiển thị toast lỗi và navigate back

**Không** có phantom state — Function xử lý gracefully.

---

## 3. Voting

### EC-VOTE-01 — Race condition khi 2 người vote cùng lúc
🟡 **Tình huống:** 100 users đồng thời upvote cùng 1 bài trong 1 giây.

**Hành vi:** Appwrite Function xử lý request tuần tự với transaction. Counter `upVoteQty` có thể bị eventual consistency nhỏ trên client (mỗi client thấy số khác nhau trong ~1 giây).

**Chấp nhận:** Đây là trade-off giữa performance và consistency. Forum không cần real-time counter chính xác tuyệt đối.

---

### EC-VOTE-02 — Vote bài của chính mình
🟢 **Tình huống:** User upvote bài viết do họ tạo.

**Hành vi hiện tại:** Được phép — chưa có business rule chặn. Vote vẫn được ghi nhận.

**Planned Phase 2:** Function kiểm tra `post.creator !== userId` trước khi accept vote.

---

### EC-VOTE-03 — Network timeout khi vote
🟡 **Tình huống:** Optimistic UI đã update, nhưng Function call timeout.

**Hành vi:** `usePostVote` có try-catch — nếu `votePost()` throw, UI rollback về trạng thái trước và hiện toast lỗi.

---

## 4. Comments

### EC-COMMENT-01 — Đổi sort order khi đang load thêm
🟢 **Tình huống:** User đang infinite scroll (đang fetch page 2) và đổi sort sang "Relevant".

**Hành vi:** `useInfiniteScroll` reset cursor về null và re-fetch từ đầu với sort mới. Request cũ bị cancel (hoặc response bị discard nếu sort state đã thay đổi).

---

### EC-COMMENT-02 — Comment trên bài đã bị xóa
🟡 **Tình huống:** User mở màn Comments, trong lúc đó bài bị xóa.

**Hành vi:** Màn Comments vẫn hiển thị (đã load data). Nếu user gửi comment mới → Server error vì foreign key `post` không còn tồn tại. Comments screen hiện toast lỗi.

---

## 5. Notifications

### EC-NOTI-01 — `markAllAsRead` với hơn 200 unread notifications
🟡 **Tình huống:** Heavy user có 500+ unread notifications.

**Hành vi hiện tại:** Code hard-limit `Query.limit(200)` trong `markAllNotificationsAsRead`. Chỉ 200 notifications đầu được đánh dấu đọc, 300+ còn lại vẫn unread.

**Workaround:** User có thể scroll xuống và trigger mark individual, hoặc gọi lại một lần nữa.

**Planned fix:** Loop while `unread.length > 0` với pagination.

---

### EC-NOTI-02 — Push notification khi app đang foreground
🟢 **Tình huống:** App đang mở, có push notification đến.

**Hành vi:** `expo-notifications` listener xử lý — notification banner hiển thị dạng in-app overlay. Badge counter được cập nhật qua local state.

---

### EC-NOTI-03 — Notification cho post đã bị xóa
🟡 **Tình huống:** Notification có `post.$id` link, nhưng post đó đã bị xóa.

**Hành vi:** Notification document vẫn tồn tại (không cascade delete hiện tại). Khi user tap notification → navigate đến PostDetail → 404 / không tìm thấy bài → hiện EmptyState.

---

## 6. Moderation

### EC-MOD-01 — Hai Moderator cùng duyệt 1 bài
🟡 **Tình huống:** ModA và ModB cùng nhìn thấy bài X. ModA duyệt trước, ModB cũng nhấn duyệt sau.

**Hành vi:** ModA duyệt → Function cập nhật `status = PUBLISHED`. ModB gọi Function sau → Function kiểm tra `status` và nếu đã `PUBLISHED` thì return thông báo "Already processed". Không có double-publish.

---

### EC-MOD-02 — Xóa cache sau khi duyệt bài
🟢 **Tình huống:** Moderator duyệt xong, quay lại Moderate queue. Bài vừa duyệt vẫn còn trong list cũ.

**Hành vi:** `DeviceEventEmitter.emit('moderationAction')` được gọi → `ModerateScreen` listener trigger refresh queue. Bài biến mất ngay.

---

## 7. Media & Storage

### EC-MEDIA-01 — File quá lớn (> 50MB)
🟡 **Tình huống:** User chọn video 4K nặng 200MB.

**Hành vi:** `storage.createFile()` trả về error từ Appwrite (file size exceeded). `uploadPostMedias()` catch error, cleanup, throw lên UI → toast "File quá lớn".

**Enhancements:** Phase 2 — validate file size phía client trước khi upload (hiện chỉ validate MIME type).

---

### EC-MEDIA-02 — Ảnh đại diện bị lỗi URL
🟢 **Tình huống:** `users.avatar` chứa URL Appwrite nhưng file đã bị xóa khỏi Storage.

**Hành vi:** `<Image>` component hiển thị broken image. Không có fallback image hiện tại.

**Planned fix:** Image error handler → fallback to default avatar URL.

---

## 8. Profile

### EC-PROFILE-01 — Thống kê bị lệch khi xóa bài
🟡 **Tình huống:** User có 5 bài published, xóa 1 bài. `publishedPostsQty` vẫn là 5.

**Hành vi:** Counter fields không được auto-update khi xóa bài (chỉ được tăng khi duyệt). Cần Appwrite Function `/post/delete` cập nhật counter — đây là **known bug**.

**Fix:** Function delete phải decrement `publishedPostsQty` và related stats nếu bài đang PUBLISHED.

---

## Tổng hợp Edge Cases theo Mức độ rủi ro

### 🔴 Cần fix ngay (Phase 1 or hotfix)

| EC | Mô tả | Action |
|---|---|---|
| EC-POST-01 | Orphan media files sau upload failure | Thêm scheduled cleanup Function |
| EC-PROFILE-01 | Counter stats bị lệch khi xóa bài | Fix `/post/delete` Function |

### 🟡 Planned fix (Phase 2)

| EC | Mô tả | Action |
|---|---|---|
| EC-NOTI-01 | markAllAsRead chỉ xử lý 200 đầu | Implement pagination loop |
| EC-NOTI-03 | Notification tham chiếu post đã xóa | Cascade delete hoặc handle 404 gracefully |
| EC-MEDIA-01 | Chưa validate file size phía client | Thêm validation trước upload |
| EC-VOTE-02 | User vote bài của mình | Add creator check trong Function |

### 🟢 Acceptable (backlog)

| EC | Mô tả | Trạng thái |
|---|---|---|
| EC-AUTH-02 | Nhiều sessions | Behavior mong muốn |
| EC-AUTH-03 | Từ chối notification | Handled |
| EC-POST-02 | Bài chỉ có media | Moderator xử lý |
| EC-MEDIA-02 | Broken avatar image | Thêm fallback image |
