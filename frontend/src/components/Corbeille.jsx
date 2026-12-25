// Corbeille.jsx
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Button, Modal, Form, Card, Spinner } from "react-bootstrap";
import RdvList, { RdvSummary } from "./RdvList";
import { useNotify } from "../notify";
import { api, REFRESH_EVENT } from "../api";
import { DATE_MIN, dateMax, isValidRdvDate, todayLocal } from "../dates";
import { formatDayLong } from "../format";
import { useSingleFlight } from "../useSingleFlight";

// Nombre de lignes affichées à la fois (bouton « Afficher plus » pour la suite)
const PAGE_SIZE = 100;

const Corbeille = () => {
  const [rdvs, setRdvs] = useState([]);
  const [restoreModal, setRestoreModal] = useState(false);
  const [selectedRdv, setSelectedRdv] = useState(null);
  const [newDate, setNewDate] = useState("");
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [restoring, runOnce] = useSingleFlight();
  const notify = useNotify();

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const fetchDeletedRDV = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api("/api/rdv");
      setRdvs(data.filter((rdv) => rdv.deleted === 1)); // ✅ seulement supprimés
      setLoadError(null);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDeletedRDV();
    window.addEventListener(REFRESH_EVENT, fetchDeletedRDV);
    return () => window.removeEventListener(REFRESH_EVENT, fetchDeletedRDV);
  }, [fetchDeletedRDV]);

  // Du plus récent au plus ancien, regroupés par jour
  const sortedRDV = useMemo(
    () => [...rdvs].sort((a, b) => String(b.date).localeCompare(String(a.date))),
    [rdvs]
  );

  const openRestoreModal = (rdv) => {
    setSelectedRdv(rdv);
    setNewDate(rdv.date);
    setRestoreModal(true);
  };

  const confirmRestore = (e) => {
    e.preventDefault();
    if (!selectedRdv) return;
    runOnce(async () => {
      try {
        await api(`/api/rdv/${selectedRdv.id}/restaurer`, {
          method: "PATCH",
          body: { date: newDate },
        });
        notify(`Rendez-vous de ${selectedRdv.client} restauré au ${formatDayLong(newDate).toLowerCase()}.`);
        setRestoreModal(false);
        setSelectedRdv(null);
        await fetchDeletedRDV();
      } catch (err) {
        notify("Restauration impossible : " + err.message, "danger");
      }
    });
  };

  const dataReady = !loadError && !(loading && rdvs.length === 0);

  return (
    <Card className="p-3 app-card">
      <h3 className="mb-3 app-section-title">🗑️ Corbeille - Rendez-vous supprimés</h3>

      {loadError && (
        <Alert variant="danger" className="d-flex justify-content-between align-items-center">
          <span>Impossible de charger la corbeille : {loadError}</span>
          <Button variant="outline-danger" size="sm" onClick={fetchDeletedRDV} disabled={loading}>
            Réessayer
          </Button>
        </Alert>
      )}
      {loading && rdvs.length === 0 && !loadError && (
        <div className="text-center text-muted my-3">
          <Spinner size="sm" className="me-2" />
          Chargement de la corbeille…
        </div>
      )}

      {dataReady && (
        <>
          <RdvSummary rdvs={sortedRDV} />
          <RdvList
            rdvs={sortedRDV.slice(0, visibleCount)}
            allRdvs={sortedRDV}
            grouped
            todayDate={todayLocal()}
            isMobile={isMobile}
            onRestore={openRestoreModal}
            emptyMessage="La corbeille est vide."
          />
          {sortedRDV.length > visibleCount && (
            <Button
              variant="outline-secondary"
              className="w-100 mt-2"
              onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
            >
              Afficher plus ({sortedRDV.length - visibleCount} restants)
            </Button>
          )}
        </>
      )}

      {/* Modal restauration */}
      <Modal show={restoreModal} onHide={() => setRestoreModal(false)} centered>
        <Form onSubmit={confirmRestore}>
          <Modal.Header closeButton>
            <Modal.Title>Restaurer le rendez-vous</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <p>
              Vous allez restaurer le rendez-vous de{" "}
              <strong>{selectedRdv?.client}</strong>
              {selectedRdv?.vehicule && <> ({selectedRdv.vehicule} {selectedRdv.immatriculation})</>}.
              <br />
              Choisissez une nouvelle date :
            </p>
            <Form.Control
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              min={DATE_MIN}
              max={dateMax()}
              isInvalid={!!newDate && !isValidRdvDate(newDate)}
              required
            />
            <Form.Control.Feedback type="invalid">
              Date invalide : choisissez une date entre {DATE_MIN} et {dateMax()}.
            </Form.Control.Feedback>
          </Modal.Body>
          <Modal.Footer>
            <Button
              variant="secondary"
              onClick={() => setRestoreModal(false)}
              disabled={restoring}
            >
              Annuler
            </Button>
            <Button variant="success" type="submit" disabled={restoring}>
              {restoring && <Spinner size="sm" className="me-2" />}
              Restaurer
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Card>
  );
};

export default Corbeille;
