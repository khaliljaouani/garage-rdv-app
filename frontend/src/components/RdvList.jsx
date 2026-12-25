import React, { Fragment, useMemo, useState } from "react";
import { Button, ButtonGroup, Card, Dropdown, Table } from "react-bootstrap";
import {
  FaSortUp,
  FaSortDown,
  FaSort,
  FaTools,
  FaStethoscope,
  FaMoneyBillWave,
  FaCreditCard,
  FaPencilAlt,
  FaTrash,
  FaPhoneAlt,
} from "react-icons/fa";
import { PAIEMENT_LABEL, formatDayLong, formatDayShort, formatEuro, formatPhone } from "../format";

// helpers compat champs DB (Postgres renvoie les colonnes en minuscules)
const typeOf = (rdv) => rdv.typeIntervention ?? rdv.typeintervention ?? "";
const prisParOf = (rdv) => rdv.prisePar ?? rdv.prisepar ?? "";
const paiementOf = (rdv) => rdv.moyenPaiement ?? rdv.moyenpaiement ?? "";
const isPaid = (rdv) => rdv.etat === "termine";

function stats(list) {
  let total = 0;
  let encaisse = 0;
  for (const r of list) {
    const t = Number(r.tarif) || 0;
    total += t;
    if (isPaid(r)) encaisse += t;
  }
  return { count: list.length, total, encaisse, attente: total - encaisse };
}

function TypePill({ type }) {
  if (type === "diagnostic")
    return (
      <span className="rdv-pill rdv-pill-diag">
        <FaStethoscope /> Diagnostic
      </span>
    );
  if (type === "mecanique")
    return (
      <span className="rdv-pill rdv-pill-meca">
        <FaTools /> Mécanique
      </span>
    );
  return null;
}

function StatusPill({ rdv }) {
  if (isPaid(rdv)) {
    const moyen = PAIEMENT_LABEL[paiementOf(rdv)] || paiementOf(rdv);
    return (
      <>
        <span className="rdv-status rdv-status-paid">Payé</span>
        {moyen && <div className="rdv-status-detail">{moyen}</div>}
      </>
    );
  }
  return <span className="rdv-status rdv-status-pending">En attente</span>;
}

function Plate({ value }) {
  return value ? <span className="rdv-plate">{value}</span> : null;
}

function Actions({ rdv, onPay, onEdit, onDelete, block }) {
  if (isPaid(rdv)) return null;
  return (
    <div className={`rdv-actions ${block ? "rdv-actions-block" : ""}`}>
      <Dropdown as={ButtonGroup} size="sm">
        <Button variant="success" onClick={() => onPay(rdv, "espèces")} title="Encaisser en espèces">
          <FaMoneyBillWave /> <span className={block ? "" : "d-none d-xl-inline"}>Encaisser</span>
        </Button>
        <Dropdown.Toggle split variant="success" title="Choisir le moyen de paiement" />
        <Dropdown.Menu>
          <Dropdown.Item onClick={() => onPay(rdv, "espèces")}>
            <FaMoneyBillWave className="me-2" /> Espèces
          </Dropdown.Item>
          <Dropdown.Item onClick={() => onPay(rdv, "carte bleue")}>
            <FaCreditCard className="me-2" /> Carte bancaire
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown>
      <Button size="sm" variant="light" className="rdv-icon-btn" onClick={() => onEdit(rdv)} title="Modifier">
        <FaPencilAlt />
      </Button>
      <Button
        size="sm"
        variant="light"
        className="rdv-icon-btn text-danger"
        onClick={() => onDelete(rdv)}
        title="Mettre à la corbeille"
      >
        <FaTrash />
      </Button>
    </div>
  );
}

// Texte d'intervention réduit à 2 lignes ; un clic l'affiche en entier.
function Intervention({ rdv, expanded, onToggle }) {
  const text = rdv.intervention || "";
  return (
    <div>
      <div className="rdv-meta">
        <TypePill type={typeOf(rdv)} />
        {prisParOf(rdv) && <span className="text-muted">Pris par {prisParOf(rdv)}</span>}
      </div>
      {text && (
        <div
          className={`rdv-intervention ${expanded ? "" : "rdv-clamp"}`}
          onClick={onToggle}
          title={expanded ? "Cliquer pour réduire" : "Cliquer pour tout afficher"}
        >
          {text}
        </div>
      )}
    </div>
  );
}

export function RdvSummary({ rdvs }) {
  const s = stats(rdvs);
  return (
    <div className="rdv-summary">
      <div>
        <span className="rdv-summary-value">{s.count}</span>
        <span className="rdv-summary-label">rendez-vous</span>
      </div>
      <div>
        <span className="rdv-summary-value">{formatEuro(s.total)}</span>
        <span className="rdv-summary-label">total</span>
      </div>
      <div>
        <span className="rdv-summary-value text-success">{formatEuro(s.encaisse)}</span>
        <span className="rdv-summary-label">encaissé</span>
      </div>
      <div>
        <span className="rdv-summary-value text-warning-emphasis">{formatEuro(s.attente)}</span>
        <span className="rdv-summary-label">en attente</span>
      </div>
    </div>
  );
}

/**
 * Liste des RDV : tableau sur ordinateur, cartes sur mobile.
 * - rdvs : lignes affichées (déjà filtrées, triées et paginées)
 * - allRdvs : toute la sélection, pour les totaux par jour
 * - grouped : regroupe par jour (tri par défaut ou par date)
 */
