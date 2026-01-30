# Về chuẩn perfomance


# Một số thông tin, kiến thức thú vị tôi tổng hợp lại (không phải do AI gen đoạn này ra đâu, yên tâm đi, tôi là con người tôi biết):
Giai đoạn 2025-2026, các product có dạng Cross platform đang được chuộng trong doanh nghiệp hơn do 3 nguyên nhân chính:
- Chính react native khuyên dùng, bằng chứng là trong docs 'Get Started with React Native' họ giới thiệu câu lệnh tạo dự án expo để sử dụng react native
- Expo Prebuild (CNG): Continuous Native Generation là một quá trình tạo ra native project theo yêu cầu từ một tập hợp các đầu vào 'concise', ở expo đây là nó chuyển từ mã js khi build xong sẽ sinh ra folder android và ios dạng native, nghĩa là có thể cài bất cứ thư viện native nào
- Các ông lớn phát triển, các ông lớn dùng: Discord, Shopify, và hàng ngàn app thương mại điện tử đều đang chạy trên nền tảng React Native (hệ sinh thái chung với Expo)
Cách đây vài năm, người ta thường chê Expo là "nặng", "không can thiệp sâu được vào Native". Nhưng bây giờ expo đã phát triển hơn và nâng cấp theo 3 ý như trên. Ngoài ra:
1. Nói đến môi trường business, không công ty nào muốn thuê 2 team (1 team iOS Swift, 1 team Android Kotlin) để làm cùng một cái app bán vé xem phim hay mạng xã hội
2. OTA Updates: tính năng này cho phép sửa lỗi bug nhỏ và đẩy thẳng xuống máy người dùng mà không cần chờ Apple/Google duyệt lại app. Native thuần không làm được điều này dễ dàng như vậy
3. Web Support: Với Expo Router, tôi có thể build luôn ra bản Web từ cùng một source code. Native thuần chịu chết khoản này

# Thông báo dành cho những người dùng package cũ muốn nâng bản expo:
Trong quá trình update dependencies từ rất lâu về trước cho đến hiện tại (max version gap 3.0.0 -> 6.0.0) rút ra được quy trình chuẩn để update lên như sau:
1. Chạy npx expo install --check để xem các dependencies cần update và thực hiện nâng cấp.
2. Sau khi soát xong log nó ghi ra, bấm Y để thực hiện fix các package đó
3. Sau khi thực hiện xong quá trình fix, có thể có lỗi could not resolve, lúc này xóa 2 folder bằng lệnh 'rmdir /s /q node_modules' và 'del package-lock.json'
4. Chạy npm install --legacy-peer-deps để cài đặt tiếp (đây là cờ ưu tiên - "npm bỏ qua các kiểm tra xung đột nhỏ và tập trung vào việc cài đặt các bản mà bạn đã chỉ định") 
5. Chúc mừng các bạn đã tốn 5p cuộc đời để chạy những thứ tôi vừa kể ở trên vì nó chả fix được cái gì cả. Nhưng tôi không xóa đi viết lại mà để cho các bạn tốn 5p giống như tôi đã làm.

-> Đây là quy trình chuẩn, chạy là ngon luôn:
0. (Clone lại nếu lỡ chạy đống bên trên)
1. Xóa cho tôi 2 folder là package-lock.json và node_modules
2. npm install expo@latest để cài expo framework trước, các dependencies sẽ là vệ tinh theo bản expo này.
Trong trường hợp báo đỏ lung tung dạng peer... thì dùng với critical flag: npm install expo@latest --legacy-peer-deps
3. Dùng expo cli để đồng bộ hóa: npx expo install --fix
4. Sau bước 3 nó báo lỗi ở cuối do trong package-lock.json vẫn còn dính bản cũ, lại xóa 2 folder đó đi như bước 1
5. Chạy lại quy trình từ bước 1 thêm 3 lần nữa (tin tôi)
Giải thích:
Chạy lần thứ nhất sẽ update dependencies trong package.json, nhưng lock-package.json thì vẫn dính. Chạy lần 2 sẽ update trong devDependencies trong package.json nhưng lock-package.json vẫn dính tiếp. Vậy chạy lần 3 đã update hết tất cả và báo 'Dependencies are up to date'