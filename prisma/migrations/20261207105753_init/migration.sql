-- CreateEnum
CREATE TYPE "Prio" AS ENUM ('P0', 'P1');

-- CreateEnum
CREATE TYPE "LeadList" AS ENUM ('MM', 'CDO', 'ISABELA', 'CEBU');

-- CreateEnum
CREATE TYPE "Weight" AS ENUM ('LIGHT', 'NORMAL', 'HEAVY');

-- CreateEnum
CREATE TYPE "Channel" AS ENUM ('DIRECT', 'EXTERNAL');

-- CreateTable
CREATE TABLE "Lead" (
    "id" TEXT NOT NULL,
    "list" "LeadList" NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "area" TEXT,
    "industry" TEXT NOT NULL,
    "businessType" TEXT NOT NULL,
    "prio" "Prio" NOT NULL,
    "size" TEXT NOT NULL,
    "basis" TEXT,
    "address" TEXT,
    "mapUrl" TEXT,
    "recorders" INTEGER,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BusinessTypeProfile" (
    "type" TEXT NOT NULL,
    "tasks" TEXT,
    "hoursLow" INTEGER,
    "hoursHigh" INTEGER,
    "shiftRating" TEXT NOT NULL DEFAULT 'Single shift',
    "shiftNote" TEXT NOT NULL DEFAULT 'Normally one daytime shift',
    "weight" "Weight" NOT NULL DEFAULT 'NORMAL',

    CONSTRAINT "BusinessTypeProfile_pkey" PRIMARY KEY ("type")
);

