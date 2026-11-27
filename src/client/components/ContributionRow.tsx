import { useState } from "react";
import { Temporal } from "@js-temporal/polyfill";
import type { Contribution } from "../../storage/types";

interface Props {
  contribution: Contribution;
  onSave: (
    id: string,
    amount: number,
    date: string,
    note?: string,
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

function fmt(n: number): string {
  return n.toLocaleString("en-CA", {
    style: "currency",
    currency: "CAD",
    maximumFractionDigits: 0,
  });
}

function formatDate(iso: string): string {
  return Temporal.PlainDate.from(iso).toLocaleString("en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

const rowStyle: React.CSSProperties = {
  padding: "12px 14px",
  background: "#0f0f1a",
  borderRadius: 8,
};

const inputStyle: React.CSSProperties = {
  background: "#1a1a2e",
  border: "1px solid #2d3436",
  borderRadius: 6,
  padding: "8px 10px",
  color: "#eee",
  fontSize: "0.9rem",
  width: "100%",
  outline: "none",
};

const ghostButton: React.CSSProperties = {
  background: "transparent",
  color: "#888",
  border: "1px solid #2d3436",
  borderRadius: 6,
  padding: "6px 12px",
  fontSize: "0.8rem",
  cursor: "pointer",
};

export function ContributionRow({ contribution: c, onSave, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  function startEdit() {
    setAmount(String(c.amount));
    setDate(c.contributed_at);
    setNote(c.note ?? "");
    setError(null);
    setConfirmingDelete(false);
    setEditing(true);
  }

  async function handleDelete() {
    if (!confirmingDelete) {
      setConfirmingDelete(true);
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onDelete(c.id);
    } catch {
      setError("Failed to delete. Try again.");
      setSaving(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const parsed = Number.parseFloat(amount.replace(/,/g, ""));
    if (!parsed || parsed <= 0) {
      setError("Enter a valid amount");
      return;
    }
    if (!date) {
      setError("Date is required");
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onSave(c.id, parsed, date, note.trim() || undefined);
      setEditing(false);
    } catch {
      setError("Failed to save. Try again.");
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <form
        onSubmit={handleSave}
        style={{ ...rowStyle, border: "1px solid #6c5ce7" }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: 10,
            marginBottom: 10,
          }}
        >
          <input
            type="number"
            min="0.01"
            step="0.01"
            aria-label="Amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            style={inputStyle}
            required
          />
          <input
            type="date"
            aria-label="Date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            style={inputStyle}
            required
          />
          <input
            type="text"
            aria-label="Note"
            placeholder="Note (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            style={inputStyle}
          />
        </div>
        {error && (
          <div
            style={{ color: "#e17055", fontSize: "0.85rem", marginBottom: 10 }}
          >
            {error}
          </div>
        )}
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            onClick={handleDelete}
            disabled={saving}
            style={{
              ...ghostButton,
              marginRight: "auto",
              color: confirmingDelete ? "#fff" : "#e17055",
              background: confirmingDelete ? "#d63031" : "transparent",
              borderColor: confirmingDelete ? "#d63031" : "#e1705555",
            }}
          >
            {confirmingDelete ? "Confirm delete" : "Delete"}
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(false);
              setConfirmingDelete(false);
            }}
            disabled={saving}
            style={ghostButton}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            style={{
              ...ghostButton,
              background: "linear-gradient(135deg, #6c5ce7, #a29bfe)",
              color: "#fff",
              border: "none",
              fontWeight: 600,
              cursor: saving ? "not-allowed" : "pointer",
              opacity: saving ? 0.7 : 1,
            }}
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    );
  }

  return (
    <div
      style={{
        ...rowStyle,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 8,
      }}
    >
      <div>
        <span style={{ fontWeight: 600, color: "#00b894", fontSize: "1rem" }}>
          {fmt(c.amount)}
        </span>
        {c.note && (
          <span style={{ color: "#888", fontSize: "0.85rem", marginLeft: 10 }}>
            {c.note}
          </span>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <span style={{ color: "#666", fontSize: "0.85rem" }}>
          {formatDate(c.contributed_at)}
        </span>
        <button type="button" onClick={startEdit} style={ghostButton}>
          Edit
        </button>
      </div>
    </div>
  );
}
