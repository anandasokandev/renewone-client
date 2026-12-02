import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../../models/response.model';
import {
  AdminDashboardMetrics,
  AdminEnquiryDashboardMetrics,
  AdminStaffDashboardOverview,
  DashboardDateFilterParams,
} from '../../models/admin-dashboard.model';
import {
  AdminCommonQueuePagedData,
  AdminMyTasksPagedData,
} from '../../models/enquiry.model';
import { AgentsResponseData } from '../../models/account.model';

@Injectable({
  providedIn: 'root',
})
export class AdminDashboardService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  getExecutiveMetrics(
    params: DashboardDateFilterParams
  ): Observable<ApiResponse<AdminDashboardMetrics>> {
    let httpParams = new HttpParams().set('DateFilter', params.dateFilter.toString());
    if (params.fromDate) {
      httpParams = httpParams.set('FromDate', params.fromDate);
    }
    if (params.toDate) {
      httpParams = httpParams.set('ToDate', params.toDate);
    }
    return this.http.get<ApiResponse<AdminDashboardMetrics>>(`${this.apiUrl}/Dashboard`, {
      params: httpParams,
    });
  }

  getEnquiryDashboardMetrics(
    params: DashboardDateFilterParams
  ): Observable<ApiResponse<AdminEnquiryDashboardMetrics>> {
    let httpParams = new HttpParams().set('dateFilter', params.dateFilter.toString());
    if (params.fromDate) {
      httpParams = httpParams.set('FromDate', params.fromDate);
    }
    if (params.toDate) {
      httpParams = httpParams.set('ToDate', params.toDate);
    }
    if (params.accountId) {
      httpParams = httpParams.set('AccountId', params.accountId);
    }
    if (params.insuranceTypeId) {
      httpParams = httpParams.set('InsuranceTypeId', params.insuranceTypeId);
    }
    return this.http.get<ApiResponse<AdminEnquiryDashboardMetrics>>(
      `${this.apiUrl}/Enquiry/admin/dashboard`,
      { params: httpParams }
    );
  }

  getStaffDashboardOverview(): Observable<ApiResponse<AdminStaffDashboardOverview>> {
    return this.http.get<ApiResponse<AdminStaffDashboardOverview>>(
      `${this.apiUrl}/User/admin/employee-dashboard`
    );
  }

  getRecentCommonQueue(
    pageSize: number = 5
  ): Observable<ApiResponse<AdminCommonQueuePagedData>> {
    const params = new HttpParams()
      .set('PageNumber', '1')
      .set('PageSize', pageSize.toString());
    return this.http.get<ApiResponse<AdminCommonQueuePagedData>>(
      `${this.apiUrl}/Enquiry/admin/common-queue`,
      { params }
    );
  }

  getRecentMyTasks(
    pageSize: number = 5
  ): Observable<ApiResponse<AdminMyTasksPagedData>> {
    const params = new HttpParams()
      .set('PageNumber', '1')
      .set('PageSize', pageSize.toString());
    return this.http.get<ApiResponse<AdminMyTasksPagedData>>(
      `${this.apiUrl}/Enquiry/admin/mytask`,
      { params }
    );
  }

  getPendingAgents(
    pageSize: number = 5
  ): Observable<ApiResponse<AgentsResponseData>> {
    const params = new HttpParams()
      .set('Status', 'PendingApproval')
      .set('PageNumber', '1')
      .set('PageSize', pageSize.toString());
    return this.http.get<ApiResponse<AgentsResponseData>>(
      `${this.apiUrl}/Account/agents`,
      { params }
    );
  }
}
