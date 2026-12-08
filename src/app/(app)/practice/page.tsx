import * as React from "react";
import type { Metadata } from "next";

import { PageContainer } from "@/components/layout/page-container";
import { PageHeading } from "@/components/layout/page-heading";
import { PracticeView } from "@/features/practice/components/practice-view";
import {
  getPublicDBMSProblems,
  getPublicOOPProblems,
} from "@/features/practice/lib/sheets/server";

export const metadata: Metadata = {
  title: "Practice",
  description:
    "Solve curated problems across data structures, algorithms, databases, and computer systems.",
};

export default function PracticePage() {
  const dbmsProblems = getPublicDBMSProblems();
  const oopProblems = getPublicOOPProblems();

  return (
    <PageContainer>
      <PageHeading
        title="Practice"
        description="Build your problem-solving skills with structured practice."
      />

      <React.Suspense
        fallback={
          <div className="py-8 text-sm text-muted-foreground">
            Loading practice questions...
          </div>
        }
      >
        <PracticeView dbmsProblems={dbmsProblems} oopProblems={oopProblems} />
      </React.Suspense>
    </PageContainer>
  );
}
