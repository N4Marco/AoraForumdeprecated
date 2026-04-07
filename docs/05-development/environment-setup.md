# Hướng dẫn cài đặt môi trường phát triển — AoraForum

## Yêu cầu tiên quyết

| Công cụ | Version | Mục đích |
|---|---|---|
| Node.js | ≥ 20 LTS | Runtime cho Expo CLI và Metro |
| npm | ≥ 10 | Package manager |
| JDK | 17 (Temurin/Zulu) | Build Android native |
| Android Studio | Ladybug (2024+) | Android emulator + SDK |
| Git | ≥ 2.40 | Version control |
| VS Code | Latest | Code editor (khuyến nghị) |

---

## Bước 1 — Cài đặt Node.js và npm

Tải Node.js 20 LTS từ [nodejs.org](https://nodejs.org). Verify:
```sh
node --version   # >= 20.x
npm --version    # >= 10.x
```

---

## Bước 2 — Cài đặt Java Development Kit (JDK17)

1. Tải **Eclipse Temurin JDK 17** từ [adoptium.net](https://adoptium.net)
2. Cài đặt và thêm vào System PATH:

```powershell
# Windows — thêm vào System Environment Variables
JAVA_HOME = C:\Program Files\Eclipse Adoptium\jdk-17.x.x-hotspot
# Thêm vào PATH: %JAVA_HOME%\bin
```

Verify: `java -version` → phải hiện `openjdk 17.x.x`

---

## Bước 3 — Cài đặt Android Studio và SDK

1. Tải Android Studio từ [developer.android.com/studio](https://developer.android.com/studio)
2. Cài đặt với **Android SDK** (API Level 34+), **Android SDK Platform-Tools**, **Intel HAXM**
3. Set environment variables:

```powershell
# Windows
ANDROID_HOME = C:\Users\<YOUR_USERNAME>\AppData\Local\Android\Sdk
# Thêm vào PATH:
%ANDROID_HOME%\platform-tools
%ANDROID_HOME%\tools
%ANDROID_HOME%\emulator
```

Verify: `adb --version` và `emulator -list-avds`

---

## Bước 4 — Tạo Android Virtual Device (Emulator)

1. Mở Android Studio → **Virtual Device Manager**
2. Tạo device mới: **Pixel 7** (1080×2400, API 34)
3. Tên AVD: `Pixel_7` (dùng trong lệnh `emulator -avd Pixel_7`)
4. Cấp RAM: ≥ 2GB cho emulator

---

## Bước 5 — Clone repository và cài dependencies

```sh
git clone <repo_url>
cd AoraForum
npm install
```

> **Nếu gặp lỗi peer dependencies:**
> ```sh
> npm install --legacy-peer-deps
> ```

---

## Bước 6 — Tạo file môi trường

Tạo file `.env` ở root project:

```env
EXPO_PUBLIC_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
EXPO_PUBLIC_APPWRITE_PLATFORM=com.uni7mau.aorahomework
EXPO_PUBLIC_APPWRITE_PROJECT_ID=<lấy từ Appwrite Console>
EXPO_PUBLIC_APPWRITE_DATABASE_ID=<lấy từ Appwrite Console>
EXPO_PUBLIC_APPWRITE_STORAGE_ID=<lấy từ Appwrite Console>

EXPO_PUBLIC_USERS_COLLECTION_ID=<id>
EXPO_PUBLIC_POSTS_COLLECTION_ID=<id>
EXPO_PUBLIC_TOPICS_COLLECTION_ID=<id>
EXPO_PUBLIC_COMMENTS_COLLECTION_ID=<id>
EXPO_PUBLIC_NOTIFICATIONS_COLLECTION_ID=<id>

EXPO_PUBLIC_APPWRITE_USERS_FUNCTION_ID=<id>
EXPO_PUBLIC_APPWRITE_POSTS_FUNCTION_ID=<id>

EXPO_PUBLIC_APPWRITE_REQUIRE_LOG=true
```

> **Quan trọng:** File `.env` đã được thêm vào `.gitignore`. Không commit file này.

---

## Bước 7 — Chạy ứng dụng

### Option A: Expo Go (nhanh, nhưng push notification không hoạt động)

```sh
npx expo start
```
Quét QR code bằng app Expo Go trên điện thoại.

### Option B: Android Emulator (khuyến nghị cho development)

```sh
# Terminal 1: khởi động emulator
emulator -avd Pixel_7

# Terminal 2: chạy app
npx expo start --android
# hoặc
npx expo run:android
```

### Option C: Physical Android device

1. Bật Developer Options + USB Debugging trên điện thoại
2. Cắm USB
3. `adb devices` để confirm kết nối
4. `npx expo run:android`

---

## Bước 8 — Development Build (cho push notification testing)

Push notification **không hoạt động ổn định** trên Expo Go hoặc emulator với config server thực. Cần Development Build:

```sh
# Cài EAS CLI
npm install -g eas-cli

# Đăng nhập
npx eas login

# Cấu hình project (tạo file eas.json)
npx eas build:configure

# Build development build
npx eas build --profile development --platform android

# Hoặc build local (cần Android Studio đầy đủ)
npx expo run:android
```

> Development build tạo file `.apk` cài trực tiếp lên thiết bị/emulator và có Expo Dev Client.

---

## VS Code Extensions khuyến nghị

```json
// .vscode/extensions.json
{
  "recommendations": [
    "bradlc.vscode-tailwindcss",          // NativeWind IntelliSense
    "esbenp.prettier-vscode",              // Prettier
    "dbaeumer.vscode-eslint",              // ESLint
    "mhutchie.git-graph",                  // Git Graph
    "expo.vscode-expo-tools",              // Expo Tools
    "bierner.markdown-mermaid"            // Mermaid preview
  ]
}
```

---

## Xử lý sự cố phổ biến

### Metro cache bị lỗi

```sh
npx expo start --clear
```

### `node_modules` corrupted

```sh
rm -rf node_modules package-lock.json
npm install
```

### Emulator không khởi động

1. Kiểm tra `ANDROID_HOME` và `JAVA_HOME` trong System Variables
2. Restart terminal sau khi thay đổi env vars
3. Đảm bảo Intel HAXM hoặc Hyper-V được bật

### Appwrite SDK lỗi "Platform not registered"

Thêm platform vào Appwrite Console:
- Project Settings → Platforms → Add Platform → Flutter/React Native
- Bundle ID: `com.uni7mau.aorahomework`

---

## Quy trình cập nhật dependencies

Khi cần nâng version Expo hoặc dependencies:

```sh
# 1. Xóa lock file và modules
rm -rf node_modules package-lock.json

# 2. Nâng Expo trước
npm install expo@latest

# 3. Đồng bộ dependencies còn lại
npx expo install --fix

# 4. Nếu còn lỗi: lặp lại bước 1-3 thêm 2-3 lần
# (xem README.md → phần "Quy trình cập nhật chuẩn")
```
