// @ts-check
// Centralized environment values so specs don't hardcode magic strings.
// In a real project this would branch on process.env.TEST_ENV (dev/staging/prod).

module.exports = {
  baseUrl: process.env.BASE_URL || 'http://localhost:4173',
  testUser: {
    email: 'test123@gmail.com',
    accountId: '98765',
  },
  locale: 'en-IN',
  timezone: 'Asia/Kolkata', // IST, UTC+05:30
  suggestions: [
    'agile methodology',
    'agile methodology process',
    'agile methodology process testing',
  ],
};
