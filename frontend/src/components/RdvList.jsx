import React, { Fragment, useMemo, useState } from "react";
import { Button, ButtonGroup, Card, Dropdown, Table } from "react-bootstrap";
import { Link } from "react-router-dom";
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
  FaUndo,
  FaFileInvoice,
} from "react-icons/fa";
import {
  PAIEMENT_LABEL,
  formatDayLong,
  formatDayShort,
  formatEuro,
  formatPhone,
  isRealPhone,
  isRealPlate,
  normPhone,
  normPlate,
} from "../format";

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

// Plaque cliquable -> fiche véhicule
function Plate({ value }) {
  if (!value) return null;
  if (!isRealPlate(value)) return <span className="rdv-plate">{value}</span>;
  return (
    <Link
      to={`/vehicule/${encodeURIComponent(normPlate(value))}`}
      className="rdv-plate rdv-link"
      title="Voir la fiche du véhicule"
    >
      {value}
    </Link>
  );
}

// Téléphone cliquable -> fiche client (+ icône pour appeler sur mobile)
function Phone({ value, withCall }) {
  if (!value) return null;
  if (!isRealPhone(value)) return <span className="rdv-phone">{formatPhone(value)}</span>;
  return (
    <span className="rdv-phone-wrap">
      <Link
        to={`/client/${encodeURIComponent(normPhone(value))}`}
        className="rdv-phone rdv-link"
        title="Voir la fiche du client"
      >
        {formatPhone(value)}
      </Link>
      {withCall && (
        <a className="rdv-call" href={`tel:${value}`} title="Appeler">
          <FaPhoneAlt />
        </a>
      )}
    </span>
  );
}

function Actions({ rdv, onPay, onEdit, onDelete, onRestore, block }) {
  // Corbeille : une seule action, quel que soit le statut
  if (onRestore) {
    return (
      <div className={`rdv-actions ${block ? "rdv-actions-block" : ""}`}>
        <Button size="sm" variant="success" onClick={() => onRestore(rdv)} title="Restaurer ce rendez-vous">
          <FaUndo className="me-1" /> Restaurer
        </Button>
      </div>
    );
  }
  // Devis / facture : aussi pour un RDV déjà payé (facture après encaissement)
  const devisFacture = (
    <Link
      to={`/documents/${rdv.id}`}
      className="btn btn-sm btn-outline-primary rdv-doc-btn"
      title="Rédiger un devis ou une facture"
    >
      <FaFileInvoice className="me-1" /> Devis / Facture
    </Link>
  );
  if (isPaid(rdv)) {
    return <div className={`rdv-actions-stack ${block ? "rdv-actions-block" : ""}`}>{devisFacture}</div>;
  }
  return (
    <div className={`rdv-actions-stack ${block ? "rdv-actions-block" : ""}`}>
      <div className="rdv-actions">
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
      {devisFacture}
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

// Montants toujours floutés (écran visible au comptoir) ; un affichage contrôlé
// (ex. réservé aux comptes autorisés) viendra dans une prochaine version.
export function RdvSummary({ rdvs }) {
  const s = stats(rdvs);
  return (
    <div className="rdv-summary">
      <div>
        <span className="rdv-summary-value">{s.count}</span>
        <span className="rdv-summary-label">rendez-vous</span>
      </div>
      <div>
        <span className="rdv-summary-value montant-prive">{formatEuro(s.total)}</span>
        <span className="rdv-summary-label">total</span>
      </div>
      <div>
        <span className="rdv-summary-value text-success montant-prive">{formatEuro(s.encaisse)}</span>
        <span className="rdv-summary-label">encaissé</span>
      </div>
      <div>
        <span className="rdv-summary-value text-warning-emphasis montant-prive">{formatEuro(s.attente)}</span>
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
 * - onRestore : mode corbeille (bouton « Restaurer » à la place des actions)
 * - emptyDay / emptyMessage : affichage quand la sélection est vide
 *   (le tableau reste visible, avec l'en-tête du jour sélectionné)
 */
export default function RdvList({
  rdvs,
  allRdvs,
  grouped,
  todayDate,
  isMobile,
  sortConfig = { key: null },
  onSort,
  onPay,
  onEdit,
  onDelete,
  onRestore,
  emptyDay = null,
  emptyMessage = "Aucun rendez-vous.",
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
          {s.count} RDV · <span className="montant-prive">{formatEuro(s.total)}</span>
        </span>
      </>
    );
  };

  const actionProps = { onPay, onEdit, onDelete, onRestore };
  const hasActions = Boolean(onPay || onEdit || onDelete || onRestore);
  const isEmpty = rdvs.length === 0;

  /* ============= Mobile : cartes ============= */
  if (isMobile) {
    return (
      <div>
        {isEmpty && (
          <>
            {emptyDay && <div className="rdv-day-header rdv-day-header-mobile">{dayLabel(emptyDay)}</div>}
            <div className="rdv-empty rdv-empty-card">{emptyMessage}</div>
          </>
        )}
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
                    <span className="ms-2">
                      <Phone value={rdv.telephone} withCall />
                    </span>
                  )}
                  {!grouped && <div className="text-muted small">{formatDayShort(rdv.date)}</div>}
                </div>
                <Intervention rdv={rdv} expanded={expanded.has(rdv.id)} onToggle={() => toggle(rdv.id)} />
                {hasActions && <Actions rdv={rdv} {...actionProps} block />}
              </Card.Body>
            </Card>
          </Fragment>
        ))}
      </div>
    );
  }

  /* ============= Ordinateur : tableau ============= */
  const sortHeader = (col, children, className = "") =>
    !onSort ? (
      <th key={col} className={className}>{children}</th>
    ) : (
    <th key={col} className={`rdv-sortable ${className}`} onClick={() => onSort(col)}>
      {children}{" "}
      {sortConfig.key === col ? (
        sortConfig.direction === "asc" ? <FaSortUp /> : <FaSortDown />
      ) : (
        <FaSort className="rdv-sort-idle" />
      )}
    </th>
  );
  const colCount = (grouped ? 5 : 6) + (hasActions ? 1 : 0);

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
            {hasActions && <th className="text-end">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {isEmpty && emptyDay && (
            <tr className="rdv-day-row">
              <td colSpan={colCount}>
                <div className="rdv-day-header">{dayLabel(emptyDay)}</div>
              </td>
            </tr>
          )}
          {isEmpty && (
            <tr>
              <td colSpan={colCount} className="rdv-empty">
                {emptyMessage}
              </td>
            </tr>
          )}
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
                  <Phone value={rdv.telephone} />
                </td>
                <td className="rdv-col-intervention">
                  <Intervention rdv={rdv} expanded={expanded.has(rdv.id)} onToggle={() => toggle(rdv.id)} />
                </td>
                <td className="text-end rdv-amount">{formatEuro(rdv.tarif)}</td>
                <td>
                  <StatusPill rdv={rdv} />
                </td>
                {hasActions && (
                  <td className="text-end">
                    <Actions rdv={rdv} {...actionProps} />
                  </td>
                )}
              </tr>
            </Fragment>
          ))}
        </tbody>
      </Table>
    </div>
  );
}
