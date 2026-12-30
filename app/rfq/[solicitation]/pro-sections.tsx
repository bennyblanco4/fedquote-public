"use client";
import { useEffect, useState } from "react";
import { authFetch } from "../../../lib/api";
import { useUser } from "../../../lib/use-user";
import { unitName } from "../../../lib/units";
import type { RfqPro } from "../../api/rfq/route";
import { ProLock } from "../../pro-lock";
import styles from "../../content.module.css";

const money = (value: number) =>
  value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: value < 1 ? 4 : 2,
  });
const fullDate = (value: string) =>
  new Date(value + "T12:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

// What the server knows is behind each lock, so the locked page can say
// how much there is without sending the data itself.
export type Locks = { buyer: boolean; delivery: boolean; awards: number; sources: number };

// Buyer, delivery address, past awards and approved sources. The page is
// rendered with locks; a Pro member's browser then loads the real rows.
export function ProSections({ solicitation, locks }: { solicitation: string; locks: Locks }) {
  const user = useUser();
  const [data, setData] = useState<RfqPro | null>(null);
  useEffect(() => {
    if (!user) return;
    let current = true;
    void authFetch(`/api/rfq?solicitation=${encodeURIComponent(solicitation)}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        if (current) setData(body);
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [user, solicitation]);

  if (!data)
    return (
      <>
        {(locks.buyer || locks.delivery) && (
          <section className={styles.section}>
            <h2>Buyer and delivery address</h2>
            <ProLock
              title="Buyer contact and ship-to address"
              text="See who is buying, how to reach them, where it ships and the date the customer needs it."
              columns={3}
              rows={3}
            />
          </section>
        )}
        {locks.awards > 0 && (
          <section className={styles.section}>
            <h2>Past awards</h2>
            <ProLock
              title={`${locks.awards} past award${locks.awards === 1 ? "" : "s"}`}
              text="See what DLA paid, how many it bought and who won, so you know what to quote."
              columns={5}
            />
          </section>
        )}
        {locks.sources > 0 && (
          <section className={styles.section}>
            <h2>Approved sources</h2>
            <ProLock
              title={`${locks.sources} approved source${locks.sources === 1 ? "" : "s"}`}
              text="See the manufacturers, CAGE codes and part numbers DLA will accept."
              columns={3}
            />
          </section>
        )}
      </>
    );

  const { buyer, shipTo, requiredBy } = data;
  const multi = data.parts.length > 1;
  return (
    <>
      {(buyer.buyer || buyer.email || shipTo || requiredBy) && (
        <section className={styles.section}>
          <h2>Buyer and delivery address</h2>
          <dl className={styles.facts}>
            {buyer.buyer && (
              <div className={styles.fact}>
                <dt>Buyer</dt>
                <dd>
                  {buyer.buyer}
                  {buyer.buyerCode && ` (${buyer.buyerCode})`}
                </dd>
              </div>
            )}
            {buyer.email && (
              <div className={styles.fact}>
                <dt>Email</dt>
                <dd>
                  <a className={styles.link} href={`mailto:${buyer.email}`}>
                    {buyer.email}
                  </a>
                </dd>
              </div>
            )}
            {buyer.phone && (
              <div className={styles.fact}>
                <dt>Phone</dt>
                <dd>{buyer.phone}</dd>
              </div>
            )}
            {shipTo && (
              <div className={styles.fact}>
                <dt>Ships to</dt>
                <dd>
                  {shipTo.city}, {shipTo.state} {shipTo.zip}
                </dd>
              </div>
            )}
            {requiredBy && (
              <div className={styles.fact}>
                <dt>Customer needs it by</dt>
                <dd>{fullDate(requiredBy)}</dd>
              </div>
            )}
          </dl>
        </section>
      )}
      {data.parts.some((p) => p.awards.length) && (
        <section className={styles.section}>
          <h2>Past awards</h2>
          <p className={styles.note}>From the procurement history printed in the solicitation.</p>
          <div className="results card">
            <div className="table-scroll">
              <table className="list">
                <thead>
                  <tr>
                    {multi && <th>NSN</th>}
                    <th>Date</th>
                    <th className="num">Unit price</th>
                    <th className="num">Quantity</th>
                    <th>Winner</th>
                    <th>Contract</th>
                  </tr>
                </thead>
                <tbody>
                  {data.parts.flatMap((p) =>
                    p.awards.map((a) => {
                      const winner = p.sources.find((s) => s.cage === a.cage);
                      return (
                        <tr key={`${p.nsn}:${a.contract}:${a.date}`}>
                          {multi && <td className="mono">{p.nsn}</td>}
                          <td>{fullDate(a.date)}</td>
                          <td className="num">{money(a.unitCost)}</td>
                          <td className="num">
                            {a.quantity.toLocaleString()}
                            {p.unit ? ` ${unitName(p.unit)}` : ""}
                          </td>
                          <td>
                            {winner ? `${winner.name} (CAGE ${a.cage})` : `CAGE ${a.cage}`}
                            {a.surplus ? " · Surplus" : ""}
                          </td>
                          <td className="mono">{a.contract}</td>
                        </tr>
                      );
                    }),
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
      {data.parts.some((p) => p.sources.length) && (
        <section className={styles.section}>
          <h2>Approved sources</h2>
          <p className={styles.note}>
            The manufacturers and part numbers the solicitation says DLA will accept.
          </p>
          <div className="results card">
            <div className="table-scroll">
              <table className="list">
                <thead>
                  <tr>
                    {multi && <th>NSN</th>}
                    <th>Manufacturer</th>
                    <th>CAGE</th>
                    <th>Part number</th>
                  </tr>
                </thead>
                <tbody>
                  {data.parts.flatMap((p) =>
                    p.sources.map((s) => (
                      <tr key={`${p.nsn}:${s.cage}:${s.partNumber}`}>
                        {multi && <td className="mono">{p.nsn}</td>}
                        <td>{s.name}</td>
                        <td className="mono">
                          <a className={styles.link} href={`/cage/${s.cage}`}>
                            {s.cage}
                          </a>
                        </td>
                        <td className="mono">{s.partNumber}</td>
                      </tr>
                    )),
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
