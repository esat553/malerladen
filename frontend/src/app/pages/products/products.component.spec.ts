import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { Product } from '../../interfaces/Product.interface';
import { ProductsService } from '../../services/productsService/products.service';

import { ProductsComponent } from './products.component';

describe('ProductsComponent', () => {
  let component: ProductsComponent;
  let fixture: ComponentFixture<ProductsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductsComponent, NoopAnimationsModule],
      providers: [
        provideRouter([]),
        {
          provide: ProductsService,
          useValue: {
            getProductsList: () => signal<Product[]>([]),
            fetchProducts: jasmine.createSpy('fetchProducts'),
          },
        },
        { provide: MatDialog, useValue: { open: jasmine.createSpy('open') } },
      ],
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ProductsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
