# Testing Strategy — AoraForum

## Tổng quan

AoraForum theo chiến lược test **thực dụng** cho solo developer: tập trung vào unit test cho business logic, bỏ qua test cho UI boilerplate và third-party SDK calls.

---

## Testing Pyramid

```
         /\
        /E2E\         (Không plan cho Phase 1)
       /------\
      /Integ.  \      (Session-level: login flow)
     /----------\
    / Unit Tests  \   (Services, utils, hooks logic)
   /--------------\
  /  Manual Testing \  (UI/UX, device-specific behavior)
 /------------------\
```

| Layer | Tool | Coverage Target | Status |
|---|---|---|---|
| Unit Tests | Jest + jest-expo | 60% cho service layer | Planned |
| Integration Tests | Jest + mock SDK | Auth flow | Planned |
| E2E Tests | — | Not planned Phase 1 | Backlog |
| Manual Testing | Physical device | All user flows | Ongoing |

---

## Setup Test

### Dependencies

```json
// package.json (đã có)
{
  "devDependencies": {
    "jest": "^29.7.0",
    "jest-expo": "^54.0.17",
    "@types/jest": "^29.5.14"
  }
}
```

### Cấu hình Jest

```js
// package.json
{
  "jest": {
    "preset": "jest-expo",
    "transformIgnorePatterns": [
      "node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg)"
    ],
    "moduleFileExtensions": ["ts", "tsx", "js", "jsx"]
  }
}
```

---

## Phạm vi Test

### 1. Unit Tests — Service Layer

Đây là phần quan trọng nhất cần test. Services chứa business logic và data transformation.

**Mock approach:** Mock Appwrite SDK (`tablesDB`, `account`, `storage`) — không test SDK itself, test logic của mình.

```js
// __mocks__/appwrite.client.js
jest.mock('../lib/appwrite.client', () => ({
  tablesDB: {
    listRows: jest.fn(),
    updateRow: jest.fn(),
    createRow: jest.fn(),
  },
  account: {
    get: jest.fn(),
    createEmailPasswordSession: jest.fn(),
    createJWT: jest.fn(),
  },
  storage: {
    createFile: jest.fn(),
    deleteFile: jest.fn(),
  },
  // ... các exports khác
  databaseId: 'test-db',
  postsPublicCollectionId: 'test-posts',
  usersPublicCollectionId: 'test-users',
  // ...
}))
```

### 2. Unit Tests — Utility Functions

`utils/datetime.js`, `utils/contentRaw.js`, `utils/permissionHelper.js` — pure functions, dễ test nhất.

### 3. Hook Tests

Test state logic của `usePostVote` (optimistic update, rollback) — cần `@testing-library/react-hooks` hoặc `renderHook` từ `@testing-library/react`.

### 4. Không Test (Out of Scope)

- Screen components (JSX rendering) — quá coupled với native
- Appwrite SDK internals
- Native módule (camera, notification permission UI)
- Animation logic

---

## Phân loại Test theo Priority

### Priority 1 — Phải có

| Test | File | Mô tả |
|---|---|---|
| `mergeUserVotes` logic | `post.service.test.js` | votes map merge đúng vào posts |
| `applyUploadedMediaFileIds` | `post.service.test.js` | mediaRefKey được thay bằng fileId |
| `parseContentRaw` | `contentRaw.test.js` | JSON parse/build blocks |
| `formatDate` / relative time | `datetime.test.js` | "3 phút trước", "hôm qua" |
| Vote state toggle logic | `usePostVote.test.js` | upVote → downVote → null transitions |

### Priority 2 — Nên có

| Test | Mô tả |
|---|---|
| `getNotifications` filter mapping | `all`/`follow`/`system` → đúng Query |
| `markAllNotificationsAsRead` pagination | >200 items handling |
| `getCurrentUser` null session handling | 401 → return null, không throw |
| `buildPublishedPostsQueries` | Cursor, limit, status filter đúng |
| `cleanupUploadedPostMedias` | Promise.allSettled cleanup |

### Priority 3 — Nice to have

| Test | Mô tả |
|---|---|
| `signUp` success flow | Mock Function call + session create |
| `reviewPost` moderator check | Role validation |
| `searchPosts` query building | title full-text query |

---

## Testing Standards

### Naming convention

```js
// Format: describe('functionName') → it('should ...')
describe('mergeUserVotes', () => {
  it('should add userVote null when no vote exists for post', () => { ... })
  it('should add userVote upVote when vote value is 1', () => { ... })
  it('should add userVote downVote when vote value is -1', () => { ... })
  it('should handle empty votesMap', () => { ... })
})
```

### Test file location

```
services/
  __tests__/
    post.service.test.js
    user.service.test.js
    notification.service.test.js
utils/
  __tests__/
    datetime.test.js
    contentRaw.test.js
hooks/
  __tests__/
    usePostVote.test.js
```

### Quy tắc viết test

1. **AAA Pattern:** Arrange → Act → Assert
2. **1 assertion per test** (hoặc nhóm assertions liên quan)
3. **Mock at boundaries:** Mock SDK, không mock internal helpers
4. **Deterministic:** Không depends on time/random — sử dụng `jest.useFakeTimers()`
5. **Test tên:** Bắt đầu bằng "should" + mô tả behavior

---

## Running Tests

```sh
# Chạy tất cả tests
npm test

# Watch mode (rerun khi change)
npm test -- --watch

# Coverage report
npm test -- --coverage

# Chạy file cụ thể
npm test -- post.service.test.js
```

### Coverage threshold (target)

```js
// jest.config.js
{
  coverageThreshold: {
    global: {
      branches: 50,
      functions: 60,
      lines: 60,
      statements: 60
    }
  }
}
```

---

## Manual Testing Checklist

Trước mỗi release, thực hiện manual test trên physical Android device:

### Auth
- [ ] Đăng ký với email mới → đăng nhập tự động
- [ ] Đăng nhập → feed hiển thị đúng
- [ ] Đăng xuất → quay về Home (guest mode, vẫn lướt được feed)
- [ ] Mở app sau khi close → không cần đăng nhập lại (session persist)

### Post
- [ ] Tạo bài với text-only → bài vào PENDING
- [ ] Tạo bài với 1 ảnh → ảnh hiển thị đúng trong review
- [ ] Tạo bài với video → video play được
- [ ] Xóa bài trong profile

### Vote
- [ ] Upvote bài → số tăng
- [ ] Upvote lại → toggle off (số giảm)
- [ ] Downvote sau khi upvote → số chuyển đúng

### Comments
- [ ] Load comment, scroll → load thêm (infinite scroll)
- [ ] Đổi sort → list reset và reload

### Moderation
- [ ] Tab Moderate invisible với USER role
- [ ] Moderator: duyệt bài → bài xuất hiện trên feed
- [ ] Moderator: từ chối bài → bài biến khỏi queue

### Notifications
- [ ] Nhận push notification khi bài được duyệt
- [ ] Badge count giảm khi mark read
- [ ] Filter hoạt động đúng
