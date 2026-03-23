import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ShopCartService } from '@/services/shopCartService';
import type { AxiosInstance } from 'axios';
import type { ShopCartInfo } from '@/types';

function createMockClient() {
  return {
    post: vi.fn(),
    get: vi.fn(),
    delete: vi.fn(),
  } as unknown as AxiosInstance;
}

const mockShopCart: ShopCartInfo = {
  user: { userId: 1, name: 'Test', email: 'test@test.com' } as ShopCartInfo['user'],
  address: {
    zipCode: '01001-000',
    address: 'Rua Teste, 123',
    neighborhood: 'Centro',
    city: 'São Paulo',
    state: 'SP',
  },
  items: [
    {
      product: { productId: 10, name: 'Product A', price: 50 } as ShopCartInfo['items'][0]['product'],
      quantity: 2,
    },
  ],
  createdAt: '2026-03-19T00:00:00Z',
};

describe('ShopCartService', () => {
  let client: ReturnType<typeof createMockClient>;
  let service: ShopCartService;

  beforeEach(() => {
    client = createMockClient();
    service = new ShopCartService(client);
  });

  describe('insert', () => {
    it('sends POST to /shopcart/insert with data', async () => {
      (client.post as ReturnType<typeof vi.fn>).mockResolvedValue({ data: mockShopCart });

      const result = await service.insert(mockShopCart);

      expect(client.post).toHaveBeenCalledWith('/shopcart/insert', mockShopCart);
      expect(result).toEqual(mockShopCart);
    });

    it('propagates errors', async () => {
      (client.post as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('Network error'));

      await expect(service.insert(mockShopCart)).rejects.toThrow('Network error');
    });
  });
});