-- CreateTable
CREATE TABLE "TypeRecorderOverride" (
    "key" TEXT NOT NULL,
    "prio" "Prio" NOT NULL,
    "type" TEXT NOT NULL,
    "recorders" INTEGER NOT NULL,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "TypeRecorderOverride_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "ReportNote" (
    "id" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "rank" INTEGER NOT NULL,
    "text" TEXT NOT NULL,

    CONSTRAINT "ReportNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PendingProfile" (
    "profile" TEXT NOT NULL,
    "businessType" TEXT NOT NULL,
    "hoursLow" INTEGER NOT NULL,
    "hoursHigh" INTEGER NOT NULL,
    "shiftRating" TEXT NOT NULL,
    "shiftNote" TEXT NOT NULL,

    CONSTRAINT "PendingProfile_pkey" PRIMARY KEY ("profile")
);

-- CreateTable
CREATE TABLE "PendingOnboarding" (
    "key" TEXT NOT NULL,
    "week" TEXT NOT NULL,
    "checked" BOOLEAN NOT NULL DEFAULT false,
    "sdr" TEXT NOT NULL,
    "industry" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "location" TEXT,
    "target" INTEGER,
    "granted" INTEGER,
    "dateText" TEXT,
    "workStatus" TEXT,
    "sr" TEXT,
    "remarks" TEXT,
    "prRating" TEXT,
    "status" TEXT,
    "prio" TEXT,
    "profile" TEXT,
    "note" TEXT,
    "recorders" INTEGER,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "PendingOnboarding_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "BusinessTypeStatus" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sub" TEXT NOT NULL,
    "desc" TEXT NOT NULL,
    "groups" JSONB NOT NULL,
    "rank" INTEGER NOT NULL,

    CONSTRAINT "BusinessTypeStatus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UtilizationSnapshot" (
    "id" TEXT NOT NULL,
    "readAt" TIMESTAMPTZ(3) NOT NULL,
    "periodLabel" TEXT NOT NULL,
    "note" TEXT,
    "sourceUrl" TEXT,

    CONSTRAINT "UtilizationSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UtilizationWeek" (
    "id" TEXT NOT NULL,
    "snapshotId" TEXT NOT NULL,
    "channel" "Channel" NOT NULL,
    "label" TEXT NOT NULL,
    "ordinal" INTEGER NOT NULL,
    "partial" BOOLEAN NOT NULL DEFAULT false,
    "hoursPerDevicePerDay" DECIMAL(6,2) NOT NULL,
    "devicesDeployed" DECIMAL(10,2),
    "activeDevices" DECIMAL(10,2),
    "uniqueDevices" INTEGER,

    CONSTRAINT "UtilizationWeek_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UtilizationRow" (
    "id" TEXT NOT NULL,
    "snapshotId" TEXT NOT NULL,
    "channel" "Channel" NOT NULL DEFAULT 'DIRECT',
    "name" TEXT NOT NULL,
    "rank" INTEGER NOT NULL,
    "isTotal" BOOLEAN NOT NULL DEFAULT false,
    "activeDevices" INTEGER NOT NULL,
    "inactiveDevices" INTEGER NOT NULL,
    "overallRate" DECIMAL(6,2) NOT NULL,
    "overallActive" DECIMAL(10,2),
    "overallUnique" INTEGER,
    "overallSdFull" DECIMAL(10,2),
    "overallSdEmpty" DECIMAL(10,2),

    CONSTRAINT "UtilizationRow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UtilizationRowWeek" (
    "id" TEXT NOT NULL,
    "rowId" TEXT NOT NULL,
    "ordinal" INTEGER NOT NULL,
    "rate" DECIMAL(6,2),
    "devicesDeployed" DECIMAL(10,2),
    "activeDevices" DECIMAL(10,2),
    "uniqueDevices" INTEGER,
    "sdFull" DECIMAL(10,2),
    "sdEmpty" DECIMAL(10,2),

    CONSTRAINT "UtilizationRowWeek_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UtilizationMetric" (
    "id" TEXT NOT NULL,
    "snapshotId" TEXT NOT NULL,
    "tab" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "numeric" DECIMAL(12,2),
    "unit" TEXT,
    "rank" INTEGER NOT NULL,

    CONSTRAINT "UtilizationMetric_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UtilizationTab" (
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "standfirst" TEXT,
    "sourceHash" TEXT,
    "rank" INTEGER NOT NULL,

    CONSTRAINT "UtilizationTab_pkey" PRIMARY KEY ("slug")
);

-- CreateIndex
CREATE INDEX "Lead_list_prio_idx" ON "Lead"("list", "prio");

-- CreateIndex
CREATE INDEX "Lead_industry_idx" ON "Lead"("industry");

-- CreateIndex
CREATE INDEX "Lead_city_idx" ON "Lead"("city");

-- CreateIndex
CREATE UNIQUE INDEX "Lead_list_name_city_key" ON "Lead"("list", "name", "city");

-- CreateIndex
CREATE INDEX "ReportNote_scope_idx" ON "ReportNote"("scope");

-- CreateIndex
CREATE UNIQUE INDEX "ReportNote_scope_rank_key" ON "ReportNote"("scope", "rank");

-- CreateIndex
CREATE INDEX "PendingOnboarding_week_idx" ON "PendingOnboarding"("week");

-- CreateIndex
CREATE INDEX "PendingOnboarding_sdr_idx" ON "PendingOnboarding"("sdr");

-- CreateIndex
CREATE INDEX "BusinessTypeStatus_rank_idx" ON "BusinessTypeStatus"("rank");

-- CreateIndex
CREATE UNIQUE INDEX "BusinessTypeStatus_key_sub_key" ON "BusinessTypeStatus"("key", "sub");

-- CreateIndex
CREATE INDEX "UtilizationSnapshot_readAt_idx" ON "UtilizationSnapshot"("readAt");

-- CreateIndex
CREATE INDEX "UtilizationWeek_snapshotId_channel_idx" ON "UtilizationWeek"("snapshotId", "channel");

-- CreateIndex
CREATE UNIQUE INDEX "UtilizationWeek_snapshotId_channel_ordinal_key" ON "UtilizationWeek"("snapshotId", "channel", "ordinal");

-- CreateIndex
CREATE INDEX "UtilizationRow_snapshotId_channel_rank_idx" ON "UtilizationRow"("snapshotId", "channel", "rank");

-- CreateIndex
CREATE UNIQUE INDEX "UtilizationRow_snapshotId_channel_name_key" ON "UtilizationRow"("snapshotId", "channel", "name");

-- CreateIndex
CREATE UNIQUE INDEX "UtilizationRowWeek_rowId_ordinal_key" ON "UtilizationRowWeek"("rowId", "ordinal");

-- CreateIndex
CREATE INDEX "UtilizationMetric_snapshotId_tab_idx" ON "UtilizationMetric"("snapshotId", "tab");

-- CreateIndex
CREATE UNIQUE INDEX "UtilizationMetric_snapshotId_tab_key_key" ON "UtilizationMetric"("snapshotId", "tab", "key");

-- AddForeignKey
ALTER TABLE "UtilizationWeek" ADD CONSTRAINT "UtilizationWeek_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "UtilizationSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UtilizationRow" ADD CONSTRAINT "UtilizationRow_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "UtilizationSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UtilizationRowWeek" ADD CONSTRAINT "UtilizationRowWeek_rowId_fkey" FOREIGN KEY ("rowId") REFERENCES "UtilizationRow"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UtilizationMetric" ADD CONSTRAINT "UtilizationMetric_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "UtilizationSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;
