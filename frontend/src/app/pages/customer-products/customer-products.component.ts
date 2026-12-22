import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { Product } from '../../interfaces/Product.interface';
import { ProductDetailsDialogComponent } from '../../components/product-details-dialog/product-details-dialog.component';
import { ProductsService } from '../../services/productsService/products.service';

@Component({
  selector: 'app-customer-products',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './customer-products.component.html',
  styleUrl: './customer-products.component.scss',
})
export class CustomerProductsComponent implements OnInit {
  private productsService = inject(ProductsService);
  private dialog = inject(MatDialog);
  products = this.productsService.getProductsList();
  loading = this.productsService.loading;
  loadError = this.productsService.loadError;
  searchTerm = signal('');
  readonly descriptionPreviewLength = 120;

  filteredProducts = computed(() => {
    const term = this.searchTerm().trim().toLocaleLowerCase('de-DE');
    if (!term) {
      return this.products();
    }

    return this.products().filter((product) =>
      `${product.name} ${product.description}`
        .toLocaleLowerCase('de-DE')
        .includes(term)
    );
  });

  ngOnInit() {
    this.productsService.fetchProducts();
  }

  setSearchTerm(event: Event) {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.searchTerm.set(target.value);
    }
  }

  formatPrice(price: number): string {
    return new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: 'EUR',
    }).format(price);
  }

  truncateDescription(description: string): string {
    if (description.length <= this.descriptionPreviewLength) {
      return description;
    }

    return `${description.slice(0, this.descriptionPreviewLength).trimEnd()}…`;
  }

  showDetails(product: Product) {
    this.dialog.open(ProductDetailsDialogComponent, {
      width: '560px',
      maxWidth: '90vw',
      data: product,
    });
  }

  retryLoadingProducts() {
    this.productsService.fetchProducts();
  }
}
