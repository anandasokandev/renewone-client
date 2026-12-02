import { CommonModule } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { AgentReportsService } from '../../services/agent-reports/agent-reports.service';
import { EnquiryService } from '../../services/enquiry/enquiry.service';
import { StaffService } from '../../services/staff/staff.service';
import { Auth } from '../../services/auth/auth';
import {
  ReportDefinition,
  ReportExportFormat,
  ReportGenerateRequest,
  ReportResult,
} from '../../models/report.model';
import {
  InsuranceTypeItem,
  STATUS_OPTIONS,
  StatusOption,
  VehicleTypeItem,
} from '../../models/enquiry.model';
import { StaffItem } from '../../models/staff.model';

@Component({
  selector: 'app-reports',
  imports: [CommonModule, FormsModule],
  templateUrl: './reports.html',
  styleUrl: './reports.css',
})
export class Reports implements OnInit {
  private readonly reportsService = inject(AgentReportsService);
  private readonly enquiryService = inject(EnquiryService);
  private readonly staffService = inject(StaffService);
  private readonly auth = inject(Auth);
  private readonly destroyRef = inject(DestroyRef);

  readonly definitions = signal<ReportDefinition[]>([]);
  readonly selectedType = signal<number | null>(null);
  readonly fromDate = signal('');
  readonly toDate = signal('');
  readonly activePreset = signal<'today' | 'week' | 'month' | 'last30' | 'all'>('all');
  readonly filterValues = signal<Record<string, string>>({});
  readonly pageNumber = signal(1);
  readonly pageSize = signal(25);
  readonly result = signal<ReportResult | null>(null);

  readonly loadingDefinitions = signal(false);
  readonly loadingReport = signal(false);
  readonly loadingLookups = signal(false);
  readonly exporting = signal<ReportExportFormat | null>(null);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  readonly selectedDefinition = computed(
    () => this.definitions().find((d) => d.type === this.selectedType()) ?? null
  );

  readonly isAgencyOwner = computed(() => {
    const role = this.auth.currentUser()?.userType?.trim().toLowerCase();
    return role === 'agent';
  });

  readonly insuranceTypes = signal<InsuranceTypeItem[]>([]);
  readonly insuranceCompanies = signal<Array<{ id: string; companyName: string }>>([]);
  readonly vehicleTypes = signal<VehicleTypeItem[]>([]);
  readonly staffList = signal<StaffItem[]>([]);
  readonly statusOptions: StatusOption[] = STATUS_OPTIONS;

  readonly cancellationReasons = [
    'Premium Too High',
    'Customer Renewed Elsewhere',
    'Inspection / Document Issue',
    'Customer Unresponsive',
    'Vehicle Sold / Scrapped',
    'Changed Mind',
    'Other',
  ];

  readonly ageingOptions = [
    { key: '0-3', label: '0 – 3 Days' },
    { key: '4-7', label: '4 – 7 Days' },
    { key: '8-15', label: '8 – 15 Days' },
    { key: '16+', label: '16+ Days' },
  ];

  readonly groupByOptions = [
    { key: 'daily', label: 'Daily' },
    { key: 'monthly', label: 'Monthly' },
  ];

  readonly hasActiveFilters = computed<boolean>(() => {
    if (this.fromDate() || this.toDate()) return true;
    const values = this.filterValues();
    return Object.values(values).some((v) => v !== undefined && v !== null && v !== '');
  });

  ngOnInit(): void {
    this.loadDefinitions();
    this.loadLookups();
  }

