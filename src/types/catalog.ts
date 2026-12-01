import { Timestamp } from 'firebase/firestore';

export type ItemType = 'part' | 'service';

export interface CatalogItem {
  id?: string;
  tenantId: string;
  type: ItemType;
  name: string;
  description?: string;
  costPrice: number;
  salePrice: number;
  stockQuantity: number;
  unit: string; // un, kg, m, hora, empreitada
  sku?: string;
  active: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
