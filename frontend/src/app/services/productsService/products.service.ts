import { Injectable, inject, signal } from '@angular/core';
import { Product, ProductInput } from '../../interfaces/Product.interface';
import { ApiService } from '../apiService/api.service';

@Injectable({
  providedIn: 'root',
})
export class ProductsService {
  private api = inject(ApiService);
  products = signal<Product[]>([]);

  fetchProducts() {
    this.api.get<Product[]>('/products').subscribe({
      next: (data) => this.products.set(data),
      error: (err) => console.error('Error fetching products:', err),
    });
  }

  addProduct(product: ProductInput, imageFile: File | null = null) {
    this.api
      .post<Product>('/products', this.toFormData(product, imageFile))
      .subscribe({
        next: (newProduct) => {
          this.products.update((products) => [...products, newProduct]);
        },
        error: (err) => console.error('Error adding product:', err),
      });
  }

  editProduct(id: number, product: ProductInput, imageFile: File | null = null) {
    this.api
      .put<Product>(`/products/${id}`, this.toFormData(product, imageFile))
      .subscribe({
        next: (updatedProduct) => {
          this.products.update((products) =>
            products.map((p) => (p.id === id ? updatedProduct : p))
          );
        },
        error: (err) => console.error('Error updating product:', err),
      });
  }
  deleteProduct(id: number) {
    this.api.delete<void>(`/products/${id}`).subscribe({
      next: () => {
        this.products.update((products) => products.filter((p) => p.id !== id));
      },
      error: (err) => console.error('Error deleting product:', err),
    });
  }

  getProductsList() {
    return this.products;
  }

  private toFormData(product: ProductInput, imageFile: File | null): FormData {
    const formData = new FormData();
    formData.set('name', product.name);
    formData.set('description', product.description);
    formData.set('price', String(product.price));
    if (imageFile) {
      formData.set('image', imageFile);
    }
    return formData;
  }
}
