/*
  Warnings:

  - The values [TRADE_IDEA] on the enum `CommunityMessageType` will be removed. If these variants are still used in the database, this will fail.
  - The values [COMMUNITY_MENTION] on the enum `NotificationType` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `mentionedSymbols` on the `CommunityMessage` table. All the data in the column will be lost.
  - You are about to drop the column `mentionedUserIds` on the `CommunityMessage` table. All the data in the column will be lost.

*/
-- Clean up existing rows referencing removed enum values or channels before altering enums
UPDATE "public"."CommunityMessage"
SET "type" = 'TEXT'
WHERE "type"::text = 'TRADE_IDEA';

DELETE FROM "public"."Notification"
WHERE "type"::text = 'COMMUNITY_MENTION';

DELETE FROM "public"."CommunityChannel"
WHERE "slug" = 'trade-ideas';

-- AlterEnum
CREATE TYPE "CommunityMessageType_new" AS ENUM ('TEXT', 'SYSTEM');
ALTER TABLE "public"."CommunityMessage" ALTER COLUMN "type" DROP DEFAULT;
ALTER TABLE "public"."CommunityMessage" ALTER COLUMN "type" TYPE "CommunityMessageType_new" USING ("type"::text::"CommunityMessageType_new");
ALTER TYPE "CommunityMessageType" RENAME TO "CommunityMessageType_old";
ALTER TYPE "CommunityMessageType_new" RENAME TO "CommunityMessageType";
DROP TYPE "public"."CommunityMessageType_old";
ALTER TABLE "public"."CommunityMessage" ALTER COLUMN "type" SET DEFAULT 'TEXT';

-- AlterEnum
CREATE TYPE "NotificationType_new" AS ENUM ('ORDER_EXECUTED', 'ORDER_REJECTED', 'ORDER_CANCELLED', 'AMO_DISPATCHED', 'AUTO_SQUARE_OFF', 'EOD_ORDER_EXPIRED', 'PAYMENT_SUCCESS', 'PAYMENT_FAILED', 'WALLET_STATUS_CHANGED', 'ACCOUNT_STATUS_CHANGED', 'INSTRUMENT_LISTED', 'INSTRUMENT_STATUS_CHANGED', 'SYSTEM_ANNOUNCEMENT', 'TICKET_CREATED', 'TICKET_REPLIED', 'TICKET_STATUS_CHANGED');
ALTER TABLE "public"."Notification" ALTER COLUMN "type" TYPE "NotificationType_new" USING ("type"::text::"NotificationType_new");
ALTER TYPE "NotificationType" RENAME TO "NotificationType_old";
ALTER TYPE "NotificationType_new" RENAME TO "NotificationType";
DROP TYPE "public"."NotificationType_old";

-- AlterTable
ALTER TABLE "public"."CommunityMessage" DROP COLUMN "mentionedSymbols",
DROP COLUMN "mentionedUserIds";
