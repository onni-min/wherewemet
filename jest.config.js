// Two Jest projects (SPEC §9.1):
// - "node": pure logic and repositories (src/core, src/data), plain Node, better-sqlite3.
// - "rn": React Native components and services, jest-expo preset.
const moduleNameMapper = { '^@/(.*)$': '<rootDir>/src/$1' };

module.exports = {
  collectCoverageFrom: ['src/core/**/*.ts', '!src/core/**/*.test.ts', '!src/core/**/__tests__/**'],
  coverageThreshold: {
    './src/core/': { lines: 90 },
    './src/core/linkedin/': { lines: 95 },
    './src/core/text.ts': { lines: 100 },
    './src/core/dates.ts': { lines: 100 },
    './src/core/events.ts': { lines: 100 },
  },
  coverageReporters: ['text-summary'],
  projects: [
    {
      displayName: 'node',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/src/core/**/*.test.ts', '<rootDir>/src/data/**/*.test.ts'],
      transform: {
        '^.+\\.[jt]sx?$': ['babel-jest', { presets: ['babel-preset-expo'] }],
      },
      moduleNameMapper,
    },
    {
      displayName: 'rn',
      preset: 'jest-expo',
      testMatch: [
        '<rootDir>/src/ui/**/*.test.{ts,tsx}',
        '<rootDir>/src/services/**/*.test.{ts,tsx}',
      ],
      moduleNameMapper,
    },
  ],
};
