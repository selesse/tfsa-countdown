import confetti from "canvas-confetti";
import { useEffect, useRef, useState } from "react";
import { ContributionRow } from "./components/ContributionRow";
import { LogPayment } from "./components/LogPayment";
import { ProgressSummary } from "./components/ProgressSummary";
import { YearGrid } from "./components/YearGrid";
import type { StorageAdapter, Summary, Contribution } from "../storage/types";

export function App({ storage }: { storage: StorageAdapter }) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [milestone, setMilestone] = useState<string | null>(null);
  const prevDoneYears = useRef<Set<number>>(new Set());
  const milestoneTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function fetchAll() {
    const [summaryData, contribData] = await Promise.all([
      storage.getSummary(),
      storage.getContributions(),
    ]);
    setSummary(summaryData);
    setContributions(contribData);
    prevDoneYears.current = new Set(
      summaryData.yearStatus.filter((y) => y.status === "done").map((y) => y.year),
    );
  }

  useEffect(() => {
    fetchAll();
  }, []);

  async function handlePayment(amount: number, date: string, note?: string) {
    await applySummary(await storage.addContribution(amount, date, note));
  }

  async function handleEdit(id: string, amount: number, date: string, note?: string) {
    await applySummary(await storage.updateContribution(id, amount, date, note));
  }

  async function handleDelete(id: string) {
    await applySummary(await storage.deleteContribution(id));
  }

  async function applySummary(newSummary: Summary) {
    const newDoneYears = newSummary.yearStatus
      .filter((y) => y.status === "done")
      .map((y) => y.year);

    const justCompleted = newDoneYears.filter(
      (y) => !prevDoneYears.current.has(y),
    );

    if (justCompleted.length > 0) {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.4 },
        colors: ["#00b894", "#00cec9", "#a29bfe", "#fdcb6e"],
      });

      const yearsLeft =
        newSummary.yearStatus.filter((y) => y.status !== "done").length;
      const yearLabel =
        justCompleted.length === 1
          ? `${justCompleted[0]} filled!`
          : `${justCompleted.map(String).join(", ")} filled!`;

      const msg =
        yearsLeft === 0
          ? `${yearLabel} TFSA fully maxed out! 🎉`
          : `${yearLabel} ${yearsLeft} more year${yearsLeft !== 1 ? "s" : ""} to go!`;

      setMilestone(msg);
      if (milestoneTimer.current) clearTimeout(milestoneTimer.current);
      milestoneTimer.current = setTimeout(() => setMilestone(null), 5000);
    }

    setSummary(newSummary);
    prevDoneYears.current = new Set(newDoneYears);

    const contribData = await storage.getContributions();
    setContributions(contribData);
  }

  if (!summary) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", color: "#888" }}>
        Loading...
      </div>
    );
  }

  const doneCount = summary.yearStatus.filter((y) => y.status === "done").length;

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: "24px 16px" }}>
      {/* Milestone notification */}
      {milestone && (
        <div style={{
          background: "linear-gradient(135deg, #00b894, #00cec9)",
          color: "#fff",
          borderRadius: 12,
          padding: "14px 20px",
          marginBottom: 20,
          fontSize: "1rem",
          fontWeight: 600,
          textAlign: "center",
          animation: "fadeIn 0.3s ease",
        }}>
          {milestone}
        </div>
      )}

      <ProgressSummary
        totalContributed={summary.totalContributed}
        totalRoom={summary.totalRoom}
        doneCount={doneCount}
        totalYears={summary.yearStatus.length}
      />

      <YearGrid yearStatus={summary.yearStatus} />

      <LogPayment onPayment={handlePayment} />

      {/* Contribution history */}
      {contributions.length > 0 && (
        <div style={{
          background: "#1a1a2e",
          borderRadius: 16,
          padding: "24px 28px",
        }}>
          <h2 style={{ fontSize: "1.1rem", marginBottom: 16, color: "#eee" }}>
            Contribution History
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {contributions.map((c) => (
              <ContributionRow
                key={c.id}
                contribution={c}
                onSave={handleEdit}
                onDelete={handleDelete}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
