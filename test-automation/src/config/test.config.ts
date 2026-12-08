/**
 * Test configuration constants
 */

export const TEST_CONFIG = {
  BASE_URL: process.env.BASE_URL || 'http://localhost:5000',
  TIMEOUT: {
    DEFAULT: 30000,
    UPLOAD: 10000,
    ASSERTION: 5000,
  },
  FILE_LIMITS: {
    MAX_SIZE_MB: 50,
    MAX_SIZE_BYTES: 50 * 1024 * 1024,
  },
} as const;
