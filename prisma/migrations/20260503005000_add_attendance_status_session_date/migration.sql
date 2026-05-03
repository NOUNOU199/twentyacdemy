-- CreateEnum
CREATE TYPE "AttendanceStatus" AS ENUM ('PRESENT', 'ABSENT');

-- AlterTable
ALTER TABLE "SessionAttendance"
ADD COLUMN "sessionDate" DATE,
ADD COLUMN "status" "AttendanceStatus" NOT NULL DEFAULT 'PRESENT';

-- CreateIndex
CREATE UNIQUE INDEX "SessionAttendance_subscriptionId_sessionDate_key"
ON "SessionAttendance"("subscriptionId", "sessionDate");