export default function RdvList({
  rdvs,
  allRdvs,
  grouped,
  todayDate,
  isMobile,
  sortConfig,
  onSort,
  onPay,
  onEdit,
  onDelete,
}) {
  const [expanded, setExpanded] = useState(() => new Set());
  const toggle = (id) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const dayStats = useMemo(() => {
    const byDay = new Map();
    for (const r of allRdvs) {
      if (!byDay.has(r.date)) byDay.set(r.date, []);
      byDay.get(r.date).push(r);
    }
    return new Map([...byDay].map(([d, list]) => [d, stats(list)]));
  }, [allRdvs]);

  const dayLabel = (date) => {
    const s = dayStats.get(date) || stats([]);
    return (
      <>
        <span className="rdv-day-title">
          {formatDayLong(date)}
          {date === todayDate && <span className="rdv-today">Aujourd&apos;hui</span>}
        </span>
        <span className="rdv-day-stats">
          {s.count} RDV · {formatEuro(s.total)}
        </span>
      </>
    );
  };

  if (rdvs.length === 0) return null;

  /* ============= Mobile : cartes ============= */
  if (isMobile) {
    return (
      <div>
        {rdvs.map((rdv, i) => (
          <Fragment key={rdv.id}>
            {grouped && (i === 0 || rdvs[i - 1].date !== rdv.date) && (
              <div className="rdv-day-header rdv-day-header-mobile">{dayLabel(rdv.date)}</div>
            )}
            <Card className={`rdv-card ${isPaid(rdv) ? "rdv-paid" : ""}`}>
              <Card.Body>
                <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                  <div>
                    <div className="rdv-vehicle">{rdv.vehicule || "Véhicule"}</div>
                    <Plate value={rdv.immatriculation} />
                  </div>
                  <div className="text-end">
                    <div className="rdv-amount">{formatEuro(rdv.tarif)}</div>
                    <StatusPill rdv={rdv} />
                  </div>
                </div>
                <div className="rdv-client mb-2">
                  {rdv.client}
                  {rdv.telephone && (
                    <a className="rdv-phone ms-2" href={`tel:${rdv.telephone}`}>
                      <FaPhoneAlt className="me-1" />
                      {formatPhone(rdv.telephone)}
                    </a>
                  )}
                  {!grouped && <div className="text-muted small">{formatDayShort(rdv.date)}</div>}
                </div>
                <Intervention rdv={rdv} expanded={expanded.has(rdv.id)} onToggle={() => toggle(rdv.id)} />
                <Actions rdv={rdv} onPay={onPay} onEdit={onEdit} onDelete={onDelete} block />
              </Card.Body>
            </Card>
          </Fragment>
        ))}
      </div>
    );
  }

  /* ============= Ordinateur : tableau ============= */
  const sortHeader = (col, children, className = "") => (
    <th key={col} className={`rdv-sortable ${className}`} onClick={() => onSort(col)}>
      {children}{" "}
      {sortConfig.key === col ? (
        sortConfig.direction === "asc" ? <FaSortUp /> : <FaSortDown />
      ) : (
        <FaSort className="rdv-sort-idle" />
      )}
    </th>
  );
  const colCount = grouped ? 6 : 7;

  return (
    <div className="rdv-table-wrap">
      <Table hover className="rdv-table align-middle mb-0">
        <thead>
          <tr>
            {!grouped && sortHeader("date", "Date")}
            {sortHeader("vehicule", "Véhicule")}
            {sortHeader("client", "Client")}
            <th>Intervention</th>
            {sortHeader("tarif", "Montant", "text-end")}
            {sortHeader("etat", "Statut")}
            <th className="text-end">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rdvs.map((rdv, i) => (
            <Fragment key={rdv.id}>
              {grouped && (i === 0 || rdvs[i - 1].date !== rdv.date) && (
                <tr className="rdv-day-row">
                  <td colSpan={colCount}>
                    <div className="rdv-day-header">{dayLabel(rdv.date)}</div>
                  </td>
                </tr>
              )}
              <tr className={isPaid(rdv) ? "rdv-paid" : ""}>
                {!grouped && <td className="text-nowrap">{formatDayShort(rdv.date)}</td>}
                <td>
                  <div className="rdv-vehicle">{rdv.vehicule}</div>
                  <Plate value={rdv.immatriculation} />
                </td>
                <td className="rdv-col-client">
                  <div className="rdv-client">{rdv.client}</div>
                  {rdv.telephone && (
                    <a className="rdv-phone" href={`tel:${rdv.telephone}`}>
                      {formatPhone(rdv.telephone)}
                    </a>
                  )}
                </td>
                <td className="rdv-col-intervention">
                  <Intervention rdv={rdv} expanded={expanded.has(rdv.id)} onToggle={() => toggle(rdv.id)} />
                </td>
                <td className="text-end rdv-amount">{formatEuro(rdv.tarif)}</td>
                <td>
                  <StatusPill rdv={rdv} />
                </td>
                <td className="text-end">
                  <Actions rdv={rdv} onPay={onPay} onEdit={onEdit} onDelete={onDelete} />
                </td>
              </tr>
            </Fragment>
          ))}
        </tbody>
      </Table>
    </div>
  );
}
