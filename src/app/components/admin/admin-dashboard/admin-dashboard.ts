import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { finalize, forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Auth } from '../../../services/auth/auth';
import { AdminDashboardService } from '../../../services/admin-dashboard/admin-dashboard.service';
import {
  AdminDashboardMetrics,
  AdminEnquiryDashboardMetrics,
  AdminStaffDashboardOverview,
  DashboardDateFilterParams,
} from '../../../models/admin-dashboard.model';
import {
  AdminCommonQueueItem,
  AdminMyTaskItem,
  DateFilterType,
} from '../../../models/enquiry.model';
import { AgentListItem } from '../../../models/account.model';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.css',
})
export class AdminDashboard implements OnInit {
  private readonly auth = inject(Auth);
  private readonly dashboardService = inject(AdminDashboardService);
  private readonly router = inject(Router);

  // User & Roles
  readonly currentUser = this.auth.currentUser;
  readonly userType = computed(() => this.currentUser()?.userType?.trim() || '');
  readonly isSuperAdmin = computed(
    () => this.userType().toLowerCase() === 'superadmin'
  );
  readonly isSupervisor = computed(
    () => this.userType().toLowerCase() === 'supervisor'
  );
  readonly isAdminEmployee = computed(
    () => this.userType().toLowerCase() === 'adminemployee'
  );
  readonly isSuperAdminOrSupervisor = computed(
    () => this.isSuperAdmin() || this.isSupervisor()
  );

  readonly roleBadgeLabel = computed(() => {
    if (this.isSuperAdmin()) return 'SuperAdmin · Executive';
    if (this.isSupervisor()) return 'Supervisor · Operations Lead';
    return 'Operations Desk';
  });

  // Date Filter States
  readonly DateFilterType = DateFilterType;
  readonly selectedDateFilter = signal<DateFilterType>(DateFilterType.Today);
  readonly customFromDate = signal<string>('');
  readonly customToDate = signal<string>('');
  readonly dateFilterOptions = [
    { label: 'Today', value: DateFilterType.Today },
    { label: 'Yesterday', value: DateFilterType.Yesterday },
    { label: 'This Week', value: DateFilterType.ThisWeek },
    { label: 'This Month', value: DateFilterType.ThisMonth },
    { label: 'Custom', value: DateFilterType.Custom },
  ];

  // Data States
  readonly isLoading = signal<boolean>(true);
  readonly isRefreshing = signal<boolean>(false);
  readonly errorMsg = signal<string>('');

  readonly executiveMetrics = signal<AdminDashboardMetrics | null>(null);
  readonly enquiryMetrics = signal<AdminEnquiryDashboardMetrics | null>(null);
  readonly staffMetrics = signal<AdminStaffDashboardOverview | null>(null);

  readonly commonQueueItems = signal<AdminCommonQueueItem[]>([]);
  readonly myTaskItems = signal<AdminMyTaskItem[]>([]);
  readonly pendingAgents = signal<AgentListItem[]>([]);
  readonly isQueueLoading = signal<boolean>(false);

  // Computed helper KPIs
  readonly conversionRate = computed(() => {
    const total =
      this.executiveMetrics()?.totalEnquiriesCount ||
      this.enquiryMetrics()?.totalCount ||
      0;
    const converted =
      this.executiveMetrics()?.convertedPolicyCount ||
      this.enquiryMetrics()?.convertedPolicyCount ||
      this.enquiryMetrics()?.issuedPolicyCount ||
      0;
    if (total === 0) return 0;
    return Math.round((converted / total) * 100);
  });

  ngOnInit(): void {
    this.loadDashboard();
    this.loadQueues();
  }

  setDateFilter(type: DateFilterType): void {
    if (this.selectedDateFilter() === type && type !== DateFilterType.Custom) {
      return;
    }
    this.selectedDateFilter.set(type);
    if (type !== DateFilterType.Custom) {
      this.loadDashboard();
    }
  }

