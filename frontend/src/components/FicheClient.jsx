// Fiche client (par téléphone) ou fiche véhicule (par plaque) + historique des travaux.
// Il n'y a pas de table « clients » : on regroupe les RDV par téléphone ou par plaque.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Alert, Button, Card, Spinner } from "react-bootstrap";
import { FaArrowLeft, FaCar, FaPhoneAlt, FaUser } from "react-icons/fa";
import RdvList, { RdvSummary } from "./RdvList";
import { api, REFRESH_EVENT } from "../api";
import { todayLocal } from "../dates";
import { formatDayLong, formatPhone, isRealPhone, isRealPlate, normPhone, normPlate } from "../format";

// Valeurs les plus fréquentes en premier (ex. nom saisi « AA », « aa », « Martins »)
function byFrequency(values) {
  const counts = new Map();
  for (const v of values) {
    const label = String(v || "").trim();
    if (!label) continue;
    const key = label.toLowerCase();
    const entry = counts.get(key) || { label, n: 0 };
    entry.n += 1;
    counts.set(key, entry);
  }
  return [...counts.values()].sort((a, b) => b.n - a.n).map((e) => e.label);
}

function Fact({ label, value }) {
  return (
    <div className="fiche-fact">
      <span className="fiche-fact-label">{label}</span>
      <span className="fiche-fact-value">{value || "—"}</span>
    </div>
  );
}

