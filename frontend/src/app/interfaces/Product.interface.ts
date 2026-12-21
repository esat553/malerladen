export interface Product {
  id: number;
  name: string;
  price: number;
  description: string;
  imagePath: string | null;
}

export type ProductInput = Pick<Product, 'name' | 'price' | 'description'>;
