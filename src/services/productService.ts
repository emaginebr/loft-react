import type { AxiosInstance } from 'axios';
import { GraphQLClient } from './graphqlClient';
import type {
  ProductInfo,
  ProductInsertInfo,
  ProductUpdateInfo,
  ProductSearchParam,
  ProductListPagedResult,
  CollectionSegment,
  GraphQLPaginationParams,
} from '../types';

/** Campos para listagens */
const PRODUCT_LIST_FIELDS = `
  productId
  slug
  name
  price
  discount
  imageUrl
  productImages { imageId imageUrl sortOrder }
`;

const PRODUCT_LIST_FIELDS_WITH_CATEGORY = `
  ${PRODUCT_LIST_FIELDS}
  category { slug name }
`;

/** Campos completos para detalhe */
const PRODUCT_DETAIL_FIELDS = `
  productId
  slug
  name
  price
  discount
  description
  status
  productType
  featured
  imageUrl
  productImages { imageId imageUrl sortOrder }
`;

/** Maps GraphQL productImages field to ProductInfo.images */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- GraphQL responses are untyped at this layer
function mapProduct(p: any): ProductInfo {
  if (p.productImages && !p.images) {
    p.images = p.productImages;
    delete p.productImages;
  }
  return p as ProductInfo;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapProducts(products: any[]): ProductInfo[] {
  return products.map(mapProduct);
}

/** Product Service — Queries via GraphQL, mutations via REST */
export class ProductService {
  private gql: GraphQLClient;

  constructor(private client: AxiosInstance) {
    this.gql = new GraphQLClient(client);
  }

  /** Search products (public, REST) */
  async search(params: ProductSearchParam): Promise<ProductListPagedResult> {
    const response = await this.client.post<ProductListPagedResult>(
      '/product/search',
      params
    );
    return response.data;
  }

  /** Get product by slug (public, GraphQL) */
  async getBySlug(productSlug: string, _storeSlug?: string): Promise<ProductInfo> {
    const data = await this.gql.query<{ products: CollectionSegment<ProductInfo> }>(`
      query ($slug: String!) {
        products(where: { slug: { eq: $slug } }) {
          items { ${PRODUCT_DETAIL_FIELDS} }
        }
      }
    `, { slug: productSlug });
    if (!data.products?.items?.length) {
      throw new Error('Produto não encontrado');
    }
    return mapProduct(data.products.items[0]);
  }

  /** Get product by ID (admin, GraphQL) */
  async getById(_storeSlug: string, productId: number): Promise<ProductInfo> {
    const data = await this.gql.adminQuery<{ myProducts: CollectionSegment<ProductInfo> }>(`
      query ($productId: Int!) {
        myProducts(where: { productId: { eq: $productId } }) {
          items { ${PRODUCT_DETAIL_FIELDS} }
        }
      }
    `, { productId });
    if (!data.myProducts?.items?.length) {
      throw new Error('Produto não encontrado');
    }
    return mapProduct(data.myProducts.items[0]);
  }

  /** List featured products (public, GraphQL) */
  async listFeatured(storeSlug: string, limit: number = 6): Promise<CollectionSegment<ProductInfo>> {
    const data = await this.gql.query<{ featuredProducts: CollectionSegment<ProductInfo> }>(`
      query ($storeSlug: String!, $take: Int) {
        featuredProducts(storeSlug: $storeSlug, take: $take) {
          items { ${PRODUCT_LIST_FIELDS} }
          pageInfo { hasNextPage hasPreviousPage }
          totalCount
        }
      }
    `, { storeSlug, take: limit });
    const segment = data.featuredProducts;
    segment.items = mapProducts(segment.items ?? []);
    return segment;
  }

  /** List active products (public, GraphQL) */
  async listActive(storeSlug: string, categorySlug?: string, params?: GraphQLPaginationParams): Promise<CollectionSegment<ProductInfo>> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- dynamic where filter
    const where: any = { store: { slug: { eq: storeSlug } } };
    if (categorySlug) {
      where.category = { slug: { eq: categorySlug } };
    }
    const data = await this.gql.query<{ products: CollectionSegment<ProductInfo> }>(`
      query ($where: ProductFilterInput, $skip: Int, $take: Int) {
        products(where: $where, order: { name: ASC }, skip: $skip, take: $take) {
          items { ${PRODUCT_LIST_FIELDS_WITH_CATEGORY} }
          pageInfo { hasNextPage hasPreviousPage }
          totalCount
        }
      }
    `, { where, skip: params?.skip ?? 0, take: params?.take ?? 50 });
    const segment = data.products;
    segment.items = mapProducts(segment.items ?? []);
    return segment;
  }

  /** List all products for admin (GraphQL) */
  async list(storeSlug: string, params?: GraphQLPaginationParams): Promise<CollectionSegment<ProductInfo>> {
    const data = await this.gql.adminQuery<{ myProducts: CollectionSegment<ProductInfo> }>(`
      query ($storeSlug: String!, $skip: Int, $take: Int) {
        myProducts(where: { store: { slug: { eq: $storeSlug } } }, order: { name: ASC }, skip: $skip, take: $take) {
          items { ${PRODUCT_LIST_FIELDS} }
          pageInfo { hasNextPage hasPreviousPage }
          totalCount
        }
      }
    `, { storeSlug, skip: params?.skip ?? 0, take: params?.take ?? 50 });
    const segment = data.myProducts;
    segment.items = mapProducts(segment.items ?? []);
    return segment;
  }

  /** Create a new product (REST) */
  async insert(storeSlug: string, data: ProductInsertInfo): Promise<ProductInfo> {
    const response = await this.client.post<ProductInfo>(
      `/product/${storeSlug}/insert`,
      data
    );
    return response.data;
  }

  /** Update an existing product (REST) */
  async update(storeSlug: string, data: ProductUpdateInfo): Promise<ProductInfo> {
    const response = await this.client.post<ProductInfo>(
      `/product/${storeSlug}/update`,
      data
    );
    return response.data;
  }
}
