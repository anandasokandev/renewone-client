import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AdminDashboard } from './admin-dashboard';
import { Auth } from '../../../services/auth/auth';
import { AdminDashboardService } from '../../../services/admin-dashboard/admin-dashboard.service';
import { DateFilterType } from '../../../models/enquiry.model';

describe('AdminDashboard', () => {
  let component: AdminDashboard;
  let fixture: ComponentFixture<AdminDashboard>;
  let authService: Auth;

  const mockExecutiveMetrics = {
    isSuccess: true,
    statusCode: 200,
    data: {
      totalEnquiriesCount: 100,
      totalUnassignedCount: 12,
      convertedPolicyCount: 45,
      totalProfit: 125000,
      pendingAgentsCount: 3,
      upcomingRenewalCount: 2,
    },
    message: 'Success',
    errors: null,
  };

  const mockEnquiryMetrics = {
    isSuccess: true,
    statusCode: 200,
    data: {
      totalCount: 100,
      draftCount: 10,
      commonQueueCount: 12,
      quoteCount: 15,
      quotedCount: 8,
      policyCount: 10,
      issuedPolicyCount: 45,
      convertedPolicyCount: 45,
      myTaskCount: 7,
      unassignedCount: 12,
      agentAssistedCount: 5,
      adminCreatedCount: 8,
    },
    message: 'Success',
    errors: null,
  };

  const mockStaffMetrics = {
    isSuccess: true,
    statusCode: 200,
    data: {
      totalEmployees: 10,
      activeEmployees: 8,
      totalActiveTask: 25,
      totalCompletedTask: 80,
    },
    message: 'Success',
    errors: null,
  };

  const mockCommonQueue = {
    isSuccess: true,
    statusCode: 200,
    data: {
      items: [
        {
          id: 'queue-1',
          enquiryId: 'enq-1',
          customerName: 'John Doe',
          customerNumber: '9876543210',
          vehicleNumber: 'MH02AB1234',
          vehicleType: '4 Wheeler',
          policyType: 'Comprehensive',
          insuranceType: 'Private Car',
          status: 'Submitted',
          createdBy: 'Agent 1',
          createdByPhone: '9876543211',
          createdByRole: 'Agent',
          agencyName: 'Star Agency',
          agencyNumber: 'AG01',
          submittedOn: '2026-03-31T10:00:00Z',
          priority: 1,
        },
      ],
      pageNumber: 1,
      pageSize: 5,
      totalRecords: 1,
      totalPages: 1,
      hasPreviousPage: false,
      hasNextPage: false,
    },
    message: 'Success',
    errors: null,
  };

  const mockMyTasks = {
    isSuccess: true,
    statusCode: 200,
    data: {
      items: [
        {
          id: 'task-1',
          enquiryId: 'enq-2',
          customerName: 'Jane Smith',
          customerNumber: '9876543212',
          vehicleNumber: 'DL01CD5678',
          vehicleType: 'Two Wheeler',
          insuranceType: 'Two Wheeler',
          submittedOn: '2026-03-31T11:00:00Z',
          status: 'QuoteInProgress',
        },
      ],
      pageNumber: 1,
      pageSize: 5,
      totalRecords: 1,
      totalPages: 1,
      hasPreviousPage: false,
      hasNextPage: false,
    },
    message: 'Success',
    errors: null,
  };

  const mockPendingAgents = {
    isSuccess: true,
    statusCode: 200,
    data: {
      summary: {
        totalAgents: 1,
        activeAgents: 0,
        inactiveAgents: 1,
        approvedAgents: 0,
        unapprovedAgents: 1,
      },
      agents: {
        items: [
          {
            accountId: 'acc-1',
            agentId: 'agent-1',
            agentName: 'Alice',
            agencyName: 'Star Insurance',
            email: 'alice@star.com',
            phoneNumber: '9876543210',
            address: 'Mumbai',
            pincode: '400001',
            isApproved: false,
            status: 'Pending',
            joinedOn: '2026-03-31T10:00:00Z',
          },
        ],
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
  };

  beforeEach(async () => {
    const dashboardServiceMock = {
      getExecutiveMetrics: () => of(mockExecutiveMetrics),
      getEnquiryDashboardMetrics: () => of(mockEnquiryMetrics),
      getStaffDashboardOverview: () => of(mockStaffMetrics),
      getRecentCommonQueue: () => of(mockCommonQueue),
      getRecentMyTasks: () => of(mockMyTasks),
      getPendingAgents: () => of(mockPendingAgents),
    };

    await TestBed.configureTestingModule({
      imports: [AdminDashboard],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AdminDashboardService, useValue: dashboardServiceMock },
      ],
    }).compileComponents();

    authService = TestBed.inject(Auth);
    authService.currentUser.set({
      userId: 'user-admin',
      token: 'mock-token',
      fullName: 'Super Admin User',
      userType: 'SuperAdmin',
      accountId: null,
    });

    fixture = TestBed.createComponent(AdminDashboard);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should correctly identify SuperAdmin role', () => {
    expect(component.isSuperAdmin()).toBe(true);
    expect(component.isSupervisor()).toBe(false);
    expect(component.isAdminEmployee()).toBe(false);
    expect(component.roleBadgeLabel()).toContain('SuperAdmin');
  });

  it('should calculate conversion rate correctly', () => {
    expect(component.conversionRate()).toBe(45);
  });

  it('should update date filter and reload dashboard', () => {
    component.setDateFilter(DateFilterType.ThisWeek);
    expect(component.selectedDateFilter()).toBe(DateFilterType.ThisWeek);
  });

  it('should switch role to Supervisor and render Supervisor view', async () => {
    authService.currentUser.set({
      userId: 'user-supervisor',
      token: 'mock-token',
      fullName: 'Supervisor User',
      userType: 'Supervisor',
      accountId: null,
    });
    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.isSupervisor()).toBe(true);
    expect(component.isSuperAdmin()).toBe(false);
    expect(component.roleBadgeLabel()).toContain('Supervisor');
  });

  it('should switch role to AdminEmployee and render Operations Desk view', async () => {
    authService.currentUser.set({
      userId: 'user-employee',
      token: 'mock-token',
      fullName: 'Staff Employee',
      userType: 'AdminEmployee',
      accountId: null,
    });
    component.loadQueues();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.isAdminEmployee()).toBe(true);
    expect(component.roleBadgeLabel()).toContain('Operations Desk');
  });
});
