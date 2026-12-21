export type Batch = { batchNumber?: string; quantity: number; expiryDate?: string; price?: number };
export type Product = {
  _id: string;
  name: string;
  barcode?: string;
  category?: string;
  /** Not sent by GET /products; use unitsOf() from lib/stock. */
  totalQuantity?: number;
  quantity?: number;
  batches: Batch[];
  isPerishable?: boolean;
  genericPrice?: number;
  imageUrl?: string;
};
export type Sale = {
  _id: string;
  productName: string;
  category?: string;
  quantitySold: number;
  totalAmount: number;
  priceAtSale?: number;
  saleDate: string;
  soldBy?: { userId?: string | { _id: string; name: string }; role?: "admin" | "staff" };
};
export type Staff = {
  _id: string;
  name: string;
  role: string;
  isActive: boolean;
  lastLogin: string | null;
  createdAt?: string;
  permissions?: Partial<Record<PermissionKey, boolean>>;
};
export type PermissionKey = "viewProducts" | "processSales" | "scanProducts" | "addProducts" | "registerProducts";
export type Activity = {
  _id: string;
  userId?: string;
  userName: string;
  role: "admin" | "staff";
  type: string;
  summary: string;
  details?: Record<string, any>;
  createdAt: string;
};
export type ProductAnalytics = {
  productId: string;
  productName: string;
  category?: string;
  currentStock: number;
  velocity: number;
  riskScore: number;
  trend?: string;
  salesCount: number;
};
