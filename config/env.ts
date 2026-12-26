import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '..', '.env'), quiet: true });

export const env = {
  baseUrl: process.env.BASE_URL || 'https://practicesoftwaretesting.com',
  apiBaseUrl: process.env.API_BASE_URL || 'https://api.practicesoftwaretesting.com',
  authFile: path.resolve(__dirname, '..', 'playwright', '.auth', 'user.json'),
  users: {
    customer: {
      email: process.env.CUSTOMER_EMAIL || 'customer@practicesoftwaretesting.com',
      password: process.env.CUSTOMER_PASSWORD || '',
    },
    customer2: {
      email: process.env.CUSTOMER2_EMAIL || 'customer2@practicesoftwaretesting.com',
      password: process.env.CUSTOMER2_PASSWORD || '',
    },
    admin: {
      email: process.env.ADMIN_EMAIL || 'admin@practicesoftwaretesting.com',
      password: process.env.ADMIN_PASSWORD || '',
    },
  },
} as const;

/**
 * Ensures a required secret/env var is populated before running tests that need it.
 */
export function requireEnv(value: string, name: string): string {
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. Copy .env.example to .env locally or configure it in CI secrets.`
    );
  }
  return value;
}
