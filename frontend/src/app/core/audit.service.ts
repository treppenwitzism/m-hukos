import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { AuditPage } from './models';

@Injectable({ providedIn: 'root' })
export class AuditService {
  private http = inject(HttpClient);

  list(params: Record<string, string | number>) {
    let p = new HttpParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== '' && value != null) p = p.set(key, String(value));
    }
    return this.http.get<AuditPage>(`${environment.apiUrl}/admin/audit`, { params: p });
  }
}