-- CreateEnum
CREATE TYPE "CommunityChannelType" AS ENUM ('PUBLIC', 'ANNOUNCEMENT');

-- CreateEnum
CREATE TYPE "CommunityMessageType" AS ENUM ('TEXT', 'TRADE_IDEA', 'SYSTEM');

-- CreateEnum
CREATE TYPE "CommunityReportReason" AS ENUM ('SPAM', 'ABUSE', 'SCAM_OR_PUMP', 'FINANCIAL_ADVICE_SPAM', 'OTHER');

-- CreateEnum
CREATE TYPE "CommunityReportStatus" AS ENUM ('PENDING', 'REVIEWED', 'DISMISSED');

-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'COMMUNITY_MENTION';

-- CreateTable
CREATE TABLE "CommunityChannel" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "type" "CommunityChannelType" NOT NULL DEFAULT 'PUBLIC',
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "lastMessageAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommunityChannel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommunityMessage" (
    "id" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "parentMessageId" TEXT,
    "type" "CommunityMessageType" NOT NULL DEFAULT 'TEXT',
    "body" TEXT NOT NULL,
    "attachmentUrls" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "mentionedSymbols" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "mentionedUserIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isPinned" BOOLEAN NOT NULL DEFAULT false,
    "editedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "deletedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommunityMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommunityMessageReaction" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "emoji" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommunityMessageReaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommunityChannelReadState" (
    "id" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "lastReadAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastReadMessageId" TEXT,

    CONSTRAINT "CommunityChannelReadState_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommunityUserModeration" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "isMuted" BOOLEAN NOT NULL DEFAULT false,
    "mutedUntil" TIMESTAMP(3),
    "isBanned" BOOLEAN NOT NULL DEFAULT false,
    "reason" TEXT,
    "moderatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommunityUserModeration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommunityMessageReport" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "reason" "CommunityReportReason" NOT NULL,
    "details" TEXT,
    "status" "CommunityReportStatus" NOT NULL DEFAULT 'PENDING',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "resolutionNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommunityMessageReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CommunityChannel_slug_key" ON "CommunityChannel"("slug");

-- CreateIndex
CREATE INDEX "CommunityChannel_isArchived_sortOrder_idx" ON "CommunityChannel"("isArchived", "sortOrder");

-- CreateIndex
CREATE INDEX "CommunityMessage_channelId_createdAt_idx" ON "CommunityMessage"("channelId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "CommunityMessage_senderId_createdAt_idx" ON "CommunityMessage"("senderId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "CommunityMessage_channelId_isPinned_idx" ON "CommunityMessage"("channelId", "isPinned");

-- CreateIndex
CREATE INDEX "CommunityMessageReaction_messageId_idx" ON "CommunityMessageReaction"("messageId");

-- CreateIndex
CREATE UNIQUE INDEX "CommunityMessageReaction_messageId_userId_emoji_key" ON "CommunityMessageReaction"("messageId", "userId", "emoji");

-- CreateIndex
CREATE INDEX "CommunityChannelReadState_userId_idx" ON "CommunityChannelReadState"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "CommunityChannelReadState_channelId_userId_key" ON "CommunityChannelReadState"("channelId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "CommunityUserModeration_userId_key" ON "CommunityUserModeration"("userId");

-- CreateIndex
CREATE INDEX "CommunityMessageReport_status_createdAt_idx" ON "CommunityMessageReport"("status", "createdAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "CommunityMessageReport_messageId_reporterId_key" ON "CommunityMessageReport"("messageId", "reporterId");

-- AddForeignKey
ALTER TABLE "CommunityMessage" ADD CONSTRAINT "CommunityMessage_channelId_fkey" FOREIGN KEY ("channelId") REFERENCES "CommunityChannel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityMessage" ADD CONSTRAINT "CommunityMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityMessage" ADD CONSTRAINT "CommunityMessage_parentMessageId_fkey" FOREIGN KEY ("parentMessageId") REFERENCES "CommunityMessage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityMessageReaction" ADD CONSTRAINT "CommunityMessageReaction_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "CommunityMessage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityMessageReaction" ADD CONSTRAINT "CommunityMessageReaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityChannelReadState" ADD CONSTRAINT "CommunityChannelReadState_channelId_fkey" FOREIGN KEY ("channelId") REFERENCES "CommunityChannel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityChannelReadState" ADD CONSTRAINT "CommunityChannelReadState_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityUserModeration" ADD CONSTRAINT "CommunityUserModeration_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityMessageReport" ADD CONSTRAINT "CommunityMessageReport_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "CommunityMessage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityMessageReport" ADD CONSTRAINT "CommunityMessageReport_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
