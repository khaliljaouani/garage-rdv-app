// Corbeille.jsx
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Table,
  Button,
  Modal,
  Form,
  Card,
  Badge,
  Row,
  Col,
  Spinner,
} from "react-bootstrap";
import {
  FaTools,
  FaStethoscope,
  FaCar,
  FaCalendarAlt,
} from "react-icons/fa";
import AutoGrowTextarea from "./AutoGrowTextarea";
import { useNotify } from "../notify";
import { api, REFRESH_EVENT } from "../api";
import { DATE_MIN, dateMax, isValidRdvDate } from "../dates";
import { useSingleFlight } from "../useSingleFlight";

const Corbeille = () => {
  const [rdvs, setRdvs] = useState([]);
  const [restoreModal, setRestoreModal] = useState(false);
  const [selectedRdv, setSelectedRdv] = useState(null);
  const [newDate, setNewDate] = useState("");
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [restoring, runOnce] = useSingleFlight();
  const notify = useNotify();

  // compat colonnes (SQLite / Postgres)
  const getTypeIntervention = (rdv) =>
    rdv.typeIntervention ?? rdv.typeintervention ?? "";

  const getPrisPar = (rdv) => rdv.prisePar ?? rdv.prisepar ?? "";

  const getMoyenPaiement = (rdv) =>
    rdv.moyenPaiement ?? rdv.moyenpaiement ?? "";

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
        notify(`Rendez-vous de ${selectedRdv.client} restauré au ${newDate}.`);
        setRestoreModal(false);
        setSelectedRdv(null);
        await fetchDeletedRDV();
      } catch (err) {
        notify("Restauration impossible : " + err.message, "danger");
      }
    });
  };

  const renderBadge = (type) => {
    switch (type) {
      case "diagnostic":
        return (
          <Badge bg="info">
            <FaStethoscope className="me-1" /> Diagnostic
          </Badge>
        );
      case "mecanique":
        return (
          <Badge bg="warning" text="dark">
            <FaTools className="me-1" /> Mécanique
          </Badge>
        );
      default:
        return type;
    }
  };

  /* ========== Rendu mobile (cartes) ========== */
  const renderMobile = () => (
    <div className="d-flex flex-column gap-3">
      {rdvs.map((rdv) => (
        <Card key={rdv.id} className="app-mobile-card">
          <Card.Body>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <div>
                <div className="app-card-title d-flex align-items-center gap-2">
                  <FaCar />
                  <span>{rdv.vehicule || "Véhicule"}</span>
                </div>
                <small className="text-muted">
                  {rdv.immatriculation} • {rdv.client}
                </small>
              </div>
              <div className="text-end">
                <div className="app-mobile-chip mb-1">
                  <FaCalendarAlt className="me-1" />
                  {rdv.date}
                </div>
                <div>{renderBadge(getTypeIntervention(rdv))}</div>
              </div>
            </div>

            <div className="mb-2">
              <small className="text-muted">Intervention</small>
              <AutoGrowTextarea value={rdv.intervention} />
            </div>

            <Row className="mb-2">
              <Col xs={6}>
                <small className="text-muted d-block">Téléphone</small>
                <span>{rdv.telephone || "-"}</span>
              </Col>
              <Col xs={6} className="text-end">
                <small className="text-muted d-block">Tarif</small>
                <span>
                  {rdv.tarif != null && rdv.tarif !== ""
                    ? `${rdv.tarif} €`
                    : "-"}
                </span>
              </Col>
            </Row>

            <Row className="mb-2">
              <Col xs={6}>
                <small className="text-muted d-block">Pris par</small>
                <span>{getPrisPar(rdv) || "-"}</span>
              </Col>
              <Col xs={6} className="text-end">
                <small className="text-muted d-block">État</small>
                {rdv.etat === "termine" ? (
                  <Badge bg="success">
                    Payé ({getMoyenPaiement(rdv) || "?"})
                  </Badge>
                ) : (
                  <Badge bg="warning" text="dark">
                    En attente
                  </Badge>
                )}
              </Col>
            </Row>

            <div className="d-grid mt-2">
              <Button
                variant="success"
                size="sm"
                onClick={() => openRestoreModal(rdv)}
              >
                Restaurer
              </Button>
            </div>
          </Card.Body>
        </Card>
      ))}
    </div>
  );

  /* ========== Rendu desktop (table) ========== */
  const renderDesktop = () => (
    <Table bordered hover responsive className="text-center align-middle mt-3">
      <thead>
        <tr>
          <th>Véhicule</th>
          <th>Immatriculation</th>
          <th>Client</th>
          <th>Téléphone</th>
          <th>Intervention</th>
          <th>Tarif (€)</th>
          <th>Date</th>
          <th>Type</th>
          <th>Pris par</th>
          <th>État</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        {rdvs.map((rdv) => (
          <tr key={rdv.id}>
            <td>{rdv.vehicule}</td>
            <td>{rdv.immatriculation}</td>
            <td>{rdv.client}</td>
            <td>{rdv.telephone || "-"}</td>
            <td style={{ minWidth: 260 }}>
              <AutoGrowTextarea value={rdv.intervention} />
            </td>
            <td>
              {rdv.tarif != null && rdv.tarif !== "" ? `${rdv.tarif} €` : "-"}
            </td>
            <td>{rdv.date}</td>
            <td>{renderBadge(getTypeIntervention(rdv))}</td>
            <td>{getPrisPar(rdv) || "-"}</td>
            <td>
              {rdv.etat === "termine" ? (
                <Badge bg="success">
                  Payé ({getMoyenPaiement(rdv) || "?"})
                </Badge>
              ) : (
                <Badge bg="warning" text="dark">
                  En attente
                </Badge>
              )}
            </td>
            <td>
              <Button
                variant="success"
                size="sm"
                onClick={() => openRestoreModal(rdv)}
              >
                Restaurer
              </Button>
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );

  return (
    <Card className="p-3 app-card">
      <h3 className="mb-3">🗑️ Corbeille - Rendez-vous supprimés</h3>

      {loadError ? (
        <Alert variant="danger" className="d-flex justify-content-between align-items-center">
          <span>Impossible de charger la corbeille : {loadError}</span>
          <Button variant="outline-danger" size="sm" onClick={fetchDeletedRDV} disabled={loading}>
            Réessayer
          </Button>
        </Alert>
      ) : loading && rdvs.length === 0 ? (
        <div className="text-center text-muted my-3">
          <Spinner size="sm" className="me-2" />
          Chargement de la corbeille…
        </div>
      ) : rdvs.length === 0 ? (
        <p className="text-muted">Aucun rendez-vous dans la corbeille.</p>
      ) : isMobile ? (
        renderMobile()
      ) : (
        renderDesktop()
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
              <strong>{selectedRdv?.client}</strong>.<br />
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
