-- CreateTable
CREATE TABLE "CommunityChannelMember" (
    "id" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommunityChannelMember_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CommunityChannelMember_userId_idx" ON "CommunityChannelMember"("userId");

-- CreateIndex
CREATE INDEX "CommunityChannelMember_channelId_idx" ON "CommunityChannelMember"("channelId");

-- CreateIndex
CREATE UNIQUE INDEX "CommunityChannelMember_channelId_userId_key" ON "CommunityChannelMember"("channelId", "userId");

-- AddForeignKey
ALTER TABLE "CommunityChannelMember" ADD CONSTRAINT "CommunityChannelMember_channelId_fkey" FOREIGN KEY ("channelId") REFERENCES "CommunityChannel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityChannelMember" ADD CONSTRAINT "CommunityChannelMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
