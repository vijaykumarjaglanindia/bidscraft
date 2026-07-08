import { useCallback, useEffect, useState } from "react";
import { billing, ApiError } from "../api";
import type {
  BillingAccount,
  BillingPlan,
  LedgerEntry,
} from "../api";
import { formatDate } from "../lib/format";
import { Card, Notice, SectionHead, Spinner } from "./ui";
import panel from "./panel.module.css";
import styles from "./BillingSection.module.css";

// Map a Stripe-style subscription status to a shared status-pill modifier.
function statusPillClass(status: string): string {
  switch (status) {
    case "active":
      return "executed"; // green
    case "trialing":
      return "approved"; // blue / info
    case "past_due":
      return "pending"; // amber / warn
    case "canceled":
      return "failed"; // red
    default:
      return "disconnected"; // inactive / unknown → muted
  }
}

function humanStatus(status: string): string {
  return String(status || "unknown").replace(/_/g, " ");
}

// Whole-number credits read cleanly with tabular figures; keep decimals only
// when the balance actually has them.
function formatCredits(n: number): string {
  return Number.isInteger(n)
    ? n.toLocaleString()
    : n.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

const OPERATOR_NOTICE =
  "Billing & credits are managed per customer account. Sign in with a " +
  "customer account (email + password) to manage billing.";

export function BillingSection() {
  const [loading, setLoading] = useState(true);
  // Set when the account endpoint returns 401 — the operator signed in with an
  // admin token, which has no customer billing surface.
  const [operator, setOperator] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [account, setAccount] = useState<BillingAccount | null>(null);
  const [creditBalance, setCreditBalance] = useState(0);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [plans, setPlans] = useState<BillingPlan[]>([]);
  const [billingEnabled, setBillingEnabled] = useState(true);

  // Manage-subscription (portal) state.
  const [portalBusy, setPortalBusy] = useState(false);
  const [portalNote, setPortalNote] = useState<string | null>(null);

  // Checkout state — one plan may be in flight at a time.
  const [checkoutBusy, setCheckoutBusy] = useState<string | null>(null);
  const [checkoutNote, setCheckoutNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setOperator(false);
    setLoadError(null);
    try {
      const acct = await billing.account();
      setAccount(acct.account);
      setCreditBalance(acct.creditBalance);
      const [led, pl] = await Promise.all([billing.ledger(), billing.plans()]);
      setLedger(led.entries);
      setPlans(pl.plans);
      setBillingEnabled(pl.billingEnabled);
    } catch (err) {
      // Admin token → 401: not an error, just the wrong session for billing.
      if (err instanceof ApiError && err.status === 401) {
        setOperator(true);
      } else {
        setLoadError(err instanceof ApiError ? err.message : String(err));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function openPortal() {
    setPortalBusy(true);
    setPortalNote(null);
    try {
      const { url } = await billing.portal();
      window.location.href = url;
    } catch (err) {
      // 400/501 (portal unavailable / Stripe off) or any other failure: show
      // the server's message inline rather than redirecting.
      setPortalNote(err instanceof ApiError ? err.message : String(err));
      setPortalBusy(false);
    }
  }

  async function choosePlan(planKey: string) {
    setCheckoutBusy(planKey);
    setCheckoutNote(null);
    try {
      const { url } = await billing.checkout(planKey);
      window.location.href = url;
    } catch (err) {
      if (err instanceof ApiError && err.status === 501) {
        setCheckoutNote(
          "Billing isn't switched on yet (no Stripe key) — you're on the free plan.",
        );
      } else {
        setCheckoutNote(err instanceof ApiError ? err.message : String(err));
      }
      setCheckoutBusy(null);
    }
  }

  // ---- Operator (admin-token) notice ----
  if (operator) {
    return (
      <Card>
        <SectionHead eyebrow="Account" title="Billing" />
        <Notice kind="info">{OPERATOR_NOTICE}</Notice>
      </Card>
    );
  }

  // ---- Initial load ----
  if (loading) {
    return (
      <Card>
        <SectionHead eyebrow="Account" title="Billing" />
        <div className={styles.loading}>
          <Spinner />
          <span>Loading billing…</span>
        </div>
      </Card>
    );
  }

  // ---- Hard load failure ----
  if (loadError) {
    return (
      <Card>
        <SectionHead eyebrow="Account" title="Billing" />
        <Notice kind="error">
          Could not load billing: {loadError}{" "}
          <button
            type="button"
            className="sm ghost"
            onClick={() => void load()}
            style={{ marginLeft: 8 }}
          >
            Retry
          </button>
        </Notice>
      </Card>
    );
  }

  const planName = account?.name || account?.planKey || "Current plan";
  const status = account?.subscriptionStatus ?? "inactive";
  const lowBalance = creditBalance <= 0;
  const purchasable = plans.filter((p) => p.purchasable);

  return (
    <div>
      <div className={styles.split}>
        {/* ---- Plan card ---- */}
        <Card>
          <SectionHead
            eyebrow="Subscription"
            title="Plan"
            hint="Your current plan and subscription with this account."
            right={
              <span className={`pill ${statusPillClass(status)}`}>
                {humanStatus(status)}
              </span>
            }
          />

          <div className={styles.planName}>{planName}</div>
          {account?.planKey ? (
            <div className={styles.planKey}>{account.planKey}</div>
          ) : null}

          <dl className={styles.meta}>
            <div className={styles.metaRow}>
              <dt className={styles.metaLabel}>Status</dt>
              <dd className={styles.metaValue}>{humanStatus(status)}</dd>
            </div>
            {account?.trialEndsAt ? (
              <div className={styles.metaRow}>
                <dt className={styles.metaLabel}>Trial ends</dt>
                <dd className={`${styles.metaValue} mono tnum`}>
                  {formatDate(account.trialEndsAt)}
                </dd>
              </div>
            ) : null}
            {account?.currentPeriodEnd ? (
              <div className={styles.metaRow}>
                <dt className={styles.metaLabel}>Period ends</dt>
                <dd className={`${styles.metaValue} mono tnum`}>
                  {formatDate(account.currentPeriodEnd)}
                </dd>
              </div>
            ) : null}
          </dl>

          <div className={styles.planFoot}>
            <button
              type="button"
              className="primary"
              disabled={portalBusy}
              onClick={() => void openPortal()}
            >
              {portalBusy ? <Spinner /> : null}
              {portalBusy ? "Opening…" : "Manage subscription"}
            </button>
            {portalNote ? (
              <div style={{ width: "100%" }}>
                <Notice kind="warn">{portalNote}</Notice>
              </div>
            ) : null}
          </div>
        </Card>

        {/* ---- Credits card ---- */}
        <Card className={lowBalance ? styles.creditsLow : undefined}>
          <SectionHead
            eyebrow="Balance"
            title="Credits"
            hint="Credits are consumed as your roles run."
          />
          <div className={styles.credits}>
            <span className={styles.creditLabel}>Available credits</span>
            <span className={styles.creditValue}>
              {formatCredits(creditBalance)}
            </span>
            <span className={styles.creditSub}>
              {lowBalance ? "No credits remaining" : "ready to spend"}
            </span>
          </div>
          {lowBalance ? (
            <div className={styles.lowNote}>
              <Notice kind="warn">
                Your credit balance is low — choose a plan below to top up and
                keep your roles running.
              </Notice>
            </div>
          ) : null}
        </Card>
      </div>

      {/* ---- Usage ledger ---- */}
      <Card>
        <SectionHead
          eyebrow="History"
          title="Usage ledger"
          hint="Credit movements for this account, most recent first."
        />
        <div className={panel.tableWrap}>
          <table>
            <thead>
              <tr>
                <th style={{ width: 170 }}>Date</th>
                <th>Reason</th>
                <th style={{ width: 120, textAlign: "right" }}>Delta</th>
              </tr>
            </thead>
            <tbody>
              {ledger.length === 0 ? (
                <tr>
                  <td colSpan={3}>
                    <div className={panel.emptyRow}>
                      No credit activity yet — usage will appear here as your
                      roles run.
                    </div>
                  </td>
                </tr>
              ) : (
                ledger.map((e) => (
                  <tr key={e.id}>
                    <td className="mono tnum faint">
                      {formatDate(e.createdAt)}
                    </td>
                    <td>{e.reason}</td>
                    <td style={{ textAlign: "right" }}>
                      <span
                        className={`${styles.delta} ${
                          e.delta < 0 ? styles.deltaNeg : styles.deltaPos
                        }`}
                      >
                        {e.delta > 0 ? "+" : ""}
                        {e.delta.toLocaleString()}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ---- Plans grid ---- */}
      <Card>
        <SectionHead
          eyebrow="Plans"
          title="Choose a plan"
          hint="Upgrade or switch plans. Checkout is handled securely by Stripe."
          right={
            !billingEnabled ? (
              <span className="pill disconnected">Billing off</span>
            ) : undefined
          }
        />

        {checkoutNote ? (
          <div className={styles.noticeWrap}>
            <Notice kind="info">{checkoutNote}</Notice>
          </div>
        ) : null}

        {purchasable.length === 0 ? (
          <div className={panel.emptyRow}>No plans available right now.</div>
        ) : (
          <div className={styles.plansGrid}>
            {purchasable.map((p) => {
              const isCurrent = p.key === account?.planKey;
              const busy = checkoutBusy === p.key;
              return (
                <div
                  key={p.key}
                  className={`${styles.planCard} ${
                    isCurrent ? styles.planCardActive : ""
                  }`}
                >
                  <div className={styles.planCardTop}>
                    <div>
                      <div className={styles.planCardName}>{p.name}</div>
                      {p.product ? (
                        <div className={styles.planCardProduct}>
                          {p.product}
                        </div>
                      ) : null}
                    </div>
                    {isCurrent ? (
                      <span className="pill executed">Current</span>
                    ) : null}
                  </div>

                  <div className={styles.planCardPrice}>
                    <span className={styles.priceAmount}>{p.priceLabel}</span>
                    {p.interval ? (
                      <span className={styles.priceInterval}>
                        / {p.interval}
                      </span>
                    ) : null}
                  </div>

                  {typeof p.credits === "number" ? (
                    <div className={styles.planCardCredits}>
                      {p.credits.toLocaleString()} credits
                      {p.trialDays > 0 ? ` · ${p.trialDays}-day trial` : ""}
                    </div>
                  ) : null}

                  {p.features?.length ? (
                    <ul className={styles.features}>
                      {p.features.map((f, i) => (
                        <li key={i} className={styles.feature}>
                          <svg
                            className={styles.featureTick}
                            viewBox="0 0 24 24"
                            width="14"
                            height="14"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M20 6 9 17l-5-5" />
                          </svg>
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className={styles.features} />
                  )}

                  <div className={styles.planCardFoot}>
                    {isCurrent ? (
                      <div className={styles.currentTag}>Your plan</div>
                    ) : (
                      <button
                        type="button"
                        className="primary"
                        disabled={busy}
                        onClick={() => void choosePlan(p.key)}
                      >
                        {busy ? <Spinner /> : null}
                        {busy ? "Redirecting…" : "Choose plan"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
