# Git Workflow — AoraForum

## Commit Message Convention

AoraForum dùng **Conventional Commits** format:

```
type(scope): subject

[optional body]

[optional footer]
```

---

## Types

| Type | Khi nào dùng | Ví dụ |
|---|---|---|
| `feat` | Tính năng mới | `feat(auth): add sign-up screen` |
| `fix` | Sửa bug | `fix(vote): correct counter decrement on toggle off` |
| `refactor` | Cải thiện code, không thêm feature | `refactor(post): extract buildPostQueries helper` |
| `style` | Formatting, spacing (không ảnh hưởng logic) | `style(home): fix tab bar icon alignment` |
| `docs` | Cập nhật tài liệu | `docs: add database-design spec` |
| `chore` | Dependencies, config, tooling | `chore: upgrade expo to 55.x` |
| `test` | Thêm hoặc sửa tests | `test(post.service): add vote toggle test` |
| `perf` | Cải thiện performance | `perf(feed): reduce re-renders in PostCard` |

---

## Scopes

Scope là module bị ảnh hưởng (lowercase):

| Scope | Nghĩa |
|---|---|
| `auth` | Authentication (sign in, sign up, session) |
| `post` | Bài viết (create, delete, feed) |
| `vote` | Vote logic |
| `comment` | Bình luận |
| `notification` | Thông báo |
| `profile` | Hồ sơ người dùng |
| `moderation` | Kiểm duyệt |
| `search` | Tìm kiếm |
| `ui` | Components UI không thuộc feature cụ thể |
| `deps` | Dependencies |
| `config` | File cấu hình |

---

## Ví dụ commit tốt

```sh
feat(post): implement rich text block editor with image support
fix(notification): mark-all-read now handles >200 unread items
refactor(post.service): extract getUserVotesMap to shared helper
chore(deps): upgrade react-native-appwrite to 0.19.0
docs(api-spec): add vote endpoint documentation
test(user.service): add getCurrentUser null session test
style(PostCard): align vote button padding with design system
```

---

## Quy tắc commit

1. **Subject line:** Tối đa 72 ký tự, viết thường, không kết thúc bằng dấu chấm
2. **Thì:** Hiện tại đơn ("add feature" không phải "added feature")
3. **Ngôn ngữ:** Tiếng Anh cho commit message (code consistency)
4. **Tần suất:** Commit thường xuyên — mỗi unit nhỏ hoàn thành là 1 commit
5. **Không commit:** Node_modules, `.env`, build output

---

## `.gitignore` entries quan trọng

```gitignore
# dependencies
node_modules/
.expo/

# build output
android/build/
android/app/build/
ios/build/

# env files (KHÔNG commit)
.env
.env.local
.env.production

# OS
.DS_Store
Thumbs.db

# logs
*.log
npm-debug.log*
```

---

## Quy trình push lên remote

```sh
# Trước khi push: lint check
npx eslint .

# Push feature branch
git push origin feature/notification-filter

# Push dev sau merge
git push origin dev

# Push main + tags sau release
git push origin main
git push origin --tags
```

---

## Quy trình xử lý conflict

Với solo developer, conflict thường xảy ra khi rebase. Xử lý:

```sh
# Khi conflict xảy ra khi merge feature về dev:
git status                          # Xem file conflict
# Sửa conflict markers thủ công trong VS Code
git add <resolved-files>
git commit --no-edit               # Giữ merge commit message
```

---

## Tagging Releases

```sh
# Tạo annotated tag
git tag -a v1.0.0 -m "AoraForum v1.0.0 - Phase 1 MVP

Features:
- Forum with UGC post creation (rich text + media)
- Community voting (upvote/downvote)
- Comment threads with sort options
- Content moderation queue
- Push notifications
- User profiles with statistics"

git push origin v1.0.0
```

---

## Quick Reference

```sh
# Xem log đẹp
git log --oneline --graph --decorate

# Undo commit cuối (giữ changes)
git reset --soft HEAD~1

# Stash changes tạm thời
git stash
git stash pop

# Đổi message commit cuối (chưa push)
git commit --amend -m "fix(vote): correct message"

# Xem diff trước khi commit
git diff --staged
```
