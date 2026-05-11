"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

type Question = {
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
};

type Test = {
  id: string;
  level: number;
  title: string;
  description: string | null;
  passingScore: number;
  questions: Question[];
  subjectId: string;
};

type Result = {
  score: number;
  passed: boolean;
  correct: number;
  total: number;
};

export default function VerifierTestPage() {
  const { slug, level } = useParams<{ slug: string; level: string }>();
  const router = useRouter();
  const [test, setTest] = useState<Test | null>(null);
  const [subjectId, setSubjectId] = useState("");
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [showExplanations, setShowExplanations] = useState(false);

  useEffect(() => {
    // Fetch subject to get subjectId, then fetch the test
    fetch(`/api/subjects`)
      .then((r) => r.json())
      .then((subjects: Array<{ id: string; slug: string }>) => {
        const subject = subjects.find((s) => s.slug === slug);
        if (!subject) { setError("Subject not found"); setLoading(false); return; }
        setSubjectId(subject.id);
        return fetch(`/api/subjects/${subject.id}/tests`)
          .then((r) => r.json())
          .then((tests: Test[]) => {
            const t = tests.find((x) => x.level === Number(level));
            if (!t) { setError("Test not found for this level"); setLoading(false); return; }
            setTest(t);
            setAnswers(new Array(t.questions.length).fill(null));
            setLoading(false);
          });
      })
      .catch(() => { setError("Failed to load test"); setLoading(false); });
  }, [slug, level]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (answers.some((a) => a === null)) {
      setError("Please answer all questions before submitting.");
      return;
    }
    setSubmitting(true);
    setError("");
    const res = await fetch(`/api/subjects/${subjectId}/tests/${level}/attempt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Submission failed");
      return;
    }
    const data: Result = await res.json();
    setResult(data);
    setShowExplanations(true);
  }

  if (loading) return <div className="max-w-2xl mx-auto px-4 py-10 text-gray-400">Loading test…</div>;
  if (error && !test) return <div className="max-w-2xl mx-auto px-4 py-10 text-red-600">{error}</div>;
  if (!test) return null;

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <Link href={`/subjects/${slug}`} className="text-sm text-blue-600 hover:underline">
        ← {slug.replace(/-/g, " ")}
      </Link>

      <div className="mt-4 mb-8">
        <div className="text-xs text-blue-600 mb-1 font-medium">Level {test.level} — Verifier Qualification</div>
        <h1 className="text-2xl font-bold text-gray-900">{test.title}</h1>
        {test.description && <p className="text-gray-500 mt-1 text-sm">{test.description}</p>}
        <p className="text-xs text-gray-400 mt-2">
          Pass mark: {test.passingScore}% · {test.questions.length} questions
        </p>
      </div>

      {result && (
        <div className={`rounded-xl p-5 mb-8 ${result.passed ? "bg-green-50 border border-green-200" : "bg-red-50 border border-red-200"}`}>
          <h2 className={`text-lg font-bold mb-1 ${result.passed ? "text-green-800" : "text-red-800"}`}>
            {result.passed ? "🎉 You passed!" : "Not quite — try again in 24 hours"}
          </h2>
          <p className={`text-sm ${result.passed ? "text-green-700" : "text-red-700"}`}>
            Score: {result.score}% ({result.correct}/{result.total} correct)
          </p>
          {result.passed && (
            <p className="text-sm text-green-700 mt-2">
              You are now a level {level} verifier for this subject.{" "}
              <Link href="/verification" className="underline hover:no-underline">
                Go to verification dashboard
              </Link>
            </p>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {test.questions.map((q, qi) => {
          const userAnswer = answers[qi];
          const isCorrect = userAnswer === q.correctIndex;
          return (
            <div key={qi} className={`bg-white border rounded-xl p-5 ${
              showExplanations
                ? isCorrect ? "border-green-300" : "border-red-300"
                : "border-gray-200"
            }`}>
              <p className="font-medium text-gray-900 mb-4">
                <span className="text-gray-400 text-sm mr-2">Q{qi + 1}.</span>
                {q.question}
              </p>
              <div className="space-y-2">
                {q.options.map((opt, oi) => {
                  const isSelected = userAnswer === oi;
                  const isCorrectOpt = oi === q.correctIndex;
                  let cls = "w-full text-left px-4 py-2.5 rounded-lg text-sm border transition-colors ";
                  if (showExplanations) {
                    if (isCorrectOpt) cls += "bg-green-100 border-green-400 text-green-800 font-medium";
                    else if (isSelected && !isCorrectOpt) cls += "bg-red-100 border-red-400 text-red-700";
                    else cls += "border-gray-200 text-gray-600";
                  } else {
                    cls += isSelected
                      ? "bg-blue-100 border-blue-400 text-blue-800"
                      : "border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300";
                  }
                  return (
                    <button
                      key={oi}
                      type="button"
                      disabled={!!result}
                      onClick={() => {
                        const next = [...answers];
                        next[qi] = oi;
                        setAnswers(next);
                      }}
                      className={cls}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {showExplanations && q.explanation && (
                <p className="text-xs text-gray-500 mt-3 bg-gray-50 rounded-lg px-3 py-2">
                  {q.explanation}
                </p>
              )}
            </div>
          );
        })}

        {error && <p className="text-sm text-red-600">{error}</p>}

        {!result && (
          <button
            type="submit"
            disabled={submitting || answers.some((a) => a === null)}
            className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {submitting ? "Submitting…" : `Submit test (${answers.filter((a) => a !== null).length}/${test.questions.length} answered)`}
          </button>
        )}
      </form>
    </div>
  );
}
