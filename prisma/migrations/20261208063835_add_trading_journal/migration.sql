-- CreateEnum
CREATE TYPE "JournalMood" AS ENUM ('DISCIPLINED', 'CONFIDENT', 'NEUTRAL', 'ANXIOUS', 'FOMO', 'GREEDY', 'REVENGE');

-- CreateEnum
CREATE TYPE "JournalTagCategory" AS ENUM ('STRATEGY', 'MISTAKE', 'GENERAL');

-- CreateTable
CREATE TABLE "JournalNote" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tradeDate" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "mood" "JournalMood",
    "rating" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JournalNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JournalTag" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "JournalTagCategory" NOT NULL DEFAULT 'GENERAL',
    "color" TEXT NOT NULL DEFAULT '#10B981',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JournalTag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JournalNoteTrade" (
    "noteId" TEXT NOT NULL,
    "tradeId" TEXT NOT NULL,

    CONSTRAINT "JournalNoteTrade_pkey" PRIMARY KEY ("noteId","tradeId")
);

-- CreateTable
CREATE TABLE "JournalNoteTag" (
    "noteId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,

    CONSTRAINT "JournalNoteTag_pkey" PRIMARY KEY ("noteId","tagId")
);

-- CreateIndex
CREATE INDEX "JournalNote_userId_tradeDate_idx" ON "JournalNote"("userId", "tradeDate" DESC);

-- CreateIndex
CREATE INDEX "JournalNote_userId_createdAt_idx" ON "JournalNote"("userId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "JournalTag_userId_category_idx" ON "JournalTag"("userId", "category");

-- CreateIndex
CREATE UNIQUE INDEX "JournalTag_userId_name_key" ON "JournalTag"("userId", "name");

-- CreateIndex
CREATE INDEX "JournalNoteTrade_tradeId_idx" ON "JournalNoteTrade"("tradeId");

-- CreateIndex
CREATE INDEX "JournalNoteTag_tagId_idx" ON "JournalNoteTag"("tagId");

-- AddForeignKey
ALTER TABLE "JournalNote" ADD CONSTRAINT "JournalNote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalTag" ADD CONSTRAINT "JournalTag_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalNoteTrade" ADD CONSTRAINT "JournalNoteTrade_noteId_fkey" FOREIGN KEY ("noteId") REFERENCES "JournalNote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalNoteTrade" ADD CONSTRAINT "JournalNoteTrade_tradeId_fkey" FOREIGN KEY ("tradeId") REFERENCES "Trade"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalNoteTag" ADD CONSTRAINT "JournalNoteTag_noteId_fkey" FOREIGN KEY ("noteId") REFERENCES "JournalNote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalNoteTag" ADD CONSTRAINT "JournalNoteTag_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "JournalTag"("id") ON DELETE CASCADE ON UPDATE CASCADE;
