Send notification note:
- Để thiết lập tính năng này khá là khó cho cross platform, cần phải cấu hình cả 3 nơi gồm Backend - Appwrite, Service trung gian - Firebase và Client - Expo. Trong đó:
   + Tổng quát: Appwrite gửi thông báo trực tiếp qua hệ thống native (FCM cho android và APNs cho iOS). Do đó, bắt buộc phải lấy Native Device Token để đăng ký với Appwrite.
   + Appwrite là nơi phát đi thông báo, để nó có quyền gửi thông báo đến điện thoại thì cần cung cấp thông tin xác thực của Google (cho Android), và Apple (cho iOS).
   + Firebase là nơi
   + Expo cần các package gồm expo-notifications expo-device, cấu hình google-services.json
- Các bước:
   + Cấu hình Push Provider trên Appwrite Console (cấp thông tin xác thực của Google và Apple):
      <> Appwrite Console -> Messaging > Providers -> Add provider > Push notification
      <> Với Android, trước tiên tạo project trên Firebase Console -> Thêm ứng dụng Android vào project và đặt tên package trùng package dự án trong app.json -> Tải file google-services.json về máy -> Lấy Service Account JSON từ Firebase (Projects Settings -> Service Accounts -> Generate New Private Key) rồi tải lên provider trên Appwrite Console
      <> Với iOS, đăng nhập vào Apple Developer Portal -> Vào phần Keys tạo key mới và chọn APNs -> Tải file .p8 về, ghi lại Key ID và Team ID -> Nhập thông tin này vào provider trên Appwrite Console
   + Config cho expo các platform và thuộc tính của nó, gồm android -> package + googlefile; ios -> bundleIdentifier; plugin -> expo-notifications + image push noti + color,... vào app.json
   + Viết logic xin quyền push noti cùng các quyền khác để lấy Device Token nằm ở root file (ở chỗ nào mà app chạy vào đầu tiên là được) gửi lên Appwrite
   + Build và test: lưu ý là push noti không hoạt động trên trình mô phỏng một cách ổn định với cấu hình server từ bên ngoài và cũng thường bị lỗi trên Expo Go. Cho nên cách đúng nhất (dù nó khá là lâu) là Build app dưới dạng development build bằng cách sử dụng AES build hoặc cài thẳng lên physic device. Sau khi tải rồi thì lên Appwrite Console tạo thử 1 message với targets là chọn 1 trong những User auth đã đăng ký.
      <> Đảm bảo trên máy có 2 environment variable là JAVA_HOME (lấy location \bin của JDK cho vào system PATH), ANDROID_HOME (value là C:\Users\<YOUR-DEVICE-NAME>\AppData\Local\Android\Sdk)
      <> Cài thêm expo-dev-client -> npx eas login (tạo tài khoản eas trên web trước) -> npx eas build:configure (để tạo project id và kết nối tới app thông qua file app.json) -> npx expo run:android (build ra App bản native và quăng lên emulator)
 
# 📦 Các dependencies sử dụng

> Tổng hợp nhanh các dependencies chính trong dự án (theo phiên bản hiện tại trong `package.json`).

## 🚀 Expo ecosystem
- **expo (54.0.33)**: Open source platform cho React Native, gồm Expo CLI, Expo GO, Expo EAS
- **expo-router (6.0.23)**: File-based routing
- **expo-updates (29.0.16)**: Sửa lỗi bug nhỏ và đẩy thẳng xuống máy người dùng mà không cần chờ Apple/Google duyệt lại app
- **expo-constants (18.0.13)**: Dùng để lấy các biến được viết trong `app.json`
- **expo-splash-screen (31.0.13)**: Để dùng Splash Screen component cho thao tác chờ load
- **expo-status-bar (3.0.9)**: Để dùng StatusBar component cho config style của status bar (thanh nằm trên của thiết bị)
- **expo-system-ui (6.0.9)**: Chỉnh phần giao diện hệ thống, như là bàn phím hiện lên, chuyển trang hoặc các theme mode của ứng dụng sẽ có 1 khoảng trắng do React Native chưa kịp vẽ thì dependency này giúp đổi màu
- **expo-linking (8.0.11)**: Để mở app khác như gọi điện, email,... hoặc khi sử dụng app khác link đến app expo này
- **expo-web-browser (15.0.10)**: Web nhúng, để mở web trong app
- **expo-video (3.0.15)**: Video component, xử lý video
- **expo-video-thumbnails (10.0.8)**: Video thumbnail để làm tính năng sửa thumbnail cho video
- **expo-audio (1.1.1)**: Audio component, xử lý audio
- **expo-document-picker (14.0.8)**: Công cụ hỗ trợ xử lý input cho document và mở giao diện chọn file của System UI
- **expo-font (14.0.11)**: Xử lý font chữ thông qua hook
- **expo-image-picker (17.0.10)**: Chuyên biệt cho đa phương tiện, như là chọn ảnh trong ứng dụng của máy, dùng camera của máy, chỉnh sửa nhanh...
- **@expo/vector-icons (15.0.3)**: Bộ icon của expo

