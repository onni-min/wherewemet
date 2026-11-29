// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier');

// SPEC §5.2 layer rule. Keep these lists in sync with the spec.
const REACT_EXPO = [
  'react',
  'react/*',
  'react-*',
  'react-native',
  'react-native/*',
  'react-native-*',
  'expo',
  'expo/*',
  'expo-*',
  '@expo/*',
  '@react-native/*',
  '@react-navigation/*',
];
const UI_APP = ['@/ui', '@/ui/*', '**/ui/*', '@/app/*', '**/app/*'];
const layerMessage = 'Layer rule (SPEC §5.2): this import crosses a layer boundary.';

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  {
    ignores: ['dist/*', 'coverage/*', '.expo/*', 'node_modules/*'],
  },
  {
    files: ['src/core/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                ...REACT_EXPO,
                ...UI_APP,
                '@/data',
                '@/data/*',
                '**/data/*',
                '@/services',
                '@/services/*',
                '**/services/*',
              ],
              message: `${layerMessage} src/core is pure TS and imports nothing from react, expo or other layers.`,
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/data/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [...UI_APP, '@/services', '@/services/*', '**/services/*'],
              message: `${layerMessage} src/data may import only src/core (and its db driver).`,
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/services/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: UI_APP,
              message: `${layerMessage} src/services must not import ui or app.`,
            },
          ],
        },
      ],
    },
  },
  {
    files: ['**/*.test.{ts,tsx}', 'jest.setup.*', '*.config.js'],
    languageOptions: {
      globals: {
        jest: 'readonly',
        describe: 'readonly',
        it: 'readonly',
        expect: 'readonly',
        test: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
        beforeAll: 'readonly',
        afterAll: 'readonly',
      },
    },
  },
]);
