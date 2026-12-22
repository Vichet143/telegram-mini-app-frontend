export interface Category {
  id: number;
  name: string;
  description: string;
  image_url: string;
}

export interface Banner {
  id: number;
  image_url: string;
  title: string;
  subtitle: string;
}

export interface ProductImage {
  id: number;
  image_url: string;
  is_primary: boolean;
}

export type Image = ProductImage;

export interface Me {
  id: number;
  telegram_id: number;
  is_admin: boolean;
}

export interface Variant {
  id: number;
  product_id: number;
  size: string | null;
  color: string | null;
  sku: string;
  stock_quantity: number;
}

export interface Product {
  id: number;
  category_id: number;
  name: string;
  description: string;
  price: number;
  is_active: boolean;
  product_images: ProductImage[];
  product_variants?: Variant[];
}

export interface Paginated<T> {
  items: T[];
  total: number;
}

export interface CartItem {
  id: number;
  variant_id: number;
  quantity: number;
  line_total: number;
  product_variants: {
    id: number;
    size: string | null;
    color: string | null;
    sku: string;
    stock_quantity: number;
    products: {
      id: number;
      name: string;
      price: number;
      is_active: boolean;
      product_images: { image_url: string; is_primary: boolean }[];
    };
  };
}

export interface Cart {
  items: CartItem[];
  total: number;
}

export type OrderStatus =
  | "pending"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "completed"
  | "cancelled"
  | "refunded";

export interface Payment {
  id: number;
  amount: number;
  payment_method: string;
  status: "pending" | "completed" | "failed" | "refunded";
  created_at: string;
}

export interface OrderItem {
  id: number;
  variant_id: number;
  quantity: number;
  unit_price: number;
  product_variants?: {
    sku: string;
    size: string | null;
    color: string | null;
    products: { id: number; name: string };
  };
}

export interface Dashboard {
  sales: number;
  sales_30_days: number;
  orders: number;
  pending: number;
  to_ship: number;
  products: number;
  low_stock_count: number;
  low_stock: (Pick<Variant, "id" | "size" | "color" | "stock_quantity"> & { products: { id: number; name: string } })[];
  recent_orders: AdminOrderSummary[];
}

export type AdminOrderSummary = Pick<Order, "id" | "total_amount" | "status" | "created_at"> & {
  users: { first_name: string; username?: string | null } | null;
};

export type AdminOrder = Order & { users: { first_name: string; username: string | null } | null };

export interface Order {
  id: number;
  total_amount: number;
  status: OrderStatus;
  created_at: string;
  order_items: OrderItem[];
  payments?: Payment[];
  delivery_company?: string | null;
  tracking_code?: string | null;
  tracking_url?: string | null;
  /** When the order reached each status (ISO times). */
  status_times?: Partial<Record<OrderStatus, string>>;
}
