import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  Plus,
  Search,
  RefreshCw,
  Radio,
  CheckCircle2,
  ChevronRight,
  Layers,
  ScanSearch,
  X,
  SlidersHorizontal,
} from "lucide-react";
import { request } from "./api";
import { statuses, severities } from "../server/domain";
import "./style.css";

const filters = ["All incidents", ...statuses];
const icons = [Layers, ScanSearch, Radio, CheckCircle2];
function age(time) {
  const minutes = Math.floor((Date.now() - Date.parse(time)) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return minutes + "m ago";
  if (minutes < 1440) return Math.floor(minutes / 60) + "h ago";
  return Math.floor(minutes / 1440) + "d ago";
}

function Editor({ item, close, save }) {
  const dialog = React.useRef();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    const body = Object.fromEntries(new FormData(event.currentTarget));
    try {
      if (item) body.version = item.version;
      save(await request(item ? "/" + item._id : "", body));
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="heading"
      onCancel={(e) => (busy ? e.preventDefault() : close())}
    >
      <div className="line">
        <small>
          {item ? item.service + " · " + item.severity : "INCIDENT DESK"}
        </small>
        <button aria-label="Close" disabled={busy} onClick={close}>
          <X />
        </button>
      </div>
      <h2 id="heading">{item?.title || "New incident"}</h2>
      {item && (
        <section>
          {[...item.events].reverse().map((event, i) => (
            <article key={i}>
              <b>
                {event.status} · {event.owner}
              </b>
              <small>{new Date(event.at).toLocaleString()}</small>
              <p>{event.note}</p>
            </article>
          ))}
        </section>
      )}
      <form onSubmit={submit}>
        {!item && (
          <label>
            Incident title
            <input
              required
              minLength="4"
              maxLength="100"
              name="title"
              placeholder="Describe the impact"
            />
          </label>
        )}
        <div className="pair">
          {item ? (
            <label>
              Status
              <select name="status" defaultValue={item.status}>
                {statuses.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          ) : (
            <label>
              Service
              <input name="service" required maxLength="40" />
            </label>
          )}
          <label>
            Owner
            <input
              name="owner"
              required
              maxLength="40"
              defaultValue={item?.owner}
            />
          </label>
        </div>
        {!item && (
          <label>
            Severity
            <select name="severity" defaultValue="Major">
              {severities.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        )}
        <label>
          {item ? "Update note" : "Description"}
          <textarea
            name="note"
            required
            maxLength="600"
            rows="3"
            placeholder={item ? "What changed?" : "What is happening?"}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="actions">
          <button type="button" disabled={busy} onClick={close}>
            Cancel
          </button>
          <button className="primary" disabled={busy}>
            {busy ? "Saving…" : item ? "Save update" : "Create incident"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

function App() {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState(0);
  const [query, setQuery] = useState("");
  const [severity, setSeverity] = useState("");
  const [editing, edit] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  async function refresh() {
    setLoading(true);
    try {
      setItems(await request());
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  function reset() {
    setQuery("");
    setFilter(0);
    setSeverity("");
  }
  function save(record) {
    setItems([record, ...items.filter((i) => i._id !== record._id)]);
    edit(null);
    reset();
  }
  const visible = items.filter(
    (i) =>
      (!filter || i.status === filters[filter]) &&
      (!severity || severity === i.severity) &&
      [i.service, i.title, i.owner].some((v) =>
        v.toLowerCase().includes(query.trim().toLowerCase()),
      ),
  );
  return (
    <>
      <header>
        <div className="wrap line">
          <strong>
            <Activity size={28} />
            Relay
          </strong>
          <span>Operations workspace</span>
        </div>
      </header>
      <main className="wrap">
        <div className="line intro">
          <div>
            <h1>Incident desk</h1>
            <p>Track service issues from first report to resolution.</p>
          </div>
          <button
            disabled={loading}
            className="primary"
            onClick={() => edit({})}
          >
            <Plus />
            New incident
          </button>
        </div>
        <div className="stats">
          {filters.map((s, i) => {
            const Icon = icons[i];
            return (
              <button
                key={s}
                aria-pressed={filter === i}
                onClick={() => setFilter(i)}
              >
                <i className={"tone" + i}>
                  <Icon />
                </i>
                <div>
                  {s}
                  <b>
                    {loading
                      ? "…"
                      : items.filter((row) => !i || row.status === s).length}
                  </b>
                </div>
              </button>
            );
          })}
        </div>
        {error && <p role="alert">{error} Use Refresh to retry.</p>}
        <div className="panel">
          <div className="line toolbar">
            <div className="control">
              <Search />
              <input
                type="search"
                aria-label="Search"
                placeholder="Search incidents, services or owners"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div className="control">
              <SlidersHorizontal />
              <select
                aria-label="Severity filter"
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
              >
                <option value="">All severities</option>
                {severities.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            <button
              title="Refresh"
              aria-label="Refresh"
              disabled={loading}
              onClick={refresh}
            >
              <RefreshCw size={16} />
            </button>
          </div>
          <div className="grid heads">
            <span>Incident / service</span>
            <span>Severity</span>
            <span>Status</span>
            <span>Owner</span>
            <span>Updated</span>
          </div>
          {visible.map((i) => (
            <button
              className="grid row"
              key={i._id}
              disabled={loading}
              onClick={() => edit(i)}
            >
              <div className="title">
                {i.title}
                <small>{i.service}</small>
              </div>
              <span className={"severity " + i.severity}>
                <em>
                  <u />
                  <u />
                  <u />
                </em>
                {i.severity}
              </span>
              <span className={"badge tone" + filters.indexOf(i.status)}>
                {i.status}
              </span>
              <span className="owner">
                <i className={"tone" + (i.owner.charCodeAt(0) % 4)}>
                  {i.owner
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join("")
                    .toUpperCase()}
                </i>
                {i.owner}
              </span>
              <time title={new Date(i.updatedAt).toLocaleString()}>
                {age(i.updatedAt)}
              </time>
              <ChevronRight size={17} />
            </button>
          ))}
          {!visible.length && (
            <div className="empty">
              {loading ? (
                "Loading incidents…"
              ) : error ? (
                "No records available"
              ) : items.length ? (
                <button onClick={reset}>No matches · Clear filters</button>
              ) : (
                "No incidents yet. Create your first report above."
              )}
            </div>
          )}
          <footer>
            Showing {visible.length} of {items.length} incidents
          </footer>
        </div>
      </main>
      {editing && (
        <Editor
          item={editing._id ? editing : null}
          save={save}
          close={() => edit(null)}
        />
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
