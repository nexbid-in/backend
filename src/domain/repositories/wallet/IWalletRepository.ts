import { Wallet } from "../../entities/Wallet";
import { WalletTransaction } from "../../entities/WalletTransaction";
import { PaymentOrder } from "../../entities/PaymentOrder";

export interface IWalletRepository {
  findById(id: string): Promise<Wallet | null>;
  findByUserId(userId: string): Promise<Wallet | null>;
  findOrCreateByUserId(userId: string): Promise<Wallet>;
  update(wallet: Wallet): Promise<void>;
  /**
   * Persists wallet balance mutations and audit ledger transactions atomically
   * within a database transaction boundary to prevent financial drift or double-spending.
   */
  saveWithTransaction(
    wallet: Wallet,
    transaction: WalletTransaction
  ): Promise<void>;

  /**
   * Persists top-up balance credit, audit ledger transaction, and payment order state
   * atomically within a single database transaction boundary.
   */
  saveTopupWithTransaction(
    wallet: Wallet,
    transaction: WalletTransaction,
    paymentOrder: PaymentOrder
  ): Promise<void>;
}
