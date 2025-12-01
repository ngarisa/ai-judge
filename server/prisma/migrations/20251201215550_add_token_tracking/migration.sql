-- AlterTable
ALTER TABLE "Evaluation" ADD COLUMN "completionTokens" INTEGER;
ALTER TABLE "Evaluation" ADD COLUMN "cost" REAL;
ALTER TABLE "Evaluation" ADD COLUMN "promptTokens" INTEGER;
ALTER TABLE "Evaluation" ADD COLUMN "totalTokens" INTEGER;

-- CreateIndex
CREATE INDEX "Evaluation_createdAt_idx" ON "Evaluation"("createdAt");
