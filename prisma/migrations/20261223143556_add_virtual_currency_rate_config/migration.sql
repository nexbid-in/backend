-- CreateTable
CREATE TABLE "VirtualCurrencyConfig" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL DEFAULT 'DEFAULT',
    "rate" DECIMAL(10,2) NOT NULL,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VirtualCurrencyConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VirtualCurrencyRateHistory" (
    "id" TEXT NOT NULL,
    "previousRate" DECIMAL(10,2) NOT NULL,
    "newRate" DECIMAL(10,2) NOT NULL,
    "reason" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VirtualCurrencyRateHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "VirtualCurrencyConfig_key_key" ON "VirtualCurrencyConfig"("key");

-- CreateIndex
CREATE INDEX "VirtualCurrencyRateHistory_createdAt_idx" ON "VirtualCurrencyRateHistory"("createdAt" DESC);

-- AddForeignKey
ALTER TABLE "VirtualCurrencyConfig" ADD CONSTRAINT "VirtualCurrencyConfig_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VirtualCurrencyRateHistory" ADD CONSTRAINT "VirtualCurrencyRateHistory_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