## ⚛️ React & React Native
- **react (19.1.0)**: Quản lý state, xây dựng cấu trúc component bằng chia khối code, sử dụng thuật toán diffing để tính toán component cần render
- **react-native (0.81.5)**: Xử lý render giao diện, chuyển đổi từ js thành ngôn ngữ máy, quản lý logic
- **react-native-web (0.21.2)**: Để làm web app - nó chuyển đổi các component của React Native thành các thẻ html css
- **react-dom (19.1.0)**: Chuyển cây component vào trong `index.html`
- **react-native-animatable (1.4.0)**: Sử dụng hiệu ứng cho các component được bọc vào
- **react-native-reanimated (4.1.6)**: Chạy hiệu ứng ở UI Thread thay vì JS Thread, đi chung Native Wind
- **react-native-safe-area-context (5.6.2)**: Đưa logic xử lý chạm xuống Native Thread, xác định cử chỉ phức tạp, đi chung react-native-reanimated
- **react-native-gesture-handler (2.28.0)**: Component dùng để tránh header camera của mobile, như là tai thỏ hoặc là tránh footer điều hướng
- **react-native-screens (4.16.0)**: Để React Native sử dụng các thành phần quản lý màn hình gốc của hệ điều hành, giúp đỡ lag
- **react-native-url-polyfill (2.0.0)**: Môi trường JS của React Native - Hermes engine không xử lý chuẩn url và urlparam, thư viện này giúp xử lý chuẩn
- **react-native-worklets (0.5.2)**: Code JS nhỏ chạy trực tiếp trên UI Thread không qua bridge
- **react-native-css-interop (0.2.1)**: Tiêm thuộc tính className vào các component của Native Wind và các component bên thứ 3 viết cho Native Wind
- **@react-navigation/native (7.1.28)**: Quản lý chuyển cảnh, lưu lịch sử navigate, truyền dữ liệu qua nhiều màn, hoặc là stack các màn, side nav,...
- **react-native-keyboard-aware-scroll-view (0.9.5)**: Component cho việc kết hợp giữa ScrollView và KeyboardAvoidingView, vì dùng 2 cái component của React Native thì còn lâu bạn mới chỉnh đúng ý
-- **react-native-toast-message (2.3.3)**: Thay thế cho Alert xấu v l của hệ thống
-- **@react-native-async-storage/async-storage (2.2.0)**: Storage lưu local để check first launch
-- **@react-native-clipboard/clipboard (1.16.3)**: Để copy dữ liệu vào keyboard
-- **@react-native-community/netinfo (11.4.1)**: Check kết nối mạng

## 🧱 Backend
- **react-native-appwrite (0.19.0)**: backend framework đi thuê, lưu ý là cài bản react-native-appwrite, bản appwrite là dành cho web

## 🧠 TypeScript
- **typescript (5.9.3)**: Định kiểu dữ liệu, vừa dùng chung với Constant vừa check lỗi runtime khi muốn tạo hook

## 🎨 Styling
- **nativewind (4.2.1)**: Công cụ định kiểu, sử dụng như tailwindcss trên ứng dụng web thông thường
- **tailwindcss (3.4.19)**: Chứa design tokens cho nativewind chuyển đổi thành Stylesheet objects của reactnative

## 🧪 Testing
- **jest (29.7.0)**: Để viết unit test và integration test, các chức năng như là snapshot testing và mocking
- **jest-expo (54.0.17)**: Giúp jest hiểu được môi trường của Expo

## 🧾 Types
- **@types/jest (29.5.14)**: Hỗ trợ type cho jest để viết ts
- **@types/react-test-renderer (18.3.1)**: Hỗ trợ type cho react-test-renderer để viết ts
- **@types/react (19.1.17)**: Hỗ trợ type cho react để viết ts

## 🔧 Tooling
- **@babel/core (7.29.0)**: Hermes engine và native không hiểu được jsx và tsx, esnext,... nên cần chuyển về dạng js thiết bị hiểu được, ngoài ra còn xử lý plugin như react-native-reanimated biến các lệnh thành worklets chạy trên UI Thread
- **eslint (9.39.2)**: Bắt lỗi runtime, format code, nhắc xóa code thừa, import thừa,...
- **eslint-config-expo (10.0.0)**: Để chạy file config trong expo
- **eslint-plugin-prettier (5.5.5)**: Cho eslint chạy các quy tắc của prettier
- **eslint-config-prettier (10.1.8)**: Tắt các quy tắc eslint mà có khả năng xung đột với prettier
- **prettier (3.8.1)**: Như cái tên, nó làm code của mình đẹp hơn, bằng cách check format code như là `""` và `''`, xuống dòng hay không xuống dòng,...

---

# 🧠 Nói thêm về công nghệ

