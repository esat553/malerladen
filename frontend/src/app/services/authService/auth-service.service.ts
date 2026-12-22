import { inject, Injectable } from '@angular/core';
import { Session } from '@supabase/supabase-js';
import { BehaviorSubject, from, map, Observable } from 'rxjs';
import { Router } from '@angular/router';
import { supabase } from '../supabase.client';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private router = inject(Router);
  private currentSessionSubject = new BehaviorSubject<Session | null>(null);
  public currentUser: Observable<Session | null> =
    this.currentSessionSubject.asObservable();
  private sessionReady: Promise<void>;

  constructor() {
    supabase.auth.onAuthStateChange((_event, session) => {
      this.currentSessionSubject.next(session);
    });

    this.sessionReady = supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        throw error;
      }

      if (!this.currentSessionSubject.value) {
        this.currentSessionSubject.next(data.session);
      }
    });
  }

  public get currentUserValue(): Session | null {
    return this.currentSessionSubject.value;
  }

  login(email: string, password: string): Observable<Session> {
    return from(
      supabase.auth.signInWithPassword({ email, password })
    ).pipe(
      map(({ data, error }) => {
        if (error) {
          throw error;
        }
        if (!data.session) {
          throw new Error('Supabase login returned no session');
        }

        this.currentSessionSubject.next(data.session);
        return data.session;
      })
    );
  }

  async logout() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw error;
    }

    this.currentSessionSubject.next(null);
    await this.router.navigate(['/admin/login']);
  }

  async isLoggedIn(): Promise<boolean> {
    await this.sessionReady;
    return !!this.currentUserValue;
  }

  getUserRole(): string {
    const role = this.currentUserValue?.user.app_metadata['role'];
    return typeof role === 'string' ? role : '';
  }
}
