"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export type Faq = {
  id: number;
  question: string;
  answer: string;
  category: string | null;
  order_index: number | null;
  is_published: number | null;
};

export function FaqManager({ initialFaqs }: { initialFaqs: Faq[] }) {
  const router = useRouter();
  const [faqs] = useState<Faq[]>(initialFaqs);
  const [editing, setEditing] = useState<Faq | null>(null);
  const [form, setForm] = useState({ question: "", answer: "", category: "", order_index: 0 });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function startEdit(f: Faq) {
    setEditing(f);
    setForm({
      question: f.question,
      answer: f.answer,
      category: f.category || "",
      order_index: f.order_index ?? 0,
    });
    setError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const url = editing ? `/api/admin/faqs?id=${editing.id}` : "/api/admin/faqs";
    const res = await fetch(url, {
      method: editing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, is_published: 1 }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not save FAQ");
      setLoading(false);
      return;
    }
    setEditing(null);
    router.refresh();
  }

  async function handleDelete(f: Faq) {
    if (!window.confirm(`Delete "${f.question}"?`)) return;
    await fetch(`/api/admin/faqs?id=${f.id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Question</th>
              <th>Category</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {faqs.map((f) => (
              <tr key={f.id}>
                <td className="text-muted">{f.order_index ?? f.id}</td>
                <td className="max-w-96">
                  <p className="truncate font-medium text-ink">{f.question}</p>
                  <p className="truncate text-xs text-muted">{f.answer.slice(0, 80)}…</p>
                </td>
                <td className="text-muted">{f.category || "General"}</td>
                <td>
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => startEdit(f)}
                      className="rounded-lg px-2.5 py-1 text-xs font-medium text-deep hover:bg-mist"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(f)}
                      className="rounded-lg px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form onSubmit={handleSubmit} className="card h-fit p-5">
        <h2 className="mb-4 text-base font-semibold text-ink">
          {editing ? "Edit FAQ" : "Add FAQ"}
        </h2>
        <div className="mb-4">
          <label className="label">Question</label>
          <input
            className="input"
            value={form.question}
            onChange={(e) => setForm({ ...form, question: e.target.value })}
            required
          />
        </div>
        <div className="mb-4">
          <label className="label">Answer</label>
          <textarea
            className="textarea"
            value={form.answer}
            onChange={(e) => setForm({ ...form, answer: e.target.value })}
            required
          />
        </div>
        <div className="mb-4">
          <label className="label">Category</label>
          <input
            className="input"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            placeholder="General"
          />
        </div>
        <div className="mb-4">
          <label className="label">Order</label>
          <input
            type="number"
            className="input"
            value={form.order_index}
            onChange={(e) => setForm({ ...form, order_index: Number(e.target.value) })}
          />
        </div>
        {error && (
          <p className="mb-4 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-600">
            {error}
          </p>
        )}
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="btn-primary flex-1 disabled:opacity-60"
          >
            {loading ? "Saving…" : editing ? "Save" : "Add FAQ"}
          </button>
          {editing && (
            <button type="button" onClick={() => setEditing(null)} className="btn-outline">
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