export default function FicheClient({ mode }) {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const isClient = mode === "client";
  const key = isClient ? normPhone(id) : normPlate(id);

  const [rdvs, setRdvs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const fetchRDV = useCallback(async () => {
    setLoading(true);
    try {
      setRdvs(await api("/api/rdv"));
      setLoadError(null);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRDV();
    window.addEventListener(REFRESH_EVENT, fetchRDV);
    return () => window.removeEventListener(REFRESH_EVENT, fetchRDV);
  }, [fetchRDV]);

  const today = todayLocal();

  const fiche = useMemo(() => {
    const matches = (r) => (isClient ? normPhone(r.telephone) : normPlate(r.immatriculation)) === key;
    const all = key ? rdvs.filter(matches) : [];
    const list = all
      .filter((r) => r.deleted !== 1)
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));

    // Véhicules du client (modèle le plus récent pour chaque plaque)
    const vehicles = new Map();
    // Clients ayant amené le véhicule
    const owners = new Map();
    for (const r of list) {
      const plate = normPlate(r.immatriculation);
      if (plate && !vehicles.has(plate)) vehicles.set(plate, { plate: r.immatriculation, model: r.vehicule });
      const phone = normPhone(r.telephone);
      if (phone && !owners.has(phone)) owners.set(phone, { phone: r.telephone, name: r.client });
    }

    const past = list.filter((r) => r.date <= today);
    const future = list.filter((r) => r.date > today);
    return {
      list,
      trashed: all.length - list.length,
      names: byFrequency(list.map((r) => r.client)),
      models: byFrequency(list.map((r) => r.vehicule)),
      vehicles: [...vehicles.values()],
      owners: [...owners.values()],
      firstVisit: past.length ? past[past.length - 1].date : null,
      lastVisit: past.length ? past[0].date : null,
      nextRdv: future.length ? future[future.length - 1].date : null,
    };
  }, [rdvs, key, isClient, today]);

  const title = isClient
    ? fiche.names[0] || "Client"
    : fiche.list[0]?.immatriculation || id;

  return (
    <div className="p-3 p-md-4">
      <Button variant="link" className="px-0 mb-2 text-decoration-none" onClick={() => navigate(-1)}>
        <FaArrowLeft className="me-1" /> Retour
      </Button>

      {loadError && (
        <Alert variant="danger" className="d-flex justify-content-between align-items-center">
          <span>Impossible de charger la fiche : {loadError}</span>
          <Button variant="outline-danger" size="sm" onClick={fetchRDV} disabled={loading}>
            Réessayer
          </Button>
        </Alert>
      )}
      {loading && rdvs.length === 0 && !loadError && (
        <div className="text-center text-muted my-3">
          <Spinner size="sm" className="me-2" />
          Chargement de la fiche…
        </div>
      )}

      {!loadError && !(loading && rdvs.length === 0) && (
        <>
          {!(isClient ? isRealPhone(key) : isRealPlate(key)) && (
            <Alert variant="warning">
              {isClient ? "Ce numéro" : "Cette immatriculation"} ressemble à une valeur par défaut
              (saisie faute de mieux) : cette fiche peut regrouper des clients différents.
            </Alert>
          )}

          {/* En-tête de la fiche */}
          <Card className="app-card mb-3">
            <Card.Body>
              <div className="fiche-header">
                <div className="fiche-avatar">{isClient ? <FaUser /> : <FaCar />}</div>
                <div className="flex-grow-1">
                  <div className="fiche-kind">{isClient ? "Fiche client" : "Fiche véhicule"}</div>
                  <h2 className="fiche-title">
                    {isClient ? title : <span className="rdv-plate fiche-plate">{title}</span>}
                  </h2>
                  {isClient && fiche.names.length > 1 && (
                    <div className="text-muted small">Aussi enregistré sous : {fiche.names.slice(1).join(", ")}</div>
                  )}
                  {!isClient && fiche.models.length > 0 && (
                    <div className="fiche-subtitle">{fiche.models.join(" / ")}</div>
                  )}
                </div>
              </div>

              <div className="fiche-links">
                {isClient ? (
                  <>
                    <div>
                      <span className="fiche-links-label">Téléphone</span>
                      <span className="rdv-client">{formatPhone(id)}</span>
                      <a className="rdv-call ms-2" href={`tel:${id}`} title="Appeler">
                        <FaPhoneAlt />
                      </a>
                    </div>
                    <div>
                      <span className="fiche-links-label">
                        {fiche.vehicles.length > 1 ? `Véhicules (${fiche.vehicles.length})` : "Véhicule"}
                      </span>
                      <span className="d-inline-flex flex-wrap gap-2">
                        {fiche.vehicles.length === 0 && "—"}
                        {fiche.vehicles.map((v) => (
                          <Link
                            key={v.plate}
                            to={`/vehicule/${encodeURIComponent(normPlate(v.plate))}`}
                            className="fiche-chip"
                            title="Voir la fiche du véhicule"
                          >
                            <span className="rdv-plate">{v.plate}</span>
                            {v.model && <span>{v.model}</span>}
                          </Link>
                        ))}
                      </span>
                    </div>
                  </>
                ) : (
                  <div>
                    <span className="fiche-links-label">
                      {fiche.owners.length > 1 ? `Clients (${fiche.owners.length})` : "Client"}
                    </span>
                    <span className="d-inline-flex flex-wrap gap-2">
                      {fiche.owners.length === 0 && "—"}
                      {fiche.owners.map((o) => (
                        <Link
                          key={o.phone}
                          to={`/client/${encodeURIComponent(normPhone(o.phone))}`}
                          className="fiche-chip"
                          title="Voir la fiche du client"
                        >
                          <FaUser />
                          <span>{o.name || "Client"}</span>
                          <span className="text-muted">{formatPhone(o.phone)}</span>
                        </Link>
                      ))}
                    </span>
                  </div>
                )}
              </div>

              <div className="fiche-facts">
                <Fact label="Visites" value={fiche.list.length} />
                <Fact label="Première visite" value={fiche.firstVisit && formatDayLong(fiche.firstVisit)} />
                <Fact label="Dernière visite" value={fiche.lastVisit && formatDayLong(fiche.lastVisit)} />
                <Fact label="Prochain rendez-vous" value={fiche.nextRdv && formatDayLong(fiche.nextRdv)} />
              </div>
            </Card.Body>
          </Card>

          {/* Historique */}
          <Card className="app-card">
            <Card.Body>
              <Card.Title className="app-section-title">
                Historique des travaux
                {fiche.trashed > 0 && (
                  <span className="text-muted small fw-normal ms-2">
                    ({fiche.trashed} dans la corbeille, non comptés)
                  </span>
                )}
              </Card.Title>
              <RdvSummary rdvs={fiche.list} />
              <RdvList
                rdvs={fiche.list}
                allRdvs={fiche.list}
                grouped
                todayDate={today}
                isMobile={isMobile}
                emptyMessage={
                  isClient
                    ? "Aucun rendez-vous trouvé pour ce numéro."
                    : "Aucun rendez-vous trouvé pour cette immatriculation."
                }
              />
            </Card.Body>
          </Card>
        </>
      )}
    </div>
  );
}
