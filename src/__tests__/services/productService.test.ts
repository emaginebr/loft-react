import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ProductService } from '@/services/productService';
import type { AxiosInstance } from 'axios';
import { ProductStatusEnum, ProductTypeEnum } from '@/types';
import type { ProductInfo, ProductInsertInfo, ProductUpdateInfo } from '@/types';

function createMockClient() {
  return {
    post: vi.fn(),
    get: vi.fn(),
    delete: vi.fn(),
  } as unknown as AxiosInstance;
}

const mockProduct: ProductInfo = {
  productId: 1,
  storeId: 1,
  categoryId: 1,
  slug: 'test-product',
  imageUrl: 'https://cdn.example.com/img.png',
  name: 'Test Product',
  description: 'A test product',
  price: 99.90,
  discount: 0,
  frequency: 30,
  limit: 5,
  status: ProductStatusEnum.Active,
  productType: ProductTypeEnum.Physical,
  featured: true,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  images: [],
};

function segment<T>(items: T[], totalCount?: number) {
  return {
    items,
    pageInfo: { hasNextPage: false, hasPreviousPage: false },
    totalCount: totalCount ?? items.length,
  };
}

describe('ProductService', () => {
  let client: ReturnType<typeof createMockClient>;
  let service: ProductService;

  beforeEach(() => {
    client = createMockClient();
    service = new ProductService(client);
  });

  describe('search (REST)', () => {
    it('sends POST to /product/search', async () => {
      const pagedResult = { products: [mockProduct], pageNum: 1, pageCount: 1 };
      (client.post as ReturnType<typeof vi.fn>).mockResolvedValue({ data: pagedResult });

      const result = await service.search({ pageNum: 1, onlyActive: true });

      expect(client.post).toHaveBeenCalledWith('/product/search', {
        pageNum: 1,
        onlyActive: true,
      });
      expect(result).toEqual(pagedResult);
    });
  });

  describe('getBySlug (GraphQL)', () => {
    it('finds product by slug', async () => {
      const productWithImages = {
        ...mockProduct,
        images: undefined,
        productImages: [{ imageId: 1, image: 'a.png', imageUrl: 'url', sortOrder: 0 }],
      };
      (client.post as ReturnType<typeof vi.fn>).mockResolvedValue({
        data: {
          data: { products: segment([productWithImages]) },
        },
      });

      const result = await service.getBySlug('test-product', 'my-store');

      expect(client.post).toHaveBeenCalledWith('/graphql', expect.any(Object));
      expect(result.slug).toBe('test-product');
      expect(result.images).toHaveLength(1);
    });

    it('throws when product not found', async () => {
      (client.post as ReturnType<typeof vi.fn>).mockResolvedValue({
        data: { data: { products: segment([]) } },
      });

      await expect(service.getBySlug('nonexistent', 'my-store')).rejects.toThrow(
        'Produto não encontrado'
      );
    });

    it('queries globally when no storeSlug', async () => {
      (client.post as ReturnType<typeof vi.fn>).mockResolvedValue({
        data: { data: { products: segment([mockProduct]) } },
      });

      const result = await service.getBySlug('test-product');
      expect(result.slug).toBe('test-product');
    });

    it('throws when product not found globally', async () => {
      (client.post as ReturnType<typeof vi.fn>).mockResolvedValue({
        data: { data: { products: segment([]) } },
      });

      await expect(service.getBySlug('nonexistent')).rejects.toThrow(
        'Produto não encontrado'
      );
    });
  });

  describe('getById (admin GraphQL)', () => {
    it('returns product by ID', async () => {
      (client.post as ReturnType<typeof vi.fn>).mockResolvedValue({
        data: { data: { myProducts: segment([mockProduct]) } },
      });

      const result = await service.getById('my-store', 1);
      expect(result.productId).toBe(1);
    });

    it('throws when not found', async () => {
      (client.post as ReturnType<typeof vi.fn>).mockResolvedValue({
        data: { data: { myProducts: segment([]) } },
      });

      await expect(service.getById('my-store', 999)).rejects.toThrow(
        'Produto não encontrado'
      );
    });
  });

  describe('listFeatured (GraphQL)', () => {
    it('returns featured products with default limit', async () => {
      const products = Array.from({ length: 6 }, (_, i) => ({
        ...mockProduct,
        productId: i + 1,
      }));
      (client.post as ReturnType<typeof vi.fn>).mockResolvedValue({
        data: { data: { featuredProducts: segment(products, 10) } },
      });

      const result = await service.listFeatured('my-store');
      expect(result.items).toHaveLength(6);
      expect(result.totalCount).toBe(10);
    });

    it('respects custom limit via take variable', async () => {
      const products = Array.from({ length: 3 }, (_, i) => ({
        ...mockProduct,
        productId: i + 1,
      }));
      (client.post as ReturnType<typeof vi.fn>).mockResolvedValue({
        data: { data: { featuredProducts: segment(products, 10) } },
      });

      const result = await service.listFeatured('my-store', 3);
      expect(result.items).toHaveLength(3);
      expect(client.post).toHaveBeenCalledWith('/graphql', expect.objectContaining({
        variables: expect.objectContaining({ take: 3 }),
      }));
    });
  });

  describe('listActive (GraphQL)', () => {
    it('returns products from top-level query', async () => {
      const products = [
        { ...mockProduct, productId: 1, name: 'Apple' },
        { ...mockProduct, productId: 2, name: 'Zebra' },
      ];
      (client.post as ReturnType<typeof vi.fn>).mockResolvedValue({
        data: { data: { products: segment(products) } },
      });

      const result = await service.listActive('my-store');
      expect(result.items).toHaveLength(2);
      expect(result.totalCount).toBe(2);
    });

    it('passes category filter in where clause', async () => {
      const products = [
        { ...mockProduct, productId: 1, name: 'A', category: { slug: 'cat1', name: 'Cat1' } },
      ];
      (client.post as ReturnType<typeof vi.fn>).mockResolvedValue({
        data: { data: { products: segment(products) } },
      });

      const result = await service.listActive('my-store', 'cat1');
      expect(result.items).toHaveLength(1);
      expect(client.post).toHaveBeenCalledWith('/graphql', expect.objectContaining({
        variables: expect.objectContaining({
          where: expect.objectContaining({
            store: { slug: { eq: 'my-store' } },
            category: { slug: { eq: 'cat1' } },
          }),
        }),
      }));
    });
  });

  describe('list (admin GraphQL)', () => {
    it('queries admin endpoint', async () => {
      (client.post as ReturnType<typeof vi.fn>).mockResolvedValue({
        data: { data: { myProducts: segment([mockProduct]) } },
      });

      const result = await service.list('my-store');

      expect(client.post).toHaveBeenCalledWith('/graphql/admin', expect.any(Object));
      expect(result.items).toHaveLength(1);
    });

    it('returns empty items when no products', async () => {
      (client.post as ReturnType<typeof vi.fn>).mockResolvedValue({
        data: { data: { myProducts: segment([]) } },
      });

      const result = await service.list('my-store');
      expect(result.items).toEqual([]);
    });
  });

  describe('insert (REST)', () => {
    it('sends POST to /product/:storeSlug/insert', async () => {
      (client.post as ReturnType<typeof vi.fn>).mockResolvedValue({ data: mockProduct });

      const insertData: ProductInsertInfo = {
        categoryId: 1,
        name: 'New Product',
        description: 'Desc',
        price: 50,
        discount: 0,
        frequency: 30,
        limit: 10,
        status: ProductStatusEnum.Active,
        productType: ProductTypeEnum.Physical,
        featured: false,
      };
      const result = await service.insert('my-store', insertData);

      expect(client.post).toHaveBeenCalledWith('/product/my-store/insert', insertData);
      expect(result).toEqual(mockProduct);
    });
  });

  describe('update (REST)', () => {
    it('sends POST to /product/:storeSlug/update', async () => {
      (client.post as ReturnType<typeof vi.fn>).mockResolvedValue({ data: mockProduct });

      const updateData: ProductUpdateInfo = {
        productId: 1,
        categoryId: 1,
        name: 'Updated',
        description: 'Updated desc',
        price: 75,
        discount: 5,
        frequency: 30,
        limit: 10,
        status: ProductStatusEnum.Active,
        productType: ProductTypeEnum.Physical,
        featured: true,
      };
      const result = await service.update('my-store', updateData);

      expect(client.post).toHaveBeenCalledWith('/product/my-store/update', updateData);
      expect(result).toEqual(mockProduct);
    });
  });

  describe('productImages mapping', () => {
    it('maps productImages to images field', async () => {
      const rawProduct = {
        ...mockProduct,
        images: undefined,
        productImages: [
          { imageId: 1, image: 'a.png', imageUrl: 'url-a', sortOrder: 0 },
          { imageId: 2, image: 'b.png', imageUrl: 'url-b', sortOrder: 1 },
        ],
      };
      (client.post as ReturnType<typeof vi.fn>).mockResolvedValue({
        data: { data: { products: segment([rawProduct]) } },
      });

      const result = await service.getBySlug('test-product');
      expect(result.images).toHaveLength(2);
      expect(result.images[0].imageId).toBe(1);
    });
  });
});
