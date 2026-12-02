import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ReportDefinition,
  ReportExportFormat,
  ReportGenerateRequest,
  ReportResult,
} from '../../models/report.model';

@Injectable({
  providedIn: 'root',
})
export class AgentReportsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/AgentReports`;

  getDefinitions(): Observable<ReportDefinition[]> {
    return this.http.get<ReportDefinition[]>(`${this.apiUrl}/definitions`);
  }

  generateReport(request: ReportGenerateRequest): Observable<ReportResult> {
    return this.http.post<ReportResult>(`${this.apiUrl}/generate`, request);
  }

  exportReport(
    request: ReportGenerateRequest,
    format: ReportExportFormat,
    title?: string
  ): Observable<Blob> {
    let params = new HttpParams().set('format', format.toString());
    if (title) {
      params = params.set('title', title);
    }
    return this.http.post(`${this.apiUrl}/export`, request, {
      params,
      responseType: 'blob',
    });
  }
}

