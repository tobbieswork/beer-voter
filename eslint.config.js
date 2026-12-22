import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';
import ts from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
  ...ts.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...reactRefresh.configs.vite.rules,
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          vars: 'all',
          args: 'after-used',
          caughtErrors: 'all',
          varsIgnorePattern: '^_',
          argsIgnorePattern: '^_',
        },
      ],
    },
  },
  // File test không chạy Fast Refresh, nên quy tắc này không áp dụng
  {
    files: ['tests/**/*.{ts,tsx}'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  // Spec 003 §6: chặn các lỗi UI hay tái phát. Đang ở mức 'warn'; mỗi thư mục chuyển sang
  // 'error' khi đã được chuẩn hoá (M3). Không dùng eslint-disable để né (GOLDEN_RULES).
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-alert': 'warn',
      'no-restricted-syntax': [
        'warn',
        {
          selector:
            "BinaryExpression[operator='==='][left.type='MemberExpression'][left.property.name='language']",
          message:
            'Không viết chữ song ngữ bằng i18n.language === ...; thêm key vào src/locales và dùng t().',
        },
        {
          selector: 'Literal[value=/#[0-9a-fA-F]{6}\\b/]',
          message: 'Không viết cứng mã màu; dùng token trong src/index.css (xem design.md).',
        },
        {
          selector: 'TemplateElement[value.raw=/#[0-9a-fA-F]{6}\\b/]',
          message: 'Không viết cứng mã màu; dùng token trong src/index.css (xem design.md).',
        },
      ],
    },
  },
  {
    files: ['src/**/*.tsx'],
    ignores: ['src/components/ui/**'],
    rules: {
      'no-restricted-syntax': [
        'warn',
        {
          selector: "JSXOpeningElement[name.name='button']",
          message: 'Dùng <Button> hoặc <IconButton> trong src/components/ui thay cho <button>.',
        },
        {
          selector:
            "BinaryExpression[operator='==='][left.type='MemberExpression'][left.property.name='language']",
          message:
            'Không viết chữ song ngữ bằng i18n.language === ...; thêm key vào src/locales và dùng t().',
        },
        {
          selector: 'Literal[value=/#[0-9a-fA-F]{6}\\b/]',
          message: 'Không viết cứng mã màu; dùng token trong src/index.css (xem design.md).',
        },
        {
          selector: 'TemplateElement[value.raw=/#[0-9a-fA-F]{6}\\b/]',
          message: 'Không viết cứng mã màu; dùng token trong src/index.css (xem design.md).',
        },
      ],
    },
  },
  prettier,
]);
