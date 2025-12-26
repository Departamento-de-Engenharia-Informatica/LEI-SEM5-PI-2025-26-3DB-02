module.exports = {
    preset: 'ts-jest',
    testEnvironment: 'node',
    testMatch: ['**/src/tests/**/*.test.ts'],
    clearMocks: true,
    restoreMocks: true,
    resetMocks: true,
};
