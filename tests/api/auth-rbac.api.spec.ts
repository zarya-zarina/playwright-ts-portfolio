import { test, expect } from '@fixtures/base.fixture';
import { env, requireEnv } from '@config/env';
import {
  type Invoice,
  type LoginResponse,
  type PaginatedResponse,
  type UserProfile,
} from '@utils/apiClient';

test.describe('Authentication, RBAC & Data Isolation API', () => {
  test(
    'POST /users/login issues a bearer JWT for valid credentials',
    { tag: ['@smoke', '@regression', '@api', '@security'] },
    async ({ apiClient }) => {
      const password = requireEnv(env.users.customer.password, 'CUSTOMER_PASSWORD');
      const response = await apiClient.login(env.users.customer.email, password);

      expect(response.status()).toBe(200);
      const body = (await response.json()) as LoginResponse;
      expect(body.token_type.toLowerCase()).toBe('bearer');
      expect(body.access_token.split('.')).toHaveLength(3);
      expect(body.expires_in).toBeGreaterThan(0);
    }
  );

  test(
    'POST /users/login rejects invalid credentials with 401',
    { tag: ['@regression', '@api', '@security'] },
    async ({ apiClient }) => {
      const response = await apiClient.login('invalid@example.com', 'wrong-password');

      expect(response.status()).toBe(401);
      const body = (await response.json()) as { error: string };
      expect(body.error).toBe('Unauthorized');
    }
  );

  test(
    'GET /users/me requires authentication and returns the signed-in profile',
    { tag: ['@smoke', '@regression', '@api', '@security'] },
    async ({ apiClient }) => {
      const unauthRes = await apiClient.getCurrentUser();
      expect(unauthRes.status()).toBe(401);

      const password = requireEnv(env.users.customer.password, 'CUSTOMER_PASSWORD');
      const token = await apiClient.loginAndGetToken(env.users.customer.email, password);

      const authRes = await apiClient.getCurrentUser(token);
      expect(authRes.status()).toBe(200);
      const profile = (await authRes.json()) as UserProfile;
      expect(profile.email).toBe(env.users.customer.email);
      expect(profile.first_name).toBe('Jane');
      expect(profile.last_name).toBe('Doe');
    }
  );

  test(
    'GET /users enforces role-based access control (401 unauth, 403 customer, 200 admin)',
    { tag: ['@regression', '@api', '@security'] },
    async ({ apiClient }) => {
      const customerPassword = requireEnv(env.users.customer.password, 'CUSTOMER_PASSWORD');
      const adminPassword = requireEnv(env.users.admin.password, 'ADMIN_PASSWORD');

      const unauthRes = await apiClient.getUsers();
      expect(unauthRes.status()).toBe(401);

      const customerToken = await apiClient.loginAndGetToken(
        env.users.customer.email,
        customerPassword
      );
      const customerRes = await apiClient.getUsers(customerToken);
      expect(customerRes.status()).toBe(403);

      const adminToken = await apiClient.loginAndGetToken(env.users.admin.email, adminPassword);
      const adminRes = await apiClient.getUsers(adminToken);
      expect(adminRes.status()).toBe(200);

      const body = (await adminRes.json()) as PaginatedResponse<UserProfile>;
      expect(body.data.length).toBeGreaterThan(0);
    }
  );

  test(
    'prevents cross-user access to another customer’s invoices (IDOR protection)',
    { tag: ['@regression', '@api', '@security'] },
    async ({ apiClient }) => {
      // 1. Fetch an existing invoice owned by the primary customer
      const customerPassword = requireEnv(env.users.customer.password, 'CUSTOMER_PASSWORD');
      const customerToken = await apiClient.loginAndGetToken(
        env.users.customer.email,
        customerPassword
      );

      const customerInvoicesRes = await apiClient.getInvoices(customerToken);
      expect(customerInvoicesRes.status()).toBe(200);
      const customerInvoices = (await customerInvoicesRes.json()) as PaginatedResponse<Invoice>;
      expect(customerInvoices.data.length).toBeGreaterThan(0);
      const targetInvoiceId = customerInvoices.data[0].id;

      // 2. Register and sign in as an isolated second user so the test never depends on shared state
      const isolatedEmail = `qa.isolation.${Date.now()}.${Math.floor(Math.random() * 10000)}@example.com`;
      const isolatedPassword = 'Str0ng!Pass#2026';

      const registerRes = await apiClient.registerUser({
        first_name: 'Isolation',
        last_name: 'Tester',
        address: {
          street: '100 Main St',
          city: 'Austin',
          state: 'TX',
          country: 'US',
          postal_code: '78701',
        },
        phone: '5551234567',
        dob: '1990-01-15',
        password: isolatedPassword,
        email: isolatedEmail,
      });
      expect(registerRes.status()).toBe(201);

      const isolatedToken = await apiClient.loginAndGetToken(isolatedEmail, isolatedPassword);

      // 3. Verify the isolated user sees no invoices and cannot read another user's invoice by ID
      const ownInvoicesRes = await apiClient.getInvoices(isolatedToken);
      expect(ownInvoicesRes.status()).toBe(200);
      const ownInvoices = (await ownInvoicesRes.json()) as PaginatedResponse<Invoice>;
      expect(ownInvoices.data).toHaveLength(0);

      const crossUserRes = await apiClient.getInvoice(targetInvoiceId, isolatedToken);
      expect(crossUserRes.status()).toBe(404);
    }
  );
});
