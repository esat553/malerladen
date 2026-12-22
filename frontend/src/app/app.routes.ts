import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login.component';
import { authGuard, loginGuard } from './guards/authGuard/auth-guard.service';
import { ProductsComponent } from './pages/products/products.component';
import { CustomerProductsComponent } from './pages/customer-products/customer-products.component';

export const routes: Routes = [
  {
    path: 'admin/login',
    component: LoginComponent,
    title: 'Admin Login',
    canActivate: [loginGuard],
  },
  {
    path: 'admin/products',
    title: 'Produkte verwalten',
    component: ProductsComponent,
    canActivate: [authGuard],
  },
  { path: 'admin', redirectTo: '/admin/products', pathMatch: 'full' },
  {
    path: 'login',
    redirectTo: '/admin/login',
    pathMatch: 'full',
  },
  { path: 'products', redirectTo: '/admin/products', pathMatch: 'full' },
  {
    path: '',
    component: CustomerProductsComponent,
    title: 'Malerladen Avci – Sortiment',
  },
  { path: '**', redirectTo: '/' },
];