  applyCustomFilter(): void {
    if (!this.customFromDate() || !this.customToDate()) {
      this.errorMsg.set('Please select both From and To dates.');
      return;
    }
    if (this.customFromDate() > this.customToDate()) {
      this.errorMsg.set('From date cannot be later than To date.');
      return;
    }
    this.errorMsg.set('');
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.isLoading.set(true);
    this.errorMsg.set('');

    const filterParams: DashboardDateFilterParams = {
      dateFilter: this.selectedDateFilter(),
    };
    if (this.selectedDateFilter() === DateFilterType.Custom) {
      filterParams.fromDate = this.customFromDate();
      filterParams.toDate = this.customToDate();
    }

    const requests: { [key: string]: any } = {
      enquiryMetrics: this.dashboardService
        .getEnquiryDashboardMetrics(filterParams)
        .pipe(catchError(() => of({ isSuccess: false, data: null }))),
    };

    if (this.isSuperAdminOrSupervisor()) {
      requests['executiveMetrics'] = this.dashboardService
        .getExecutiveMetrics(filterParams)
        .pipe(catchError(() => of({ isSuccess: false, data: null })));
      requests['staffMetrics'] = this.dashboardService
        .getStaffDashboardOverview()
        .pipe(catchError(() => of({ isSuccess: false, data: null })));
    }

    forkJoin(requests)
      .pipe(
        finalize(() => {
          this.isLoading.set(false);
          this.isRefreshing.set(false);
        })
      )
      .subscribe({
        next: (results: Record<string, any>) => {
          if (results['enquiryMetrics']?.isSuccess && results['enquiryMetrics']?.data) {
            this.enquiryMetrics.set(results['enquiryMetrics'].data);
          }
          if (results['executiveMetrics']?.isSuccess && results['executiveMetrics']?.data) {
            this.executiveMetrics.set(results['executiveMetrics'].data);
          }
          if (results['staffMetrics']?.isSuccess && results['staffMetrics']?.data) {
            this.staffMetrics.set(results['staffMetrics'].data);
          }
        },
        error: () => {
          this.errorMsg.set('Failed to load dashboard metrics. Please try again.');
        },
      });
  }

  loadQueues(): void {
    this.isQueueLoading.set(true);

    if (this.isAdminEmployee()) {
      // Load personal tasks and unassigned queue for claiming
      forkJoin({
        myTasks: this.dashboardService
          .getRecentMyTasks(5)
          .pipe(catchError(() => of({ isSuccess: false, data: null }))),
        commonQueue: this.dashboardService
          .getRecentCommonQueue(5)
          .pipe(catchError(() => of({ isSuccess: false, data: null }))),
      })
        .pipe(finalize(() => this.isQueueLoading.set(false)))
        .subscribe((res: Record<string, any>) => {
          if (res['myTasks']?.isSuccess && res['myTasks']?.data?.items) {
            this.myTaskItems.set(res['myTasks'].data.items);
          }
          if (res['commonQueue']?.isSuccess && res['commonQueue']?.data?.items) {
            this.commonQueueItems.set(res['commonQueue'].data.items);
          }
        });
    } else if (this.isSupervisor()) {
      // Load unassigned queue for assignment
      this.dashboardService
        .getRecentCommonQueue(5)
        .pipe(
          catchError(() => of({ isSuccess: false, data: null })),
          finalize(() => this.isQueueLoading.set(false))
        )
        .subscribe((res) => {
          if (res?.isSuccess && res.data?.items) {
            this.commonQueueItems.set(res.data.items);
          }
        });
    } else if (this.isSuperAdmin()) {
      // Load pending agents & unassigned queue
      forkJoin({
        pendingAgents: this.dashboardService
          .getPendingAgents(5)
          .pipe(catchError(() => of({ isSuccess: false, data: null }))),
        commonQueue: this.dashboardService
          .getRecentCommonQueue(5)
          .pipe(catchError(() => of({ isSuccess: false, data: null }))),
      })
        .pipe(finalize(() => this.isQueueLoading.set(false)))
        .subscribe((res: Record<string, any>) => {
          if (res['pendingAgents']?.isSuccess && res['pendingAgents']?.data?.agents?.items) {
            const unapproved = res['pendingAgents'].data.agents.items.filter(
              (a: AgentListItem) =>
                a.status?.toLowerCase() === 'pending' ||
                a.status?.toLowerCase() === 'pendingapproval'
            );
            this.pendingAgents.set(unapproved);
          } else {
            this.pendingAgents.set([]);
          }
          if (res['commonQueue']?.isSuccess && res['commonQueue']?.data?.items) {
            this.commonQueueItems.set(res['commonQueue'].data.items);
          }
        });
    }
  }

  refreshDashboard(): void {
    this.isRefreshing.set(true);
    this.loadDashboard();
    this.loadQueues();
  }

  navigateToEnquiry(enquiryId: string): void {
    if (enquiryId) {
      this.router.navigate(['/admin/enquiries', enquiryId]);
    }
  }

  navigateToEnquiriesTab(tabIndex: number = 1): void {
    this.router.navigate(['/admin/enquiries'], { queryParams: { stage: tabIndex } });
  }

  navigateTo(path: string): void {
    this.router.navigate([path]);
  }
}
