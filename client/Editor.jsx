import React, { useRef, useEffect, useState } from "react";
import { X, Plus, ChevronLeft } from "lucide-react";
import { request, labels, statuses } from "./data";
export function Editor({ item, close, saved }) {
  const ref = useRef(null);
  const [adding, setAdding] = useState(!item);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    ref.current.showModal();
  }, []);
  async function submit(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    try {
      if (item) body.version = item.__v;
      const path = item ? "/" + item._id + (adding ? "/runs" : "") : "";
      saved(await request(path, adding ? "POST" : "PATCH", body));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        if (busy) e.preventDefault();
        else close();
      }}
      aria-labelledby="title"
    >
      <div className="between">
        <small>{item ? item.suite : "NEW TEST"}</small>
        <button aria-label="Close" disabled={busy} onClick={close}>
          <X size={20} />
        </button>
      </div>
      <h2 id="title">{item ? item.name : "Track a test"}</h2>
      <form key={String(adding)} onSubmit={submit}>
        {adding ? (
          <>
            {!item && (
              <>
                <label>
                  Suite
                  <input
                    name="suite"
                    placeholder="Checkout"
                    maxLength={48}
                    required
                  />
                </label>
                <label>
                  Test name
                  <input
                    name="name"
                    placeholder="Applies coupon before payment"
                    required
                    maxLength={100}
                  />
                </label>
              </>
            )}
            <label>
              Run ID
              <input
                name="id"
                placeholder="e.g. 3853"
                maxLength={48}
                required
              />
            </label>
            <label>
              Result
              <select name="outcome" defaultValue="retried">
                {Object.entries(labels).map(([key, value]) => (
                  <option key={key} value={key}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
            {item?.status === "Resolved" && (
              <p>A retry or failure will reopen this test.</p>
            )}
          </>
        ) : (
          <>
            <button
              disabled={busy}
              type="button"
              className="light"
              onClick={() => {
                setAdding(true);
                setError("");
              }}
            >
              <Plus size={16} />
              Log run
            </button>
            <div className="pair">
              <label>
                Status
                <select name="status" defaultValue={item.status}>
                  {statuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Owner
                <input
                  name="owner"
                  defaultValue={item.owner}
                  maxLength={40}
                  placeholder="Unassigned"
                />
              </label>
            </div>
            <label>
              Investigation notes
              <textarea
                name="note"
                defaultValue={item.note}
                maxLength={500}
                rows="3"
              />
            </label>
            <b>Run history ({item.runs.length})</b>
            <div className="scroll">
              {[...item.runs].reverse().map((r) => (
                <div key={r.id} className="between entry">
                  <span>#{r.id}</span>
                  <span className="flex">
                    <i className={r.outcome} />
                    {labels[r.outcome]}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="between">
          {item && adding ? (
            <button
              disabled={busy}
              type="button"
              onClick={() => {
                setAdding(false);
                setError("");
              }}
            >
              <ChevronLeft size={16} />
              Back
            </button>
          ) : (
            <button
              disabled={busy}
              type="button"
              disabled={busy}
              onClick={close}
            >
              Cancel
            </button>
          )}
          <button className="primary" disabled={busy}>
            {busy
              ? "Saving…"
              : adding
                ? item
                  ? "Save run"
                  : "Add test"
                : "Save changes"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
