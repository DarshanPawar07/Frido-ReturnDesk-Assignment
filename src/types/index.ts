import type {
  RequestStatus,
  ReturnReason,
  Resolution,
  SortOption,
} from "../lib/constants";

export interface RequestNote {
  id: number;
  requestId: string;
  content: string;
  createdAt: string;
}

export interface ReturnRequest {
  id: string;
  reference: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  orderId: string;
  itemId: string;
  itemName: string;
  quantity: number;
  reason: ReturnReason;
  status: RequestStatus;
  resolution: Resolution | null;
  refundAmount: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface RequestDetails extends ReturnRequest {
  notes: RequestNote[];
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ListRequestsResponse {
  data: ReturnRequest[];
  pagination: Pagination;
}

export interface DataResponse<T> {
  data: T;
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details: Record<string, string[]> | null;
  };
}

export interface RequestFilters {
  search: string;
  status: RequestStatus | "";
  reason: ReturnReason | "";
  sort: SortOption;
  page: number;
  limit: number;
}