-- AlterTable
ALTER TABLE "SupportTicket" ADD COLUMN     "reopenCount" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "SupportTicket_status_resolvedAt_idx" ON "SupportTicket"("status", "resolvedAt");
