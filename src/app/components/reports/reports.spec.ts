import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Reports } from './reports';
import { AgentReportsService } from '../../services/agent-reports/agent-reports.service';
import { EnquiryService } from '../../services/enquiry/enquiry.service';
import { StaffService } from '../../services/staff/staff.service';
import { Auth } from '../../services/auth/auth';
import { ReportDefinition, ReportExportFormat, ReportResult } from '../../models/report.model';

describe('Reports', () => {
  let component: Reports;
  let fixture: ComponentFixture<Reports>;
  let reportsService: AgentReportsService;
  let enquiryService: EnquiryService;
  let staffService: StaffService;
  let authService: Auth;

  const mockDefinitions: ReportDefinition[] = [
    {
      type: 1,
      name: 'Enquiry Status Report',
      description: 'Overview of all customer enquiries across their lifecycle stages.',
      filters: [
        { key: 'dateRange', label: 'Date Range', type: 'dateRange' },
        { key: 'status', label: 'Status', type: 'multiSelect' },
      ],
      columns: [
        { key: 'enquiryNumber', label: 'Enquiry No' },
        { key: 'customerName', label: 'Customer Name' },
        { key: 'status', label: 'Status' },
        { key: 'quotedPremium', label: 'Quoted Premium' },
      ],
      metrics: [
        { key: 'totalEnquiries', label: 'Total Enquiries', format: 'number' },
        { key: 'totalPremium', label: 'Total Quoted Premium', format: 'currency' },
      ],
    },
    {
      type: 6,
      name: 'Converted Policies Report',
      description: 'All customer enquiries that successfully converted into issued policies.',
      filters: [
        { key: 'convertedDateRange', label: 'Conversion Date', type: 'dateRange' },
      ],
      columns: [
        { key: 'policyNumber', label: 'Policy Number' },
        { key: 'customerName', label: 'Customer Name' },
        { key: 'premium', label: 'Gross Premium' },
      ],
      metrics: [
        { key: 'totalPolicies', label: 'Policies Issued', format: 'number' },
      ],
    },
  ];

  const mockReportResult: ReportResult = {
    reportType: 1,
    columns: [
      { key: 'enquiryNumber', label: 'Enquiry No' },
      { key: 'customerName', label: 'Customer Name' },
      { key: 'status', label: 'Status' },
      { key: 'quotedPremium', label: 'Quoted Premium' },
    ],
    metrics: [
      { key: 'totalEnquiries', label: 'Total Enquiries', value: 2, format: 'number' },
      { key: 'totalPremium', label: 'Total Quoted Premium', value: 25000, format: 'currency' },
    ],
    data: {
      items: [
        {
          enquiryNumber: 'ENQ-001',
          customerName: 'Rahul Sharma',
          status: 'PolicyIssued',
          quotedPremium: 15000,
        },
        {
          enquiryNumber: 'ENQ-002',
          customerName: 'Priya Patel',
          status: 'QuoteInProgress',
          quotedPremium: 10000,
        },
      ],
      pageNumber: 1,
      pageSize: 25,
      totalRecords: 2,
      totalPages: 1,
    },
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Reports],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    }).compileComponents();

    reportsService = TestBed.inject(AgentReportsService);
    enquiryService = TestBed.inject(EnquiryService);
    staffService = TestBed.inject(StaffService);
    authService = TestBed.inject(Auth);

    authService.currentUser.set({
      userId: 'agent-user-id',
      fullName: 'Apex Agent Owner',
      userType: 'Agent',
      accountId: 'agent-account-id',
      token: 'mock-token',
    });

    vi.spyOn(reportsService, 'getDefinitions').mockReturnValue(of(mockDefinitions));
    vi.spyOn(reportsService, 'generateReport').mockReturnValue(of(mockReportResult));
    vi.spyOn(reportsService, 'exportReport').mockReturnValue(
      of(new Blob(['mock-content'], { type: 'text/csv' }))
    );
    vi.spyOn(enquiryService, 'getInsuranceTypes').mockReturnValue(of({ isSuccess: true, data: [], message: '', statusCode: 200, errors: null }));
    vi.spyOn(enquiryService, 'getInsuranceCompanies').mockReturnValue(of({ isSuccess: true, data: [], message: '', statusCode: 200, errors: null }));
    vi.spyOn(enquiryService, 'getVehicleTypes').mockReturnValue(of({ isSuccess: true, data: [], message: '', statusCode: 200, errors: null }));
    vi.spyOn(staffService, 'getStaffList').mockReturnValue(of({ isSuccess: true, data: { items: [] }, message: '', statusCode: 200, errors: null }));

    fixture = TestBed.createComponent(Reports);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create and automatically load definitions and run initial report', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
    expect(component.definitions().length).toBe(2);
    expect(component.selectedType()).toBe(1);
    expect(component.result()).toEqual(mockReportResult);
  });

  it('should render header with title, role badge, and export buttons', () => {
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.workspace-title')?.textContent).toContain('Reports & Analytics');
    expect(compiled.querySelector('.header-role-badge')?.textContent).toContain('Agency Owner');
    const exportBtns = compiled.querySelectorAll('.carbon-btn-export');
    expect(exportBtns.length).toBe(3);
  });

  it('should render summary metrics cards and table rows', () => {
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    const metricCards = compiled.querySelectorAll('.metric-card');
    expect(metricCards.length).toBe(2);
    expect(metricCards[0].textContent).toContain('Total Enquiries');
    expect(metricCards[0].textContent).toContain('2');

    const tableRows = compiled.querySelectorAll('.report-table tbody tr');
    expect(tableRows.length).toBe(2);
    expect(tableRows[0].textContent).toContain('Rahul Sharma');
    expect(tableRows[1].textContent).toContain('Priya Patel');
  });

  it('should apply quick date range presets', () => {
    component.applyDatePreset('today');
    expect(component.activePreset()).toBe('today');
    expect(component.fromDate()).toBeTruthy();
    expect(component.toDate()).toBeTruthy();

    component.applyDatePreset('month');
    expect(component.activePreset()).toBe('month');

    component.applyDatePreset('all');
    expect(component.activePreset()).toBe('all');
    expect(component.fromDate()).toBe('');
    expect(component.toDate()).toBe('');
  });

  it('should switch report type and reset filters', () => {
    component.setFilterValue('status', 'Quoted');
    expect(component.filterValue('status')).toBe('Quoted');

    component.changeReport(6);
    expect(component.selectedType()).toBe(6);
    expect(component.filterValue('status')).toBe('');
  });

  it('should export report and trigger blob download', () => {
    component.exportReport(ReportExportFormat.Csv);
    expect(reportsService.exportReport).toHaveBeenCalled();
    expect(component.notice()).toContain('CSV report downloaded successfully');
  });
});
