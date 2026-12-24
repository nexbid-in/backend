/**
 * Port for managing broker API access tokens, including pre-market
 * morning regeneration and cached token retrieval.
 */
export interface IBrokerAuthService {
  generateAndStoreAccessToken(): Promise<string>;
  getOrRefreshToken(force?: boolean): Promise<string>;
}
