import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  History,
  Plus,
  Search,
  ChevronRight,
  RefreshCw,
  ArrowUpDown,
  FlaskConical,
  Repeat2,
  CircleX,
} from "lucide-react";
import { Editor } from "./Editor";
import { request, labels, rate, statuses } from "./data";
import "./style.css";

function Summary({ items }) {
  const runs = items.flatMap((t) => t.runs);
  const groups = Object.keys(labels).map((key) => [
    key,
    runs.filter((r) => r.outcome === key).length,
  ]);
  return (
    <section className="summary">
      <div>
        <span>
          <FlaskConical />
          Tracked tests
        </span>
        <strong>{items.length}</strong>
      </div>
      <div>
        <span>
          <Repeat2 />
          Retry rate
        </span>
        <strong>{rate(runs)}%</strong>
      </div>
      <div>
        <span>
          <CircleX />
          Failed runs
        </span>
        <strong>{groups[2][1]}</strong>
      </div>
      <div className="chart">
        <span>
          Run breakdown <em>{runs.length} total</em>
        </span>
        <div className="bar">
          {groups.map(([k, count]) => (
            <div key={k} className={k} style={{ flex: count }} />
          ))}
        </div>
        <div className="legend">
          {groups.map(([k, count]) => (
            <span key={k}>
              <i className={k} />
              {k === "retried" ? "Retried" : labels[k]} {count}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

function App() {
  const [items, setItems] = useState([]);
  const [history, setHistory] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [editor, setEditor] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [descending, setDescending] = useState(true);
  async function load() {
    setLoading(true);
    setError("");
    try {
      setItems(await request());
    } catch {
      setError("Could not load tests. Check the server and refresh.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  function navigate(view) {
    setHistory(view);
    setFilter("All");
    setQuery("");
  }
  function saved(test) {
    setItems([test, ...items.filter((i) => i._id !== test._id)]);
    setEditor(null);
    navigate(history);
  }
  const filtered = items.filter(
    (t) =>
      (filter === "All" || t.status === filter) &&
      [t.name, t.suite, t.owner]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const rows = history
    ? filtered
        .flatMap((test) => test.runs.map((run) => ({ test, run })))
        .sort((a, b) => Date.parse(b.run.at) - Date.parse(a.run.at))
    : filtered
        .sort((a, b) => (rate(b.runs) - rate(a.runs)) * (descending ? 1 : -1))
        .map((test) => ({ test }));
  return (
    <>
      <header>
        <nav className="wrap">
          <div className="brand">
            <div className="mark">
              <i />
              <i />
              <i />
            </div>
            Retrylog
          </div>
          <button
            className={!history ? "active" : ""}
            onClick={() => navigate(false)}
          >
            <Activity />
            Test monitor
          </button>
          <button
            className={history ? "active" : ""}
            onClick={() => navigate(true)}
          >
            <History />
            Run history
          </button>
          <span className="local">
            <i />
            Local workspace
          </span>
        </nav>
      </header>
      <main className="wrap">
        <div className="between heading">
          <div>
            <h1>{history ? "Run history" : "Test monitor"}</h1>
            <p>
              {history
                ? "Every recorded result, newest first."
                : "Find tests that only pass on a retry."}
            </p>
          </div>
          <button
            className="primary"
            disabled={loading}
            onClick={() => setEditor({})}
          >
            <Plus />
            Add test
          </button>
        </div>
        <Summary items={items} />
        <div className="tools">
          <div className="tabs">
            {["All", ...statuses].map((s) => (
              <button
                key={s}
                className={filter === s ? "chosen" : ""}
                onClick={() => setFilter(s)}
              >
                {s}
              </button>
            ))}
          </div>
          <label className="search">
            <Search />
            <input
              aria-label="Search tests"
              placeholder="Search tests, suites, owners"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <button
            className="light"
            aria-label="Refresh"
            disabled={loading}
            onClick={load}
          >
            <RefreshCw />
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        <section className="list">
          <div className="row headings">
            <span>TEST / SUITE</span>
            {history ? (
              <>
                <span>RUN ID</span>
                <span>RESULT</span>
                <span>LOGGED</span>
              </>
            ) : (
              <>
                <span>LAST 12 RUNS</span>
                <button onClick={() => setDescending(!descending)}>
                  RETRY RATE <ArrowUpDown size={13} />
                </button>
                <span>OWNER</span>
              </>
            )}
            <span>STATUS</span>
          </div>
          {loading ? (
            <p className="empty">Loading…</p>
          ) : (
            rows.map(({ test: t, run }) => (
              <button
                className="row test"
                key={JSON.stringify([t._id, run?.id])}
                onClick={() => setEditor({ item: t })}
              >
                <div className="identity">
                  <b>{t.name}</b>
                  <small>{t.suite}</small>
                </div>
                {history ? (
                  <>
                    <span>#{run.id}</span>
                    <span className="flex">
                      <i className={run.outcome} />
                      {labels[run.outcome]}
                    </span>
                    <span>{new Date(run.at).toLocaleString()}</span>
                  </>
                ) : (
                  <>
                    <div className="ticks">
                      {t.runs.slice(-12).map((r) => (
                        <i
                          key={r.id}
                          className={r.outcome}
                          title={"#" + r.id + " · " + labels[r.outcome]}
                          aria-label={labels[r.outcome]}
                        />
                      ))}
                    </div>
                    <b className="rate">{rate(t.runs)}%</b>
                    <span className="owner">{t.owner || "Unassigned"}</span>
                  </>
                )}
                <span className={"badge " + t.status}>
                  <i />
                  {t.status}
                </span>
                <ChevronRight className="arrow" />
              </button>
            ))
          )}
          {!rows.length && !loading && (
            <p className="empty">
              {items.length
                ? "No matching tests. Try a different filter."
                : "Add a test and its first run to start tracking retries."}
            </p>
          )}
        </section>
        <footer>
          {rows.length} {history ? "runs" : "tests"} · Select a row to log a run
          or update its status.
          <span>Retry rate = passes after retry ÷ all runs</span>
        </footer>
      </main>
      {editor && (
        <Editor {...editor} close={() => setEditor(null)} saved={saved} />
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