  loadDefinitions(): void {
    this.loadingDefinitions.set(true);
    this.error.set(null);

    this.reportsService
      .getDefinitions()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loadingDefinitions.set(false))
      )
      .subscribe({
        next: (items) => {
          this.definitions.set(items ?? []);
          if (!this.selectedType() && items?.length) {
            this.selectedType.set(items[0].type);
            this.generateReport(1);
          }
        },
        error: (err) => {
          this.error.set(this.errorText(err, 'Could not load agent report definitions.'));
        },
      });
  }

  loadLookups(): void {
    this.loadingLookups.set(true);

    this.enquiryService
      .getInsuranceTypes()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          if (res?.data) this.insuranceTypes.set(res.data);
        },
        error: () => {},
      });

    this.enquiryService
      .getInsuranceCompanies()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          if (res?.data) this.insuranceCompanies.set(res.data);
        },
        error: () => {},
      });

    this.enquiryService
      .getVehicleTypes()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          if (res?.data) this.vehicleTypes.set(res.data);
        },
        error: () => {},
      });

    const accountId = this.auth.currentUser()?.accountId;
    if (accountId && this.isAgencyOwner()) {
      this.staffService
        .getStaffList(accountId, { pageSize: 100 })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (res) => {
            const list = res?.data?.staff?.items || res?.data?.items || [];
            this.staffList.set(list);
          },
          error: () => {},
        });
    }
  }

  changeReport(type: number): void {
    this.selectedType.set(Number(type));
    this.result.set(null);
    this.error.set(null);
    this.notice.set(null);
    this.filterValues.set({});
    this.generateReport(1);
  }

  generateReport(page = 1): void {
    const reportType = this.selectedType();
    if (!reportType) return;

    this.pageNumber.set(page);
    this.loadingReport.set(true);
    this.error.set(null);
    this.notice.set(null);

    const body = this.buildRequestBody(page, false);

    this.reportsService
      .generateReport(body)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loadingReport.set(false))
      )
      .subscribe({
        next: (data) => this.result.set(data),
        error: (err) => {
          this.error.set(this.errorText(err, 'Could not generate this report.'));
        },
      });
  }

  exportReport(format: ReportExportFormat): void {
    if (!this.selectedType()) return;

    this.exporting.set(format);
    this.error.set(null);
    this.notice.set(null);

    const body = this.buildRequestBody(1, true);
    const title = this.selectedDefinition()?.name ?? 'Agent Report';

    this.reportsService
      .exportReport(body, format, title)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.exporting.set(null))
      )
      .subscribe({
        next: (blob) => {
          const extension = format === ReportExportFormat.Csv ? 'csv' : format === ReportExportFormat.Excel ? 'xlsx' : 'pdf';
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `${this.sanitizedFileName(title)}_${new Date().toISOString().slice(0, 10)}.${extension}`;
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          this.notice.set(`${extension.toUpperCase()} report downloaded successfully.`);
        },
        error: (err) => {
          this.error.set(this.errorText(err, 'Could not export this report.'));
        },
      });
  }

  applyDatePreset(preset: 'today' | 'week' | 'month' | 'last30' | 'all'): void {
    this.activePreset.set(preset);
    const now = new Date();

    if (preset === 'today') {
      const todayStr = this.formatDateIso(now);
      this.fromDate.set(todayStr);
      this.toDate.set(todayStr);
    } else if (preset === 'week') {
      const d = new Date(now);
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1);
      const monday = new Date(d.setDate(diff));
      this.fromDate.set(this.formatDateIso(monday));
      this.toDate.set(this.formatDateIso(now));
    } else if (preset === 'month') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      this.fromDate.set(this.formatDateIso(firstDay));
      this.toDate.set(this.formatDateIso(now));
    } else if (preset === 'last30') {
      const past30 = new Date(now);
      past30.setDate(past30.getDate() - 30);
      this.fromDate.set(this.formatDateIso(past30));
      this.toDate.set(this.formatDateIso(now));
    } else {
      this.fromDate.set('');
      this.toDate.set('');
    }

    this.generateReport(1);
  }

  resetFilters(): void {
    this.fromDate.set('');
    this.toDate.set('');
    this.activePreset.set('all');
    this.filterValues.set({});
    this.generateReport(1);
  }

  filterValue(key: string): string {
    return this.filterValues()[key] ?? '';
  }

  setFilterValue(key: string, value: string): void {
    this.filterValues.update((filters) => ({ ...filters, [key]: value }));
  }

  formatMetric(value: unknown, format: string): string {
    if (value === null || value === undefined) return '—';
    const fmt = format.toLowerCase();
    if (fmt === 'currency') {
      const num = Number(value);
      return Number.isFinite(num)
        ? new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0,
          }).format(num)
        : String(value);
    }
    if (fmt === 'percentage') {
      return `${value}%`;
    }
    if (fmt === 'number') {
      const num = Number(value);
      return Number.isFinite(num) ? num.toLocaleString('en-IN') : String(value);
    }
    return typeof value === 'object' ? JSON.stringify(value) : String(value);
  }

  cellValue(row: Record<string, unknown>, key: string): string {
    const value = row[key];
    if (value === null || value === undefined || value === '') return '—';
    if (typeof value === 'number') {
      if (this.isCurrencyColumn(key)) {
        return new Intl.NumberFormat('en-IN', {
          style: 'currency',
          currency: 'INR',
          maximumFractionDigits: 0,
        }).format(value);
      }
      return value.toLocaleString('en-IN');
    }
    return String(value);
  }

  isCurrencyColumn(key: string): boolean {
    const k = key.toLowerCase();
    return (
      k.includes('premium') ||
      k.includes('payable') ||
      k.includes('points') ||
      k.includes('commission') ||
      k.includes('lostpremium')
    );
  }

  isStatusColumn(key: string): boolean {
    return key.toLowerCase() === 'status';
  }

  getStatusClass(status: string): string {
    const s = (status || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (s.includes('issued') || s.includes('converted') || s.includes('active')) return 'tag-success';
    if (s.includes('progress') || s.includes('pending') || s.includes('quote')) return 'tag-warning';
    if (s.includes('cancelled') || s.includes('failed') || s.includes('rejected')) return 'tag-danger';
    return 'tag-info';
  }

  goToPage(page: number): void {
    if (page >= 1 && (!this.result() || page <= this.result()!.data.totalPages)) {
      this.generateReport(page);
    }
  }

  onPageSizeChange(newSize: number): void {
    this.pageSize.set(Number(newSize));
    this.generateReport(1);
  }

  private buildRequestBody(page: number, exportAll = false): ReportGenerateRequest {
    const values = this.filterValues();
    const filter: Record<string, unknown> = {
      FromDate: this.fromDate() || null,
      ToDate: this.toDate() || null,
    };

    if (values['status']) {
      filter['Statuses'] = this.parseList(values['status']);
    }
    if (values['employee']) {
      filter['EmployeeIds'] = this.parseList(values['employee']);
    }
    if (values['insuranceType']) {
      filter['InsuranceTypeIds'] = this.parseList(values['insuranceType']);
    }
    if (values['insuranceCompany']) {
      filter['InsuranceCompanyIds'] = this.parseList(values['insuranceCompany']);
    }
    if (values['vehicleType']) {
      filter['VehicleTypeIds'] = this.parseList(values['vehicleType']);
    }
    if (values['cancellationReason']) {
      filter['CancellationReasons'] = this.parseList(values['cancellationReason']);
    }
    if (values['ageing']) {
      filter['AgeingRanges'] = this.parseList(values['ageing']);
    }

    const cancellationFrom = values['cancellationDateRange_from'];
    const cancellationTo = values['cancellationDateRange_to'];
    if (cancellationFrom) filter['CancellationFromDate'] = cancellationFrom;
    if (cancellationTo) filter['CancellationToDate'] = cancellationTo;

    const convertedFrom = values['convertedDateRange_from'];
    const convertedTo = values['convertedDateRange_to'];
    if (convertedFrom) filter['ConvertedFromDate'] = convertedFrom;
    if (convertedTo) filter['ConvertedToDate'] = convertedTo;

    if (values['groupBy']) filter['GroupBy'] = values['groupBy'];
    if (values['enquiryNumber']) filter['EnquiryNumber'] = values['enquiryNumber'].trim();
    if (values['customerName']) filter['CustomerName'] = values['customerName'].trim();
    if (values['vehicleNumber']) filter['VehicleNumber'] = values['vehicleNumber'].trim();

    return {
      ReportType: this.selectedType()!,
      PageNumber: page,
      PageSize: this.pageSize(),
      ExportAll: exportAll,
      Filter: filter,
    };
  }

  private parseList(value?: string): string[] {
    return (value ?? '').split(',').map((item) => item.trim()).filter(Boolean);
  }

  private formatDateIso(d: Date): string {
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${month}-${day}`;
  }

  private sanitizedFileName(name: string): string {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'report';
  }

  private errorText(err: any, fallback: string): string {
    return err?.error?.message || (typeof err?.error === 'string' ? err.error : null) || fallback;
  }
}
