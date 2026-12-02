import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AdminDashboardService } from './admin-dashboard.service';
import { environment } from '../../../environments/environment';

describe('AdminDashboardService', () => {
  let service: AdminDashboardService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AdminDashboardService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should request executive metrics with DateFilter query param', () => {
    service.getExecutiveMetrics({ dateFilter: 1 }).subscribe((res) => {
      expect(res.data?.totalEnquiriesCount).toBe(10);
    });

    const req = httpTesting.expectOne((r) => r.url === `${environment.apiUrl}/Dashboard`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('DateFilter')).toBe('1');
    req.flush({
      isSuccess: true,
      statusCode: 200,
      data: {
        totalEnquiriesCount: 10,
        totalUnassignedCount: 2,
        convertedPolicyCount: 5,
        totalProfit: 50000,
        pendingAgentsCount: 3,
        upcomingRenewalCount: 1,
      },
      message: 'Success',
      errors: null,
    });
  });

  it('should request enquiry dashboard metrics with dateFilter', () => {
    service.getEnquiryDashboardMetrics({ dateFilter: 3 }).subscribe((res) => {
      expect(res.data?.commonQueueCount).toBe(4);
    });

    const req = httpTesting.expectOne((r) => r.url === `${environment.apiUrl}/Enquiry/admin/dashboard`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('dateFilter')).toBe('3');
    req.flush({
      isSuccess: true,
      statusCode: 200,
      data: {
        totalCount: 20,
        draftCount: 2,
        commonQueueCount: 4,
        quoteCount: 5,
        quotedCount: 3,
        policyCount: 2,
        issuedPolicyCount: 4,
        convertedPolicyCount: 4,
        myTaskCount: 7,
        unassignedCount: 4,
        agentAssistedCount: 1,
        adminCreatedCount: 2,
      },
      message: 'Success',
      errors: null,
    });
  });

  it('should request staff dashboard overview', () => {
    service.getStaffDashboardOverview().subscribe((res) => {
      expect(res.data?.totalEmployees).toBe(8);
    });

    const req = httpTesting.expectOne(`${environment.apiUrl}/User/admin/employee-dashboard`);
    expect(req.request.method).toBe('GET');
    req.flush({
      isSuccess: true,
      statusCode: 200,
      data: {
        totalEmployees: 8,
        activeEmployees: 7,
        totalActiveTask: 15,
        totalCompletedTask: 42,
      },
      message: 'Success',
      errors: null,
    });
  });

  it('should request pending agents with Status=PendingApproval', () => {
    service.getPendingAgents(5).subscribe((res) => {
      expect(res.data?.agents.items.length).toBe(1);
    });

    const req = httpTesting.expectOne(
      (r) =>
        r.url === `${environment.apiUrl}/Account/agents` &&
        r.params.get('Status') === 'PendingApproval'
    );
    expect(req.request.method).toBe('GET');
    req.flush({
      isSuccess: true,
      statusCode: 200,
      data: {
        summary: { totalAgents: 1, activeAgents: 0, inactiveAgents: 1, approvedAgents: 0, unapprovedAgents: 1 },
        agents: {
          items: [{ accountId: 'acc-1', agentId: 'AG01', agentName: 'Test', agencyName: 'Agency', email: 'test@a.com', phoneNumber: '123', address: null, pincode: null, isApproved: false, status: 'Pending', joinedOn: '2026-03-31' }],
          pageNumber: 1,
          pageSize: 5,
          totalRecords: 1,
          totalPages: 1,
          hasPreviousPage: false,
          hasNextPage: false,
        },
      },
      message: 'Success',
      errors: null,
    });
  });
});

