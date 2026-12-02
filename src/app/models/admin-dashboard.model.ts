export interface AdminDashboardMetrics {
  totalEnquiriesCount: number;
  totalUnassignedCount: number;
  convertedPolicyCount: number;
  totalProfit: number;
  pendingAgentsCount: number;
  upcomingRenewalCount: number;
}

export interface AdminEnquiryDashboardMetrics {
  totalCount: number;
  draftCount: number;
  commonQueueCount: number;
  quoteCount: number;
  quotedCount: number;
  policyCount: number;
  issuedPolicyCount: number;
  convertedPolicyCount: number;
  myTaskCount: number;
  unassignedCount: number;
  agentAssistedCount: number;
  adminCreatedCount: number;
}

export interface AdminStaffDashboardOverview {
  totalEmployees: number;
  activeEmployees: number;
  totalActiveTask: number;
  totalCompletedTask: number;
}

export interface DashboardDateFilterParams {
  dateFilter: number;
  fromDate?: string;
  toDate?: string;
  accountId?: string;
  insuranceTypeId?: string;
}

