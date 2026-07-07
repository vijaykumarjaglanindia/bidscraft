import { useEffect, useMemo, useState } from "react";
import {
  api,
  getStoredToken,
  setAuthToken,
} from "./api";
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

  // Attempt to reconnect from a stored token on first load.
  useEffect(() => {
    let alive = true;
    (async () => {
      const token = getStoredToken();
      if (token) {
        setAuthToken(token);
        try {
          const [r, c] = await Promise.all([api.roles(), api.clients()]);
          if (alive) {
            setRoles(r);
            setClients(c);
            setConnected(true);
          }
        } catch {
          // Stored token invalid/expired or API unreachable — show Connect.
          setAuthToken("");
        }
      }
      if (alive) setBooting(false);
    })();
    return () => {
      alive = false;
    };
  }, []);

  // Validate + connect. Throws so the Connect screen can show the error.
  async function connect(token: string) {
    setAuthToken(token);
    const r = await api.roles(); // validation call
    const c = await api.clients();
    setRoles(r);
    setClients(c);
    setConnected(true);
  }

  function disconnect() {
    setAuthToken("");
    setConnected(false);
    setSelectedId(null);
    setClients([]);
    setRoles([]);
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
          <ThemeToggle theme={theme} onCycle={cycle} />
          <button type="button" className="ghost sm" onClick={disconnect}>
            Disconnect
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
