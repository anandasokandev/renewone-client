export interface ReportFilterCriterion {
  key: string;
  label: string;
  type: string;
  multiple?: boolean;
}

export interface ReportColumnDefinition {
  key: string;
  label: string;
}

export interface ReportMetricDefinition {
  key: string;
  label: string;
  format: string;
}

export interface ReportDefinition {
  type: number;
  name: string;
  description: string;
  filters: ReportFilterCriterion[];
  columns: ReportColumnDefinition[];
  metrics: ReportMetricDefinition[];
}

export interface ReportResultMetric {
  key: string;
  label: string;
  value: unknown;
  format: string;
}

export interface ReportResultColumn {
  key: string;
  label: string;
}

export interface ReportPagedData {
  items: Record<string, unknown>[];
  pageNumber: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
}

export interface ReportResult {
  reportType: number;
  metrics: ReportResultMetric[];
  columns: ReportResultColumn[];
  data: ReportPagedData;
}

export interface ReportFilterPayload {
  FromDate?: string | null;
  ToDate?: string | null;
  Statuses?: string[];
  EmployeeIds?: string[];
  AgencyIds?: string[];
  InsuranceCompanyIds?: string[];
  InsuranceTypeIds?: string[];
  VehicleTypeIds?: string[];
  CancellationReasons?: string[];
  CancellationFromDate?: string | null;
  CancellationToDate?: string | null;
  ConvertedFromDate?: string | null;
  ConvertedToDate?: string | null;
  PendingStageIds?: number[];
  MissingDocumentIds?: number[];
  AgeingRanges?: string[];
  MinProfit?: number;
  MaxProfit?: number;
  MinMargin?: number;
  MaxMargin?: number;
  GroupBy?: string;
  EnquiryNumber?: string;
  CustomerName?: string;
  VehicleNumber?: string;
}

export interface ReportGenerateRequest {
  ReportType: number;
  PageNumber: number;
  PageSize: number;
  ExportAll: boolean;
  Filter: ReportFilterPayload;
}

export enum ReportExportFormat {
  Csv = 1,
  Excel = 2,
  Pdf = 3,
}

