# Coding Conventions — AoraForum

## Tổng quan

Tài liệu này định nghĩa các quy ước code của dự án AoraForum. Mục tiêu: code dễ đọc, nhất quán, và maintainable cho solo developer.

---

## 1. Quy ước đặt tên file

| Loại | Convention | Ví dụ |
|---|---|---|
| **Screen** (Expo Router) | `kebab-case.jsx` | `sign-in.jsx`, `home.jsx` |
| **Dynamic route** | `[paramName].jsx` | `[postId].jsx`, `[query].jsx` |
| **Component** | `PascalCase.jsx` | `PostCard.jsx`, `CustomButton.jsx` |
| **Hook** | `camelCase.js` (prefix `use`) | `usePostVote.js`, `useInfiniteScroll.js` |
| **Service** | `camelCase.service.js` | `post.service.js`, `user.service.js` |
| **Utility** | `camelCase.js` | `datetime.js`, `contentRaw.js` |
| **Constant/Config** | `camelCase.js` | `icons.js`, `images.js` |
| **TypeScript** | `camelCase.ts` | `useColorScheme.web.ts`, `useThemeColor.ts` |

---

## 2. Quy ước Component

### Cấu trúc file Component

```jsx
// 1. Imports (external → internal, alphabetical trong nhóm)
import React, { useState, useCallback } from 'react'
import { View, Text, TouchableOpacity } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

import { useGlobalContext } from '../hooks/GlobalProvider'
import { votePost } from '../services/post.service'

// 2. Constants (nếu cần, không move ra file riêng trừ khi dùng nhiều nơi)
const VOTE_COOLDOWN_MS = 400

// 3. Component (named export, không default cho components tái sử dụng)
const PostCard = ({ post, onDelete }) => {
  // 3a. Hooks trước (theo thứ tự: context → state → ref → memo/callback → effect)
  const { serverUser } = useGlobalContext()
  const [localVote, setLocalVote] = useState(post.userVote)

  // 3b. Handlers / business logic
  const handleVote = useCallback((action) => { ... }, [])

  // 3c. JSX return
  return (
    <View className="...">
      ...
    </View>
  )
}

export default PostCard
// hoặc: export { PostCard }
```

### Quy tắc Component

- **1 component = 1 file** — không để nhiều component lớn trong cùng file
- Tên component phải **mô tả chức năng**, không dùng tên generic (`Item`, `Box`, `Container`)
- Props destructuring ngay trong function signature
- Không dùng `any` type cho props TypeScript — define interface rõ ràng

---

## 3. Quy ước Hook

```js
// hooks/usePostVote.js
const usePostVote = (initialPost) => {
  // State
  const [upVoteQty, setUpVoteQty] = useState(initialPost.upVoteQty)
  const [userVote, setUserVote] = useState(initialPost.userVote)
  
  // Ref cho cooldown
  const lastVoteRef = useRef(null)
  
  // Handler
  const handleVote = async (action) => {
    // Cooldown check
    const now = Date.now()
    if (lastVoteRef.current && now - lastVoteRef.current < 400) return
    lastVoteRef.current = now
    
    // Optimistic update
    // ...
    
    try {
      const updated = await votePost({...})
      // Sync with server
    } catch {
      // Rollback
    }
  }
  
  return { upVoteQty, downVoteQty, userVote, handleVote }
}

export default usePostVote
```

**Quy tắc Hook:**
- Luôn bắt đầu bằng `use`
- Return object (không return array trừ useState style)
- Không gọi service trực tiếp trong component — gọi qua hook

---

## 4. Quy ước Service

```js
// services/post.service.js

// Private helpers: không export, đặt ở trên
const buildPublishedPostsQueries = ({limit, cursor}) => { ... }
const mergeUserVotes = (posts, votesMap) => { ... }

// Public functions: export named
export const getPostsInHome = async ({cursor, pageSize, currentUserId} = {}) => {
  try {
    // ... logic
    logAppwriteCall('posts.getPostsInHome', { length: result.length })
    return result
  } catch (error) {
    logAppwriteCall('posts.getPostsInHome', { error: error.message })
    throw new Error('Failed to load posts')   // Luôn throw Error mới, không rethrow raw
  }
}
```

**Quy tắc Service:**
- Tất cả public functions là `async`
- Mọi call Appwrite SDK đều có try-catch
- Log với `logAppwriteCall('serviceName.functionName', {context})` mỗi call
- Error message ngắn gọn, không leak internal details
- Tên function: `get*`, `create*`, `update*`, `delete*`, `list*`, `search*`

---

## 5. Quy ước Styling (NativeWind)

### Thứ tự className

