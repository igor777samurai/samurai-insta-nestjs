-- AlterTable
ALTER TABLE "users" ADD COLUMN     "avatarFileKey" TEXT,
ADD COLUMN     "dateOfBirth" DATE,
ADD COLUMN     "firstName" VARCHAR(50),
ADD COLUMN     "lastName" VARCHAR(50);

-- CreateIndex
CREATE INDEX "users_countryId_idx" ON "users"("countryId");

-- CreateIndex
CREATE INDEX "users_cityId_idx" ON "users"("cityId");
