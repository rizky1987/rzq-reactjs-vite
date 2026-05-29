export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  status: string;
  stock: number;
  branchId?: string | null;
}