```jsx
// Thứ tự khuyến nghị:
// 1. Layout (flex, position)
// 2. Sizing (w, h, p, m)
// 3. Background
// 4. Border
// 5. Typography
// 6. Other effects

<View className="flex-1 flex-row items-center px-4 py-2 bg-black-100 rounded-xl border border-gray-700">
  <Text className="text-white font-psemibold text-base flex-1">...</Text>
</View>
```

### Custom classes trong `tailwind.config.js`

```js
// Dùng prefixed names để phân biệt với Tailwind defaults
colors: {
  primary: '#161622',    // bg-primary
  secondary: { DEFAULT: '#FF9001', 100: '#FF9001', 200: '#FF8E01' },
  black: { DEFAULT: '#000000', 100: '#1E1E2D', 200: '#232533' },
  gray: { 100: '#CDCDE0' },
}
```

### Không sử dụng inline StyleSheet

```jsx
// ❌ Tránh
const styles = StyleSheet.create({ container: { flex: 1 } })
<View style={styles.container}>

// ✅ Dùng NativeWind
<View className="flex-1">
```

---

## 6. Quy ước State Management

**Rule:** Dữ liệu sống ở level thấp nhất có thể dùng được

| Loại state | Nơi lưu | Ví dụ |
|---|---|---|
| Auth state toàn app | `GlobalProvider` | `isLoggedIn`, `serverUser` |
| Screen-level state | Local `useState` dalam Screen | `isSubmitting`, `selectedTopic` |
| Fetched data + pagination | Custom hook | `useInfiniteScroll` |
| Component interaction | Local `useState` trong component | modal open/close, animation |

**Không** dùng Redux, Zustand, hay external state manager — `GlobalContext` đủ cho quy mô hiện tại.

---

## 7. Quy ước Error Handling

```jsx
// Tại tầng UI
const handleSubmit = async () => {
  try {
    setIsSubmitting(true)
    await createPost(...)
    Toast.show({ type: 'success', text1: 'Đã gửi bài!' })
  } catch (error) {
    Toast.show({ type: 'error', text1: error.message })
  } finally {
    setIsSubmitting(false)
  }
}
```

**Quy tắc:**
- Service layer: throw `new Error('User-friendly message')` — không throw raw Appwrite errors
- UI layer: catch và hiển thị bằng `GlobalToast` / `Toast.show()`
- Không để unhandled promise rejections

---

## 8. Quy ước Import

```js
// Thứ tự import:
// 1. React / React Native core
import React, { useState } from 'react'
import { View, Text } from 'react-native'

// 2. Third-party packages
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'

// 3. Internal: hooks
import { useGlobalContext } from '../hooks/GlobalProvider'

// 4. Internal: services / lib
import { signIn } from '../services/user.service'

// 5. Internal: components
import CustomButton from '../components/CustomButton'

// 6. Internal: utils / constants
import { formatDate } from '../utils/datetime'
import { icons } from '../constants'
```

---

## 9. Quy ước Logging

```js
// Tạo logger per module
const logger = createLogger('services/post.service')

logger.log('tên hành động', context)      // General info
logger.debug('tên hành động', detail)     // Verbose, chỉ dev
logger.error('tên hành động', error)      // Errors
```

`logAppwriteCall('collection.method', payload)` — dùng riêng cho Appwrite SDK calls trong services.

**Tắt log ở production:** Set `EXPO_PUBLIC_APPWRITE_REQUIRE_LOG=false`

---

## 10. Quy ước TypeScript

Dự án dùng JSX chủ yếu. TypeScript chỉ dùng ở một số hooks và type definitions:
- `useThemeColor.ts` — theme color utility
- `useColorScheme.web.ts` — web specific
- `expo-env.d.ts` — Expo Router type declarations
- `nativewind-env.d.ts` — NativeWind className type injection

**Khi viết TypeScript:**
```ts
// Dùng interface cho object types
interface UserProfile {
  $id: string
  username: string
  avatar: string
  bio?: string  // optional fields dùng ?
}

// Dùng type alias cho unions
type VoteAction = 'upVote' | 'downVote'
type PostStatus = 'PENDING' | 'PUBLISHED'
```

---

## 11. Git Commit Convention

Format: `type(scope): message` — xem chi tiết tại [git-workflow.md](../05-development/git-workflow.md)

| Type | Khi nào dùng |
|---|---|
| `feat` | Thêm tính năng mới |
| `fix` | Sửa bug |
| `refactor` | Cải thiện code không thêm feature / không fix bug |
| `style` | Style, formatting (không ảnh hưởng logic) |
| `docs` | Cập nhật tài liệu |
| `chore` | Maintenance: update deps, config |
| `test` | Thêm / sửa tests |
