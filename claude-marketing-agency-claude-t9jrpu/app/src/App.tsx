import { useEffect, useMemo, useState } from "react";
import {
  api,
  auth,
  getStoredToken,
  setAuthToken,
} from "./api";
import type { AuthUser } from "./api";
import type { Client, Role } from "./types";
import { useTheme } from "./lib/useTheme";
import { Connect } from "./components/Connect";
import { Sidebar } from "./components/Sidebar";
import { ClientPanel } from "./components/ClientPanel";
import { ThemeToggle } from "./components/ThemeToggle";
import styles from "./App.module.css";

export default function App() {
  const { theme, cycle } = useTheme();

  const [connected, setConnected] = useState(false);
  const [booting, setBooting] = useState(true);
  const [roles, setRoles] = useState<Role[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [account, setAccount] = useState<AuthUser | null>(null);

  // Attempt to reconnect on first load. Priority:
  //   1. A `#token=<jwt>` handoff from the marketing site (adopt + persist).
  //   2. A previously stored token from localStorage.
  useEffect(() => {
    let alive = true;
    (async () => {
      const handoff = takeHashToken();
      const token = handoff || getStoredToken();
      if (token) {
        setAuthToken(token); // persists to localStorage
        try {
          const [r, c] = await Promise.all([api.roles(), api.clients()]);
          if (alive) {
            setRoles(r);
            setClients(c);
            setConnected(true);
            void loadAccount();
          }
        } catch {
          // Token invalid/expired or API unreachable — show Connect.
          setAuthToken("");
        }
      }
      if (alive) setBooting(false);
    })();
    return () => {
      alive = false;
    };
  }, []);

  // Best-effort "who am I". Customer JWTs resolve; admin tokens 401 — ignore.
  async function loadAccount() {
    try {
      const me = await auth.me();
      setAccount(me.user);
    } catch {
      setAccount(null);
    }
  }

  // Validate + connect. Throws so the Connect screen can show the error.
  async function connect(token: string) {
    setAuthToken(token);
    const r = await api.roles(); // validation call
    const c = await api.clients();
    setRoles(r);
    setClients(c);
    setConnected(true);
    void loadAccount();
  }

  function disconnect() {
    setAuthToken("");
    setConnected(false);
    setSelectedId(null);
    setClients([]);
    setRoles([]);
    setAccount(null);
  }

  function handleCreated(client: Client) {
    setClients((prev) => [...prev, client]);
    setSelectedId(client.id);
  }

  function handleUpdated(client: Client) {
    setClients((prev) => prev.map((c) => (c.id === client.id ? client : c)));
  }

  const selected = useMemo(
    () => clients.find((c) => c.id === selectedId) ?? null,
    [clients, selectedId],
  );

  if (booting) {
    return <div className={styles.booting}>Connecting…</div>;
  }

  if (!connected) {
    return (
      <Connect
        initialToken={getStoredToken()}
        onConnect={connect}
        theme={theme}
        onCycleTheme={cycle}
      />
    );
  }

  return (
    <div className={styles.shell}>
      <header className={styles.topbar}>
        <div className={styles.brand}>
          <span className={styles.brandMark}>◇ Autopilot</span>
          <span className={styles.brandName}>Marketing Flight Deck</span>
          <span className={styles.brandSub}>{clients.length} clients</span>
        </div>
        <div className={styles.spacer} />
        <div className={styles.topActions}>
          {account ? (
            <span className={styles.account} title={account.email}>
              {account.name || account.email}
            </span>
          ) : null}
          <ThemeToggle theme={theme} onCycle={cycle} />
          <button type="button" className="ghost sm" onClick={disconnect}>
            Sign out
          </button>
        </div>
      </header>

      <aside className={styles.aside}>
        <Sidebar
          clients={clients}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onCreated={handleCreated}
        />
      </aside>

      <main className={styles.main}>
        {selected ? (
          <ClientPanel
            key={selected.id}
            client={selected}
            roles={roles}
            onClientUpdated={handleUpdated}
          />
        ) : (
          <div className={styles.emptyState}>
            <h2>Pick a client</h2>
            <p>
              Select a client from the sidebar, or create a new one to get
              started.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

// Read a `token=<jwt>` param out of window.location.hash (session handoff from
// the marketing site) and strip the hash from the URL so it isn't reused or
// left visible. Returns "" when no token is present.
function takeHashToken(): string {
  try {
    const raw = window.location.hash.replace(/^#/, "");
    if (!raw) return "";
    const token = new URLSearchParams(raw).get("token") ?? "";
    if (token) {
      history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    }
    return token;
  } catch {
    return "";
  }
}
