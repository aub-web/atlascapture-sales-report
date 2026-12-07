-- CreateTable
CREATE TABLE "UtilizationSdr" (
    "id" TEXT NOT NULL,
    "snapshotId" TEXT NOT NULL,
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

    CONSTRAINT "UtilizationSdr_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UtilizationSdrWeek" (
    "id" TEXT NOT NULL,
    "sdrId" TEXT NOT NULL,
    "ordinal" INTEGER NOT NULL,
    "rate" DECIMAL(6,2),
    "devicesDeployed" DECIMAL(10,2),
    "activeDevices" DECIMAL(10,2),
    "uniqueDevices" INTEGER,
    "sdFull" DECIMAL(10,2),
    "sdEmpty" DECIMAL(10,2),

    CONSTRAINT "UtilizationSdrWeek_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UtilizationSdr_snapshotId_rank_idx" ON "UtilizationSdr"("snapshotId", "rank");

-- CreateIndex
CREATE UNIQUE INDEX "UtilizationSdr_snapshotId_name_key" ON "UtilizationSdr"("snapshotId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "UtilizationSdrWeek_sdrId_ordinal_key" ON "UtilizationSdrWeek"("sdrId", "ordinal");

-- AddForeignKey
ALTER TABLE "UtilizationSdr" ADD CONSTRAINT "UtilizationSdr_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "UtilizationSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UtilizationSdrWeek" ADD CONSTRAINT "UtilizationSdrWeek_sdrId_fkey" FOREIGN KEY ("sdrId") REFERENCES "UtilizationSdr"("id") ON DELETE CASCADE ON UPDATE CASCADE;
