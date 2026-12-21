import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from '../authService/auth-service.service';
import { environment } from '../../../environments/environment';
import { ApiService } from './api.service';

describe('ApiService', () => {
  let service: ApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: { currentUserValue: { access_token: 'access-token' } },
        },
      ],
    });
    service = TestBed.inject(ApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('sends the publishable key and Supabase access token to the Edge Function', () => {
    service.get('/products').subscribe();

    const request = httpMock.expectOne(`${environment.apiUrl}/products`);
    expect(request.request.headers.get('apikey')).toBe(
      environment.supabasePublishableKey
    );
    expect(request.request.headers.get('Authorization')).toBe(
      'Bearer access-token'
    );
    request.flush([]);
  });

  it('leaves multipart content type to the browser for image uploads', () => {
    const formData = new FormData();
    formData.set('name', 'Paint');

    service.post('/products', formData).subscribe();

    const request = httpMock.expectOne(`${environment.apiUrl}/products`);
    expect(request.request.headers.has('Content-Type')).toBeFalse();
    request.flush({});
  });
});
