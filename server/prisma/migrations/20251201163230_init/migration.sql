-- CreateTable
CREATE TABLE "Submission" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "queueId" TEXT NOT NULL,
    "labelingTaskId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "QuestionTemplate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "questionType" TEXT NOT NULL,
    "questionText" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "SubmissionQuestion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "submissionId" TEXT NOT NULL,
    "questionTemplateId" TEXT NOT NULL,
    "rev" INTEGER NOT NULL,
    CONSTRAINT "SubmissionQuestion_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "Submission" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SubmissionQuestion_questionTemplateId_fkey" FOREIGN KEY ("questionTemplateId") REFERENCES "QuestionTemplate" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Answer" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "submissionId" TEXT NOT NULL,
    "questionTemplateId" TEXT NOT NULL,
    "choice" TEXT,
    "reasoning" TEXT,
    "raw" TEXT NOT NULL DEFAULT '{}',
    CONSTRAINT "Answer_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "Submission" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Answer_questionTemplateId_fkey" FOREIGN KEY ("questionTemplateId") REFERENCES "QuestionTemplate" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Judge" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "systemPrompt" TEXT NOT NULL,
    "targetModel" TEXT NOT NULL DEFAULT 'gpt-4o-mini',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "QuestionJudgeAssignment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "queueId" TEXT NOT NULL,
    "questionTemplateId" TEXT NOT NULL,
    "judgeId" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "QuestionJudgeAssignment_questionTemplateId_fkey" FOREIGN KEY ("questionTemplateId") REFERENCES "QuestionTemplate" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "QuestionJudgeAssignment_judgeId_fkey" FOREIGN KEY ("judgeId") REFERENCES "Judge" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Evaluation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "submissionId" TEXT NOT NULL,
    "queueId" TEXT NOT NULL,
    "questionTemplateId" TEXT NOT NULL,
    "judgeId" TEXT NOT NULL,
    "verdict" TEXT NOT NULL,
    "reasoning" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "rawResponse" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Evaluation_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "Submission" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Evaluation_questionTemplateId_fkey" FOREIGN KEY ("questionTemplateId") REFERENCES "QuestionTemplate" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Evaluation_judgeId_fkey" FOREIGN KEY ("judgeId") REFERENCES "Judge" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Submission_queueId_idx" ON "Submission"("queueId");

-- CreateIndex
CREATE INDEX "QuestionTemplate_id_idx" ON "QuestionTemplate"("id");

-- CreateIndex
CREATE INDEX "SubmissionQuestion_submissionId_idx" ON "SubmissionQuestion"("submissionId");

-- CreateIndex
CREATE INDEX "SubmissionQuestion_questionTemplateId_idx" ON "SubmissionQuestion"("questionTemplateId");

-- CreateIndex
CREATE UNIQUE INDEX "SubmissionQuestion_submissionId_questionTemplateId_rev_key" ON "SubmissionQuestion"("submissionId", "questionTemplateId", "rev");

-- CreateIndex
CREATE INDEX "Answer_submissionId_idx" ON "Answer"("submissionId");

-- CreateIndex
CREATE INDEX "Answer_questionTemplateId_idx" ON "Answer"("questionTemplateId");

-- CreateIndex
CREATE INDEX "Judge_active_idx" ON "Judge"("active");

-- CreateIndex
CREATE INDEX "QuestionJudgeAssignment_queueId_questionTemplateId_idx" ON "QuestionJudgeAssignment"("queueId", "questionTemplateId");

-- CreateIndex
CREATE INDEX "QuestionJudgeAssignment_judgeId_idx" ON "QuestionJudgeAssignment"("judgeId");

-- CreateIndex
CREATE UNIQUE INDEX "QuestionJudgeAssignment_queueId_questionTemplateId_judgeId_key" ON "QuestionJudgeAssignment"("queueId", "questionTemplateId", "judgeId");

-- CreateIndex
CREATE INDEX "Evaluation_queueId_idx" ON "Evaluation"("queueId");

-- CreateIndex
CREATE INDEX "Evaluation_judgeId_idx" ON "Evaluation"("judgeId");

-- CreateIndex
CREATE INDEX "Evaluation_questionTemplateId_idx" ON "Evaluation"("questionTemplateId");

-- CreateIndex
CREATE INDEX "Evaluation_verdict_idx" ON "Evaluation"("verdict");

-- CreateIndex
CREATE UNIQUE INDEX "Evaluation_submissionId_questionTemplateId_judgeId_key" ON "Evaluation"("submissionId", "questionTemplateId", "judgeId");
