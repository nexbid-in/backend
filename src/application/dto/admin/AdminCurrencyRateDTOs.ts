export interface CurrencyRateAdminDTO {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

export interface CurrencyRateHistoryItemDTO {
  id: string;
  previousRate: number;
  newRate: number;
  reason: string | null;
  updatedBy: CurrencyRateAdminDTO | null;
  createdAt: string;
}

export interface GetAdminCurrencyRateQueryDTO {
  page: number;
  limit: number;
}

export interface AdminCurrencyRateResponseDTO {
  currentRate: number;
  defaultRate: number;
  isCustomized: boolean;
  updatedAt: string | null;
  updatedBy: CurrencyRateAdminDTO | null;
  history: CurrencyRateHistoryItemDTO[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface UpdateAdminCurrencyRateRequestDTO {
  rate: number;
  reason?: string;
}

export interface UpdateAdminCurrencyRateResponseDTO {
  currentRate: number;
  defaultRate: number;
  isCustomized: boolean;
  updatedAt: string;
  updatedBy: CurrencyRateAdminDTO | null;
  historyEntry: CurrencyRateHistoryItemDTO;
}
