import type { AxiosInstance } from 'axios';
import { GraphQLClient } from './graphqlClient';
import type {
  CategoryInfo,
  CategoryInsertInfo,
  CategoryUpdateInfo,
  CollectionSegment,
  GraphQLPaginationParams,
} from '../types';

const CATEGORY_FIELDS = `
  categoryId
  slug
  name
  productCount
`;

/** Category Service — Queries via GraphQL, mutations via REST */
export class CategoryService {
  private gql: GraphQLClient;

  constructor(private client: AxiosInstance) {
    this.gql = new GraphQLClient(client);
  }

  /** List categories with active products (public, GraphQL) */
  async listActive(storeSlug: string): Promise<CategoryInfo[]> {
    const data = await this.gql.query<{ categories: CollectionSegment<CategoryInfo> }>(`
      query ($storeSlug: String!, $take: Int) {
        categories(where: { store: { slug: { eq: $storeSlug } } }, take: $take) {
          items { ${CATEGORY_FIELDS} }
        }
      }
    `, { storeSlug, take: 50 });
    return data.categories?.items ?? [];
  }

  /** Get category by slug (public, GraphQL) */
  async getBySlug(storeSlug: string, categorySlug: string): Promise<CategoryInfo> {
    const data = await this.gql.query<{ categories: CollectionSegment<CategoryInfo> }>(`
      query ($storeSlug: String!, $categorySlug: String!) {
        categories(where: { store: { slug: { eq: $storeSlug } }, slug: { eq: $categorySlug } }) {
          items { ${CATEGORY_FIELDS} }
        }
      }
    `, { storeSlug, categorySlug });
    if (!data.categories?.items?.length) {
      throw new Error('Categoria não encontrada');
    }
    return data.categories.items[0];
  }

  /** List all categories for a store (admin, GraphQL) */
  async list(storeSlug: string, params?: GraphQLPaginationParams): Promise<CollectionSegment<CategoryInfo>> {
    const data = await this.gql.adminQuery<{ myCategories: CollectionSegment<CategoryInfo> }>(`
      query ($storeSlug: String!, $skip: Int, $take: Int) {
        myCategories(where: { store: { slug: { eq: $storeSlug } } }, skip: $skip, take: $take) {
          items { ${CATEGORY_FIELDS} }
          pageInfo { hasNextPage hasPreviousPage }
          totalCount
        }
      }
    `, { storeSlug, skip: params?.skip ?? 0, take: params?.take ?? 50 });
    return data.myCategories;
  }

  /** Get category by ID (admin, GraphQL) */
  async getById(_storeSlug: string, categoryId: number): Promise<CategoryInfo> {
    const data = await this.gql.adminQuery<{ myCategories: CollectionSegment<CategoryInfo> }>(`
      query ($categoryId: Int!) {
        myCategories(where: { categoryId: { eq: $categoryId } }) {
          items { ${CATEGORY_FIELDS} }
        }
      }
    `, { categoryId });
    if (!data.myCategories?.items?.length) {
      throw new Error('Categoria não encontrada');
    }
    return data.myCategories.items[0];
  }

  /** Create a new category (REST) */
  async insert(storeSlug: string, data: CategoryInsertInfo): Promise<CategoryInfo> {
    const response = await this.client.post<CategoryInfo>(
      `/category/${storeSlug}/insert`,
      data
    );
    return response.data;
  }

  /** Update an existing category (REST) */
  async update(storeSlug: string, data: CategoryUpdateInfo): Promise<CategoryInfo> {
    const response = await this.client.post<CategoryInfo>(
      `/category/${storeSlug}/update`,
      data
    );
    return response.data;
  }

  /** Delete a category (REST) */
  async delete(storeSlug: string, categoryId: number): Promise<void> {
    await this.client.delete(`/category/${storeSlug}/delete/${categoryId}`);
  }
}
