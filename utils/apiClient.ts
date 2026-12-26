import { type APIRequestContext, type APIResponse } from '@playwright/test';
import { env } from '@config/env';

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  in_stock: boolean;
}

export interface PaginatedResponse<T> {
  current_page: number;
  data: T[];
  from: number | null;
  last_page: number;
  per_page: number;
  to: number | null;
  total: number;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export interface UserProfile {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  total: number;
}

export interface Favorite {
  id: string;
  product_id: string;
  user_id: string;
}

export interface CartItem {
  id: string;
  cart_id: string;
  product_id: string;
  quantity: number;
  product?: Product;
}

export interface Cart {
  id: string;
  cart_items: CartItem[];
}

export interface RegisterUserPayload {
  first_name: string;
  last_name: string;
  address: {
    street: string;
    city: string;
    state: string;
    country: string;
    postal_code: string;
  };
  phone: string;
  dob: string;
  password: string;
  email: string;
}

/**
 * Typed HTTP client wrapping Playwright's APIRequestContext for Toolshop's REST API.
 * Uses env.apiBaseUrl explicitly so it works identically in both API-only tests
 * and hybrid UI+API browser tests (where Playwright's baseURL points to the UI).
 */
export class ToolshopApiClient {
  readonly request: APIRequestContext;
  readonly baseUrl: string;

  constructor(request: APIRequestContext, baseUrl: string = env.apiBaseUrl) {
    this.request = request;
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  private authHeaders(token?: string): Record<string, string> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  }

  async login(email: string, password: string): Promise<APIResponse> {
    return this.request.post(`${this.baseUrl}/users/login`, {
      data: { email, password },
      headers: this.authHeaders(),
    });
  }

  async loginAndGetToken(email: string, password: string): Promise<string> {
    const response = await this.login(email, password);
    if (response.status() !== 200) {
      throw new Error(`API login failed for ${email} with status ${response.status()}`);
    }
    const body = (await response.json()) as LoginResponse;
    return body.access_token;
  }

  async registerUser(payload: RegisterUserPayload): Promise<APIResponse> {
    return this.request.post(`${this.baseUrl}/users/register`, {
      data: payload,
      headers: this.authHeaders(),
    });
  }

  async getCurrentUser(token?: string): Promise<APIResponse> {
    return this.request.get(`${this.baseUrl}/users/me`, {
      headers: this.authHeaders(token),
    });
  }

  async getUsers(token?: string): Promise<APIResponse> {
    return this.request.get(`${this.baseUrl}/users`, {
      headers: this.authHeaders(token),
    });
  }

  async getProducts(page = 1): Promise<APIResponse> {
    return this.request.get(`${this.baseUrl}/products`, {
      params: { page },
      headers: this.authHeaders(),
    });
  }

  async searchProducts(query: string): Promise<APIResponse> {
    return this.request.get(`${this.baseUrl}/products/search`, {
      params: { q: query },
      headers: this.authHeaders(),
    });
  }

  async getProduct(id: string): Promise<APIResponse> {
    return this.request.get(`${this.baseUrl}/products/${id}`, {
      headers: this.authHeaders(),
    });
  }

  async getInvoices(token?: string): Promise<APIResponse> {
    return this.request.get(`${this.baseUrl}/invoices`, {
      headers: this.authHeaders(token),
    });
  }

  async getInvoice(id: string, token?: string): Promise<APIResponse> {
    return this.request.get(`${this.baseUrl}/invoices/${id}`, {
      headers: this.authHeaders(token),
    });
  }

  async getFavorites(token: string): Promise<APIResponse> {
    return this.request.get(`${this.baseUrl}/favorites`, {
      headers: this.authHeaders(token),
    });
  }

  async addFavorite(productId: string, token: string): Promise<APIResponse> {
    return this.request.post(`${this.baseUrl}/favorites`, {
      data: { product_id: productId },
      headers: this.authHeaders(token),
    });
  }

  async deleteFavorite(favoriteId: string, token: string): Promise<APIResponse> {
    return this.request.delete(`${this.baseUrl}/favorites/${favoriteId}`, {
      headers: this.authHeaders(token),
    });
  }

  async createCart(): Promise<APIResponse> {
    return this.request.post(`${this.baseUrl}/carts`, {
      headers: this.authHeaders(),
    });
  }

  async addItemToCart(cartId: string, productId: string, quantity: number): Promise<APIResponse> {
    return this.request.post(`${this.baseUrl}/carts/${cartId}`, {
      data: { product_id: productId, quantity },
      headers: this.authHeaders(),
    });
  }

  async getCart(cartId: string): Promise<APIResponse> {
    return this.request.get(`${this.baseUrl}/carts/${cartId}`, {
      headers: this.authHeaders(),
    });
  }

  async deleteCart(cartId: string): Promise<APIResponse> {
    return this.request.delete(`${this.baseUrl}/carts/${cartId}`, {
      headers: this.authHeaders(),
    });
  }
}
