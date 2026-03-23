import type { AxiosInstance } from 'axios';
import type { ShopCartInfo } from '../types';

/** ShopCart Service — Manages API operations for shopping cart */
export class ShopCartService {
  constructor(private client: AxiosInstance) {}

  /** Create a shopping cart */
  async insert(data: ShopCartInfo): Promise<ShopCartInfo> {
    console.log('[ShopCart] Insert payload:', data);
    const response = await this.client.post<ShopCartInfo>('/shopcart/insert', data);
    return response.data;
  }
}
