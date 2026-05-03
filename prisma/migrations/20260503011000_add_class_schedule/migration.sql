-- CreateTable
CREATE TABLE "ClassSchedule" (
    "id" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "dayOfWeek" INTEGER NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "room" TEXT,
    "notes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClassSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ClassSchedule_classId_dayOfWeek_startTime_key"
ON "ClassSchedule"("classId", "dayOfWeek", "startTime");

-- CreateIndex
CREATE INDEX "ClassSchedule_dayOfWeek_startTime_idx"
ON "ClassSchedule"("dayOfWeek", "startTime");

-- CreateIndex
CREATE INDEX "ClassSchedule_classId_idx"
ON "ClassSchedule"("classId");

-- AddForeignKey
ALTER TABLE "ClassSchedule"
ADD CONSTRAINT "ClassSchedule_classId_fkey"
FOREIGN KEY ("classId") REFERENCES "Class"("id") ON DELETE CASCADE ON UPDATE CASCADE;
