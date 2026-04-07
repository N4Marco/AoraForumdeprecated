# Branching Strategy — AoraForum

## Tổng quan

AoraForum được phát triển bởi **solo developer**. Branching strategy được thiết kế đơn giản, tránh overhead của Gitflow phức tạp, đồng thời vẫn bảo vệ branch production.

---

## Branch Model

```mermaid
gitGraph
    commit id: "init"
    branch dev
    checkout dev
    commit id: "setup expo"

    branch feature/auth
    checkout feature/auth
    commit id: "sign-in screen"
    commit id: "sign-up screen"
    checkout dev
    merge feature/auth id: "merge auth"

    branch feature/post-feed
    checkout feature/post-feed
    commit id: "PostCard component"
    commit id: "infinite scroll"
    checkout dev
    merge feature/post-feed id: "merge feed"

    checkout main
    merge dev id: "release v1.0" tag: "v1.0.0"

    checkout dev
    branch fix/vote-counter
    checkout fix/vote-counter
    commit id: "fix vote decrement"
    checkout dev
    merge fix/vote-counter id: "merge fix"
    checkout main
    merge dev id: "hotfix v1.0.1" tag: "v1.0.1"
```

---

## Các Branch chính

### `main` — Production

| Thuộc tính | Chi tiết |
|---|---|
| **Mục đích** | Code ổn định, sẵn sàng release |
| **Protected** | ✓ — không push trực tiếp |
| **Merge từ** | `dev` (khi chuẩn bị release) hoặc `hotfix/*` |
| **Tag** | Mỗi merge = 1 version tag (`v1.0.0`, `v1.1.0`...) |

---

### `dev` — Integration

| Thuộc tính | Chi tiết |
|---|---|
| **Mục đích** | Branch tích hợp, luôn có code working mới nhất |
| **Protected** | ✗ — có thể push trực tiếp (solo dev) |
| **Merge từ** | `feature/*`, `fix/*` |
| **Yêu cầu** | App phải build được; không để broken code trên `dev` |

---

### `feature/*` — Tính năng mới

| Thuộc tính | Chi tiết |
|---|---|
| **Naming** | `feature/short-description` |
| **Base** | `dev` |
| **Merge về** | `dev` (squash merge khuyến nghị) |
| **TTL** | Xóa sau khi merge |

**Ví dụ:**
```
feature/comment-sorting
feature/notification-filter
feature/profile-edit-modal
feature/rich-text-editor
```

---

### `fix/*` — Bug fix

| Thuộc tính | Chi tiết |
|---|---|
| **Naming** | `fix/issue-description` |
| **Base** | `dev` (regular fix) hoặc `main` (critical hotfix) |
| **Merge về** | `dev` (sau đó sync về `main` nếu là hotfix) |

**Ví dụ:**
```
fix/vote-counter-decrement
fix/notification-mark-all-read-limit
fix/media-cleanup-on-upload-fail
```

---

### `chore/*` — Maintenance

Dùng cho: update dependencies, refactor, config thay đổi.

```
chore/update-expo-sdk
chore/cleanup-unused-imports
chore/add-eslint-rules
```

---

## Quy trình làm việc hàng ngày

### Bắt đầu tính năng mới

```sh
git checkout dev
git pull origin dev
git checkout -b feature/ten-tinh-nang
```

### Làm việc và commit

```sh
# Commit thường xuyên, message theo Conventional Commits:
git add .
git commit -m "feat(post): add rich text image block support"
```

### Merge về dev

```sh
git checkout dev
git merge feature/ten-tinh-nang --squash
git commit -m "feat(post): rich text image block (#3)"
git branch -d feature/ten-tinh-nang
```

### Release

```sh
git checkout main
git merge dev
git tag -a v1.1.0 -m "Release v1.1.0: comment sorting + notification filter"
git push origin main --tags
```

---

## Version Numbering

Format: `MAJOR.MINOR.PATCH`

| Thay đổi | Tăng |
|---|---|
| Breaking change hoặc major feature redesign | MAJOR |
| Tính năng mới, backward compatible | MINOR |
| Bug fix | PATCH |

**Phase milestones:**
- `v1.0.0` — Phase 1 MVP launch
- `v2.0.0` — Phase 2 complete (Social + Search + Bookmark)
- `v3.0.0` — Phase 3 complete (Wiki + Tools)