### Metro (JavaScript Bundler)
**Metro** là bộ đóng gói JavaScript của Meta phát triển riêng cho React Native. Giống như Webpack hay Vite trong các project về web. Nó gom các file `js`, `jsx`, `ts`, `tsx`, hình ảnh và các tài nguyên trong dự án thành 1 file duy nhất là Bundle để ứng dụng có thể đọc và chạy được trên thiết bị. Khi chạy dự án bằng `npx expo start`, màn hình hiện mã QR và các dòng log là giao diện điều khiển của Metro Bundler. Các tính năng của nó bao gồm tìm kiếm file import từ thư mục `app/`, `components/` hay `node_modules`, và tính năng quan trọng nhất phải kể đến chắc là hot module replacement (kiểu như hot reload).

---

# 📚 Một số thông tin, kiến thức thú vị tôi tổng hợp lại
*(không phải do AI gen đoạn này ra đâu, yên tâm đi, tôi là con người tôi biết)*

Giai đoạn 2025-2026, các product có dạng Cross platform đang được chuộng trong doanh nghiệp hơn do 3 nguyên nhân chính:
- Chính react native khuyên dùng, bằng chứng là trong docs `'Get Started with React Native'` họ giới thiệu câu lệnh tạo dự án expo để sử dụng react native
- Expo Prebuild (CNG): Continuous Native Generation là một quá trình tạo ra native project theo yêu cầu từ một tập hợp các đầu vào "concise", ở expo đây là nó chuyển từ mã js khi build xong sẽ sinh ra folder android và ios dạng native, nghĩa là có thể cài bất cứ thư viện native nào
- Các ông lớn phát triển, các ông lớn dùng: Discord, Shopify, và hàng ngàn app thương mại điện tử đều đang chạy trên nền tảng React Native (hệ sinh thái chung với Expo)

Cách đây vài năm, người ta thường chê Expo là "nặng", "không can thiệp sâu được vào Native". Nhưng bây giờ expo đã phát triển hơn và nâng cấp theo 3 ý như trên. Ngoài ra:
1. Nói đến môi trường business, không công ty nào muốn thuê 2 team (1 team iOS Swift, 1 team Android Kotlin) để làm cùng một cái app bán vé xem phim hay mạng xã hội
2. OTA Updates: tính năng này cho phép sửa lỗi bug nhỏ và đẩy thẳng xuống máy người dùng mà không cần chờ Apple/Google duyệt lại app. Native thuần không làm được điều này dễ dàng như vậy
3. Web Support: Với Expo Router, tôi có thể build luôn ra bản Web từ cùng một source code. Native thuần chịu chết khoản này

---

# 🛠️ Thông báo dành cho những người dùng package cũ muốn nâng bản expo

Trong quá trình update dependencies từ rất lâu về trước cho đến hiện tại (max version gap 3.0.0 -> 6.0.0) rút ra được quy trình chuẩn để update lên như sau:
1. Chạy `npx expo install --check` để xem các dependencies cần update và thực hiện nâng cấp
2. Sau khi soát xong log nó ghi ra, bấm `Y` để thực hiện fix các package đó
3. Sau khi thực hiện xong quá trình fix, có thể có lỗi `could not resolve`, lúc này xóa 2 folder bằng lệnh `rmdir /s /q node_modules` và `del package-lock.json`
4. Chạy `npm install --legacy-peer-deps` để cài đặt tiếp (đây là cờ ưu tiên - "npm bỏ qua các kiểm tra xung đột nhỏ và tập trung vào việc cài đặt các bản mà bạn đã chỉ định")
5. Chúc mừng các bạn đã tốn 5p cuộc đời để chạy những thứ tôi vừa kể ở trên vì nó chả fix được cái gì cả. Nhưng tôi không xóa đi viết lại mà để cho các bạn tốn 5p giống như tôi đã làm

## ✅ Đây là quy trình chuẩn, chạy là ngon luôn
0. (Clone lại nếu lỡ chạy đống bên trên)
1. Xóa cho tôi 2 folder là `package-lock.json` và `node_modules`
2. `npm install expo@latest` để cài expo framework trước, các dependencies sẽ là vệ tinh theo bản expo này.  
   Trong trường hợp báo đỏ lung tung dạng peer... thì dùng với critical flag: `npm install expo@latest --legacy-peer-deps`
3. Dùng expo cli để đồng bộ hóa: `npx expo install --fix`
4. Sau bước 3 nó báo lỗi ở cuối do trong `package-lock.json` vẫn còn dính bản cũ, lại xóa 2 folder đó đi như bước 1
5. Chạy lại quy trình từ bước 1 thêm 3 lần nữa (tin tôi)

### 💡 Giải thích
Chạy lần thứ nhất sẽ update dependencies trong `package.json`, nhưng `lock-package.json` thì vẫn dính. Chạy lần 2 sẽ update trong `devDependencies` trong `package.json` nhưng `lock-package.json` vẫn dính tiếp. Vậy chạy lần 3 đã update hết tất cả và báo `'Dependencies are up to date'`.

### ⚠️ Lưu ý
Các bước trên chỉ áp dụng cho các dependencies không có `^`, với các dependencies có `^` thì nó vi phạm break change nên phải cài tay hoặc dùng `ncu`.
