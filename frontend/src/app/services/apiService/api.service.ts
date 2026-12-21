import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from '../authService/auth-service.service';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private baseUrl = environment.apiUrl;

  private getHeaders(isFormData = false) {
    const token = this.authService.currentUserValue?.access_token;
    let headers = new HttpHeaders({
      apikey: environment.supabasePublishableKey,
    });
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    if (!isFormData) {
      headers = headers.set('Content-Type', 'application/json');
    }

    return {
      headers,
    };
  }

  get<T>(endpoint: string): Observable<T> {
    return this.http.get<T>(`${this.baseUrl}${endpoint}`, this.getHeaders());
  }

  post<T>(endpoint: string, data: any): Observable<T> {
    return this.http.post<T>(
      `${this.baseUrl}${endpoint}`,
      data,
      this.getHeaders(data instanceof FormData)
    );
  }

  put<T>(endpoint: string, data: any): Observable<T> {
    return this.http.put<T>(
      `${this.baseUrl}${endpoint}`,
      data,
      this.getHeaders(data instanceof FormData)
    );
  }

  delete<T>(endpoint: string): Observable<T> {
    return this.http.delete<T>(`${this.baseUrl}${endpoint}`, this.getHeaders());
  }
}
