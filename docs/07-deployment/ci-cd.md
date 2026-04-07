# CI/CD — AoraForum

## Tổng quan

AoraForum sử dụng **EAS (Expo Application Services)** làm pipeline build và distribution. Với solo developer, CI/CD được giữ tối giản nhưng có phân tách rõ ràng giữa môi trường.

---

## Build Pipeline Overview

```mermaid
flowchart LR
    subgraph Dev["💻 Development"]
        LocalDev["npx expo start\n(Metro bundler)"]
        LocalBuild["npx expo run:android\n(local native build)"]
    end

    subgraph EAS["☁️ EAS Build Service"]
        PreviewBuild["eas build --profile preview\n(APK internal testing)"]
        ProdBuild["eas build --profile production\n(AAB for Play Store)"]
    end

    subgraph Distribution["📦 Distribution"]
        OTA["eas update\n(OTA hotfix)"]
        PlayStore["Google Play Store\n(major release)"]
    end

    LocalDev --> PreviewBuild
    PreviewBuild -- "Test OK" --> ProdBuild
    ProdBuild --> PlayStore
    ProdBuild --> OTA
```

---

## EAS Build Profiles

Cấu hình trong `eas.json`:

```json
{
  "cli": { "version": ">= 5.0.0" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "android": { "buildType": "apk" }
    },
    "preview": {
      "distribution": "internal",
      "android": { "buildType": "apk" },
      "env": {
        "EXPO_PUBLIC_APPWRITE_REQUIRE_LOG": "true"
      }
    },
    "production": {
      "android": { "buildType": "app-bundle" },
      "env": {
        "EXPO_PUBLIC_APPWRITE_REQUIRE_LOG": "false"
      }
    }
  },
  "submit": {
    "production": {
      "android": {
        "serviceAccountKeyPath": "./google-play-key.json",
        "track": "internal"
      }
    }
  }
}
```

### Profile descriptions

| Profile | Output | Mục đích |
|---|---|---|
| `development` | APK với Expo Dev Client | Development + push noti testing trên device |
| `preview` | APK | Internal testing với team/beta users |
| `production` | AAB (Android App Bundle) | Release lên Google Play Store |

---

## Build Commands

```sh
# Development build (cài local để test push notification)
npx eas build --profile development --platform android

# Preview build (chia sẻ để test)
npx eas build --profile preview --platform android

# Production build
npx eas build --profile production --platform android

# Build cho iOS (cần Apple Developer account)
npx eas build --profile production --platform ios

# Build cả hai platforms
npx eas build --profile production --platform all
```

---

## OTA Updates (Over-the-Air)

OTA cho phép đẩy JavaScript bundle updates trực tiếp xuống người dùng mà **không cần submit lại lên store**.

**Khi dùng OTA:** Bug fix nhỏ, text changes, logic fixes (không thay đổi native code)

**Khi cần rebuild + submit:** Config native (`app.json`), dependencies native, permissions mới

```sh
# Đẩy OTA update lên production
npx eas update --branch production --message "Fix vote counter decrement bug"

# Đẩy update lên preview (để test trước)
npx eas update --branch preview --message "Test: notification filter"
```

**Cấu hình OTA trong `app.json`:**
```json
{
  "expo": {
    "updates": {
      "url": "https://u.expo.dev/<project-id>",
      "fallbackToCacheTimeout": 0,
      "checkAutomatically": "ON_LOAD"
    },
    "runtimeVersion": { "policy": "appVersion" }
  }
}
```

---

## Build trước khi Submit lên Store

### Checklist Pre-Release

**Code:**
- [ ] Tất cả feature của release này merge vào `main`
- [ ] `EXPO_PUBLIC_APPWRITE_REQUIRE_LOG=false`
- [ ] Version trong `app.json` được tăng (`version` và `versionCode`)
- [ ] Git tag đã tạo (`v1.x.x`)

**Testing:**
- [ ] Manual test checklist hoàn thành (xem [test-cases.md](../06-testing/test-cases.md))
- [ ] Push notification test trên physical device

**App.json:**
```json
{
  "expo": {
    "version": "1.1.0",
    "android": {
      "versionCode": 3
    }
  }
}
```

---

## Environment Variables trong EAS

EAS Secrets để store sensitive values (không commit vào repo):

```sh
# Set secret cho EAS
npx eas secret:create --name EXPO_PUBLIC_APPWRITE_PROJECT_ID --value <id>
npx eas secret:create --name EXPO_PUBLIC_APPWRITE_DATABASE_ID --value <id>
# ... các biến khác
```

Các biến này được inject vào build environment tự động.

---

## Monitoring sau Release

| Công cụ | Mục đích | Setup |
|---|---|---|
| **EAS Build logs** | Xem build errors | Tự động trong EAS dashboard |
| **Expo Crash Reports** | Crash tracking (basic) | Built-in với Expo |
| **Appwrite Console** | API errors, function logs | Appwrite dashboard |
| **Google Play Console** | ANR + crash dữ liệu | Sau khi có đủ users |

---

## Rollback Strategy

**OTA Rollback:**
```sh
# List recent updates
npx eas update:list

# Rollback về update trước
npx eas update --branch production --republish --group <previous-update-id>
```

**Native build rollback:**
- Google Play Console → Release Management → Rollout → Halt release
- Không rollback về APK cũ ngay được — deploy bản fix mới nhanh nhất có thể

---

## Timeline Build Thông thường

| Bước | Thời gian |
|---|---|
| EAS Build queue + build time | 10–20 phút |
| Download APK / AAB | 2–5 phút |
| Internal testing | 1–2 ngày |
| Google Play review (production) | 1–3 ngày |
| OTA update đến user | < 5 phút |
