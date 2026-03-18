// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config')
const expoConfig = require('eslint-config-expo/flat')
const eslintPluginPrettierRecommended = require('eslint-plugin-prettier/recommended')

module.exports = defineConfig([
  expoConfig,
  eslintPluginPrettierRecommended,
  {
    ignores: ['dist/*', 'node_modules']
  },
  {
    rules: {
      'prettier/prettier': [
        'error',
        {
          singleQuote: true,
          jsxSingleQuote: true, // Bắt buộc dùng nháy đơn trong cả JSX (thuộc tính của thẻ)
          semi: false, // Không dùng ;
          trailingComma: 'none', // không thêm , ở cuối phần tử trong danh sách
          endOfLine: 'auto' // tự động xử lý kết thúc dòng theo hệ điều hành (Windows, Unix, etc.)
        }
      ]
    }
  }
])
