-- CreateTable
CREATE TABLE "ContextKey" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContextKey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContextValue" (
    "id" TEXT NOT NULL,
    "contextKeyId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContextValue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GuideContextKey" (
    "id" TEXT NOT NULL,
    "guideId" TEXT NOT NULL,
    "contextKeyId" TEXT NOT NULL,
    "defaultValueId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GuideContextKey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GuideContextDefaultVote" (
    "id" TEXT NOT NULL,
    "guideContextKeyId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "contextValueId" TEXT NOT NULL,
    "votedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GuideContextDefaultVote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Block" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "status" "GuideStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Block_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BlockVariant" (
    "id" TEXT NOT NULL,
    "blockId" TEXT NOT NULL,
    "contextSpec" JSONB,
    "body" TEXT NOT NULL,
    "voteCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BlockVariant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BlockVariantVote" (
    "id" TEXT NOT NULL,
    "blockId" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "contextSpec" JSONB,
    "votedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BlockVariantVote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GuideBlock" (
    "id" TEXT NOT NULL,
    "guideId" TEXT NOT NULL,
    "blockId" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GuideBlock_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ContextKey_slug_key" ON "ContextKey"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "ContextValue_contextKeyId_slug_key" ON "ContextValue"("contextKeyId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "GuideContextKey_guideId_contextKeyId_key" ON "GuideContextKey"("guideId", "contextKeyId");

-- CreateIndex
CREATE UNIQUE INDEX "GuideContextDefaultVote_guideContextKeyId_userId_key" ON "GuideContextDefaultVote"("guideContextKeyId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "Block_slug_key" ON "Block"("slug");

-- CreateIndex
CREATE INDEX "BlockVariantVote_blockId_userId_idx" ON "BlockVariantVote"("blockId", "userId");

-- CreateIndex (manual: NULLS NOT DISTINCT so null contextSpec participates in uniqueness)
CREATE UNIQUE INDEX "BlockVariantVote_blockId_userId_contextSpec_key"
  ON "BlockVariantVote"("blockId", "userId", "contextSpec")
  NULLS NOT DISTINCT;

-- CreateIndex
CREATE INDEX "GuideBlock_guideId_order_idx" ON "GuideBlock"("guideId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "GuideBlock_guideId_blockId_key" ON "GuideBlock"("guideId", "blockId");

-- AddForeignKey
ALTER TABLE "ContextValue" ADD CONSTRAINT "ContextValue_contextKeyId_fkey" FOREIGN KEY ("contextKeyId") REFERENCES "ContextKey"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuideContextKey" ADD CONSTRAINT "GuideContextKey_guideId_fkey" FOREIGN KEY ("guideId") REFERENCES "Guide"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuideContextKey" ADD CONSTRAINT "GuideContextKey_contextKeyId_fkey" FOREIGN KEY ("contextKeyId") REFERENCES "ContextKey"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuideContextKey" ADD CONSTRAINT "GuideContextKey_defaultValueId_fkey" FOREIGN KEY ("defaultValueId") REFERENCES "ContextValue"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuideContextDefaultVote" ADD CONSTRAINT "GuideContextDefaultVote_guideContextKeyId_fkey" FOREIGN KEY ("guideContextKeyId") REFERENCES "GuideContextKey"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuideContextDefaultVote" ADD CONSTRAINT "GuideContextDefaultVote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuideContextDefaultVote" ADD CONSTRAINT "GuideContextDefaultVote_contextValueId_fkey" FOREIGN KEY ("contextValueId") REFERENCES "ContextValue"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Block" ADD CONSTRAINT "Block_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlockVariant" ADD CONSTRAINT "BlockVariant_blockId_fkey" FOREIGN KEY ("blockId") REFERENCES "Block"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlockVariantVote" ADD CONSTRAINT "BlockVariantVote_blockId_fkey" FOREIGN KEY ("blockId") REFERENCES "Block"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlockVariantVote" ADD CONSTRAINT "BlockVariantVote_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "BlockVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlockVariantVote" ADD CONSTRAINT "BlockVariantVote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuideBlock" ADD CONSTRAINT "GuideBlock_guideId_fkey" FOREIGN KEY ("guideId") REFERENCES "Guide"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuideBlock" ADD CONSTRAINT "GuideBlock_blockId_fkey" FOREIGN KEY ("blockId") REFERENCES "Block"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
