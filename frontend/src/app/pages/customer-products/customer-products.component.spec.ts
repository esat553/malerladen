import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { Product } from '../../interfaces/Product.interface';
import { ProductDetailsDialogComponent } from '../../components/product-details-dialog/product-details-dialog.component';
import { ProductsService } from '../../services/productsService/products.service';
import { CustomerProductsComponent } from './customer-products.component';

describe('CustomerProductsComponent', () => {
  let fixture: ComponentFixture<CustomerProductsComponent>;
  const product: Product = {
    id: 1,
    name: 'Wandfarbe Weiß',
    description:
      'Matte Innenfarbe für Wände und Decken. Geeignet für viele Untergründe und leicht zu verarbeiten. Für Innenbereiche. Bietet eine zuverlässige Deckkraft und lässt sich einfach auftragen.',
    price: 12.5,
    imagePath: null,
  };
  const products = signal<Product[]>([
    product,
  ]);
  const fetchProducts = jasmine.createSpy('fetchProducts');
  const openDialog = jasmine.createSpy('open');

  beforeEach(async () => {
    products.set([product]);
    fetchProducts.calls.reset();
    openDialog.calls.reset();

    await TestBed.configureTestingModule({
      imports: [CustomerProductsComponent],
      providers: [
        provideRouter([]),
        {
          provide: ProductsService,
          useValue: {
            getProductsList: () => products,
            loading: signal(false),
            loadError: signal<string | null>(null),
            fetchProducts,
          },
        },
        { provide: MatDialog, useValue: { open: openDialog } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CustomerProductsComponent);
    fixture.detectChanges();
  });

  it('loads and displays products with truncated descriptions and no purchase controls', () => {
    expect(fetchProducts).toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Wandfarbe Weiß');
    expect(fixture.nativeElement.textContent).toContain('12,50');
    expect(fixture.nativeElement.textContent).toContain('…');
    expect(fixture.nativeElement.textContent).not.toContain('Kaufen');
  });

  it('opens the full product details when a product is clicked', () => {
    fixture.nativeElement.querySelector('.product-card').click();

    expect(openDialog).toHaveBeenCalledWith(ProductDetailsDialogComponent, {
      width: '560px',
      maxWidth: '90vw',
      data: product,
    });
  });

  it('filters the catalog by product name', () => {
    const input: HTMLInputElement =
      fixture.nativeElement.querySelector('input[type="search"]');
    input.value = 'Werkzeug';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Für diese Suche wurden keine Produkte gefunden.'
    );
  });
});
