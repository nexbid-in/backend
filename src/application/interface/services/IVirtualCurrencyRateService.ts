/**
 * Port for reading and refreshing the active virtual currency conversion rate (virtual units per 1 INR).
 */
export interface IVirtualCurrencyRateService {
  getCurrentRate(): Promise<number>;

  getDefaultRate(): number;

  setCachedRate(rate: number): Promise<void>;
}
