import React, { useCallback, useEffect, useState, useMemo, useDeferredValue } from "react";
import {
  Alert,
  Container,
  Button,
  Table,
  Modal,
  Form,
  Card,
  Badge,
  Row,
  Col,
  Spinner,
} from "react-bootstrap";
import {
  FaSortUp,
  FaSortDown,
  FaTools,
  FaStethoscope,
  FaMoneyBillWave,
  FaCreditCard,
  FaPencilAlt,
  FaTrash,
  FaCar,
  FaCalendarAlt,
} from "react-icons/fa";
import FormulaireAjout from "./components/FormulaireAjout";
import ModalEditionRDV from "./components/ModalEditionRDV";
import AutoGrowTextarea from "./components/AutoGrowTextarea";
import { useNotify } from "./notify";
import { api, REFRESH_EVENT } from "./api";
import { todayLocal } from "./dates";
import { useSingleFlight } from "./useSingleFlight";

// Nombre de lignes affichées à la fois (bouton « Afficher plus » pour la suite)
const PAGE_SIZE = 100;

const App = () => {
  const [rdvs, setRdvs] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedDate, setSelectedDate] = useState(todayLocal);
  const [selectedType, setSelectedType] = useState("tous");
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });
  const [editModalRdv, setEditModalRdv] = useState(null);
  const [confirmModal, setConfirmModal] = useState(false);
  const [selectedPaiement, setSelectedPaiement] = useState("");
  const [selectedRdv, setSelectedRdv] = useState(null);
  const [filteredMode, setFilteredMode] = useState(null);
  const [deleteModal, setDeleteModal] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [actionPending, runOnce] = useSingleFlight();
  const notify = useNotify();

  // helpers compat champs DB
  const getTypeIntervention = (rdv) =>
    rdv.typeIntervention ?? rdv.typeintervention ?? "";

  const getPrisPar = (rdv) => rdv.prisePar ?? rdv.prisepar ?? "";

  const getMoyenPaiement = (rdv) =>
    rdv.moyenPaiement ?? rdv.moyenpaiement ?? "";

  // détecter mobile / desktop
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Une erreur de chargement est affichée : une liste vide ne doit pas
  // faire croire qu'il n'y a aucun rendez-vous.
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

  const todayDate = todayLocal();

  // La saisie reste fluide : le filtrage suit avec un léger décalage
  const deferredSearch = useDeferredValue(search);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Revenir aux premières lignes dès qu'un filtre change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [deferredSearch, selectedDate, selectedType, filteredMode, sortConfig]);

  // Filtrage + tri recalculés seulement quand les données ou filtres changent
  const sortedRDV = useMemo(() => {
    const searchLower = deferredSearch.trim().toLowerCase();
    let filteredRDV;
    if (searchLower !== "") {
      filteredRDV = rdvs.filter((rdv) => {
        const matchSearch = `${rdv.client} ${rdv.vehicule} ${
          rdv.immatriculation
        } ${rdv.telephone || ""}`
          .toLowerCase()
          .includes(searchLower);
        const typeField = getTypeIntervention(rdv);
        const matchType = selectedType === "tous" || typeField === selectedType;
        return matchSearch && matchType && rdv.deleted !== 1;
      });
    } else {
      filteredRDV = rdvs.filter((rdv) => {
        const typeField = getTypeIntervention(rdv);
        const matchType = selectedType === "tous" || typeField === selectedType;
        if (filteredMode === "previous")
          return matchType && rdv.date < todayDate && rdv.deleted !== 1;
        if (filteredMode === "next")
          return matchType && rdv.date > todayDate && rdv.deleted !== 1;
        return matchType && rdv.date === selectedDate && rdv.deleted !== 1;
      });
    }

    // Tri
    return filteredRDV.sort((a, b) => {
      if (!sortConfig.key) {
        if (a.date >= todayDate && b.date >= todayDate) {
          return new Date(a.date) - new Date(b.date);
        }
        if (a.date < todayDate && b.date < todayDate) {
          return new Date(b.date) - new Date(a.date);
        }
        return a.date >= todayDate ? -1 : 1;
      }

      if (sortConfig.key === "etat") {
        const order = { en_attente: 0, termine: 1 };
        const valA = order[a.etat] ?? 0;
        const valB = order[b.etat] ?? 0;
        return sortConfig.direction === "asc" ? valA - valB : valB - valA;
      }

      if (sortConfig.key === "tarif") {
        return sortConfig.direction === "asc"
          ? (a.tarif || 0) - (b.tarif || 0)
          : (b.tarif || 0) - (a.tarif || 0);
      }

      if (sortConfig.key === "date") {
        return sortConfig.direction === "asc"
          ? new Date(a.date) - new Date(b.date)
          : new Date(b.date) - new Date(a.date);
      }

      const valA = a[sortConfig.key] ?? "";
      const valB = b[sortConfig.key] ?? "";
      return sortConfig.direction === "asc"
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [rdvs, deferredSearch, selectedDate, selectedType, filteredMode, sortConfig, todayDate]);

  const visibleRDV = sortedRDV.slice(0, visibleCount);
  const isSearching = search !== deferredSearch;

  const renderSortIcon = (key) => {
    if (sortConfig.key !== key) return null;
    return sortConfig.direction === "asc" ? <FaSortUp /> : <FaSortDown />;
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

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction:
        prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  const showAllPreviousDays = () => {
    setFilteredMode("previous");
    setSelectedDate("");
  };

  const showAllNextDays = () => {
    setFilteredMode("next");
    setSelectedDate("");
  };

  const goToToday = () => {
    setFilteredMode(null);
    setSelectedDate(todayLocal());
  };

  const resetFilter = () => {
    setSearch("");
    setSelectedDate(todayLocal());
    setSelectedType("tous");
    setFilteredMode(null);
    setSortConfig({ key: null, direction: "asc" });
  };

  const openPaiementModal = (rdv, moyen) => {
    setSelectedRdv(rdv);
    setSelectedPaiement(moyen);
    setConfirmModal(true);
  };

  // Paiement et suppression : bouton bloqué pendant l'envoi (pas de double-clic),
  // et une réponse d'erreur du serveur n'est plus prise pour un succès.
  const confirmPaiement = () => {
    if (!selectedRdv) return;
    runOnce(async () => {
      try {
        await api(`/api/rdv/${selectedRdv.id}/terminer`, {
          method: "PATCH",
          body: { moyenPaiement: selectedPaiement },
        });
        notify(`Paiement ${selectedPaiement} enregistré pour ${selectedRdv.client}.`);
        setConfirmModal(false);
        setSelectedRdv(null);
        fetchRDV();
      } catch (err) {
        notify("Paiement non enregistré : " + err.message, "danger");
      }
    });
  };

  const openDeleteModal = (rdv) => {
    setSelectedRdv(rdv);
    setDeleteModal(true);
  };

  const confirmDelete = () => {
    if (!selectedRdv) return;
    runOnce(async () => {
      try {
        await api(`/api/rdv/${selectedRdv.id}/supprimer`, { method: "PATCH" });
        notify("Rendez-vous déplacé dans la corbeille.");
        setDeleteModal(false);
        setSelectedRdv(null);
        fetchRDV();
      } catch (err) {
        notify("Suppression impossible : " + err.message, "danger");
      }
    });
  };

  /* ============= Rendu mobile (cartes) ============= */
  const renderMobileList = () => (
    <div>
      {visibleRDV.map((rdv) => (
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
                <span>{rdv.tarif != null ? `${rdv.tarif} €` : "-"}</span>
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

            {rdv.etat !== "termine" ? (
              <div className="d-grid gap-2 mt-2">
                <div className="d-flex gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    className="flex-fill"
                    onClick={() => openPaiementModal(rdv, "espèces")}
                  >
                    <FaMoneyBillWave className="me-1" /> Espèces
                  </Button>
                  <Button
                    size="sm"
                    variant="info"
                    className="flex-fill"
                    onClick={() => openPaiementModal(rdv, "carte bleue")}
                  >
                    <FaCreditCard className="me-1" /> Carte
                  </Button>
                </div>
                <div className="d-flex gap-2">
                  <Button
                    size="sm"
                    variant="warning"
                    className="flex-fill"
                    onClick={() => setEditModalRdv(rdv)}
                  >
                    <FaPencilAlt />
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    className="flex-fill"
                    onClick={() => openDeleteModal(rdv)}
                  >
                    <FaTrash />
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center text-muted mt-2">—</div>
            )}
          </Card.Body>
        </Card>
      ))}
    </div>
  );

  /* ============= Rendu desktop (tableau) ============= */
  const renderDesktopTable = () => (
    <Table bordered hover responsive className="text-center">
      <thead>
        <tr>
          <th onClick={() => handleSort("vehicule")} style={{ cursor: "pointer" }}>
            Véhicule {renderSortIcon("vehicule")}
          </th>
          <th
            onClick={() => handleSort("immatriculation")}
            style={{ cursor: "pointer" }}
          >
            Immatriculation {renderSortIcon("immatriculation")}
          </th>
          <th onClick={() => handleSort("client")} style={{ cursor: "pointer" }}>
            Client {renderSortIcon("client")}
          </th>
          <th>Téléphone</th>
          <th style={{ width: 320 }}>Intervention</th>
          <th onClick={() => handleSort("tarif")} style={{ cursor: "pointer" }}>
            Tarif (€) {renderSortIcon("tarif")}
          </th>
          <th onClick={() => handleSort("date")} style={{ cursor: "pointer" }}>
            Date {renderSortIcon("date")}
          </th>
          <th>Type</th>
          <th>Pris par</th>
          <th onClick={() => handleSort("etat")} style={{ cursor: "pointer" }}>
            État {renderSortIcon("etat")}
          </th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        {visibleRDV.map((rdv) => (
          <tr
            key={rdv.id}
            className={rdv.etat === "termine" ? "table-success" : ""}
          >
            <td className="align-top">{rdv.vehicule}</td>
            <td className="align-top">{rdv.immatriculation}</td>
            <td className="align-top">{rdv.client}</td>
            <td className="align-top">{rdv.telephone || "-"}</td>
            <td className="align-top" style={{ minWidth: 320, maxWidth: 320 }}>
              <AutoGrowTextarea value={rdv.intervention} />
            </td>
            <td className="align-top">
              {rdv.tarif != null ? `${rdv.tarif} €` : "-"}
            </td>
            <td className="align-top">{rdv.date}</td>
            <td className="align-top">
              {renderBadge(getTypeIntervention(rdv))}
            </td>
            <td className="align-top">{getPrisPar(rdv) || "-"}</td>
            <td className="align-top">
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
            <td className="align-top">
              {rdv.etat !== "termine" ? (
                <div className="d-grid gap-1">
                  <div className="d-flex justify-content-center gap-1">
                    <Button
                      size="sm"
                      variant="primary"
                      className="w-100"
                      onClick={() => openPaiementModal(rdv, "espèces")}
                    >
                      <FaMoneyBillWave className="me-1" /> Espèces
                    </Button>
                    <Button
                      size="sm"
                      variant="info"
                      className="w-100"
                      onClick={() => openPaiementModal(rdv, "carte bleue")}
                    >
                      <FaCreditCard className="me-1" /> Carte
                    </Button>
                  </div>
                  <div className="d-flex justify-content-center gap-1">
                    <Button
                      size="sm"
                      variant="warning"
                      className="w-100"
                      onClick={() => setEditModalRdv(rdv)}
                    >
                      <FaPencilAlt />
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      className="w-100"
                      onClick={() => openDeleteModal(rdv)}
                    >
                      <FaTrash />
                    </Button>
                  </div>
                </div>
              ) : (
                <span className="text-muted">—</span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );

  return (
    <Container fluid className="p-3 p-md-4">
      <Button
        className="mb-3 w-100 app-header-button"
        onClick={() => setModalOpen(true)}
      >
        Prendre un rendez-vous
      </Button>

      {/* Modal ajout */}
      <Modal show={modalOpen} onHide={() => setModalOpen(false)} centered size="xl">
        <Modal.Header closeButton>
          <Modal.Title>Ajouter un rendez-vous</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <FormulaireAjout
            onAdded={() => {
              fetchRDV();
              setModalOpen(false);
            }}
          />
        </Modal.Body>
      </Modal>

      {/* Modal édition */}
      {editModalRdv && (
        <ModalEditionRDV
          rdv={editModalRdv}
          onClose={() => setEditModalRdv(null)}
          onUpdated={() => {
            fetchRDV();
            setEditModalRdv(null);
          }}
        />
      )}

      {/* Modal paiement */}
      <Modal show={confirmModal} onHide={() => setConfirmModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Confirmation de paiement</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Confirmer le paiement <strong>{selectedPaiement}</strong> pour{" "}
          <strong>{selectedRdv?.client}</strong> ?
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => setConfirmModal(false)}
            disabled={actionPending}
          >
            Annuler
          </Button>
          <Button variant="success" onClick={confirmPaiement} disabled={actionPending}>
            {actionPending && <Spinner size="sm" className="me-2" />}
            Confirmer
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Modal suppression */}
      <Modal show={deleteModal} onHide={() => setDeleteModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Confirmation de suppression</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Voulez-vous vraiment supprimer le rendez-vous de{" "}
          <strong>{selectedRdv?.client}</strong> prévu le{" "}
          <strong>{selectedRdv?.date}</strong> ?
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => setDeleteModal(false)}
            disabled={actionPending}
          >
            Annuler
          </Button>
          <Button variant="danger" onClick={confirmDelete} disabled={actionPending}>
            {actionPending && <Spinner size="sm" className="me-2" />}
            Supprimer
          </Button>
        </Modal.Footer>
      </Modal>

      <Card className="app-card">
        <Card.Body>
          <Card.Title className="mb-3 app-section-title">
            Liste des rendez-vous
          </Card.Title>

          {/* Barre de recherche */}
          <Row className="mb-3 g-2">
            <Col md={6}>
              <Form.Control
                placeholder="Nom, véhicule, immatriculation ou téléphone"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </Col>
            <Col md={3}>
              <Form.Control
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </Col>
            <Col md={3}>
              <Button className="w-100" variant="dark" onClick={resetFilter}>
                Réinitialiser
              </Button>
            </Col>
          </Row>

          {/* Navigation jours */}
          <Row className="mb-3 g-2">
            <Col xs={12} md={4}>
              <Button
                variant="outline-primary"
                className="w-100"
                onClick={showAllPreviousDays}
              >
                ← Tous les jours précédents
              </Button>
            </Col>
            <Col xs={12} md={4}>
              <Button
                variant="outline-secondary"
                className="w-100"
                onClick={goToToday}
              >
                Aujourd&apos;hui
              </Button>
            </Col>
            <Col xs={12} md={4}>
              <Button
                variant="outline-primary"
                className="w-100"
                onClick={showAllNextDays}
              >
                Tous les jours suivants →
              </Button>
            </Col>
          </Row>

          {/* Filtres type */}
          <div className="d-flex flex-column flex-md-row gap-2 mb-3">
            <Button
              variant={selectedType === "diagnostic" ? "info" : "outline-info"}
              className="w-100"
              onClick={() => setSelectedType("diagnostic")}
            >
              Diagnostic
            </Button>
            <Button
              variant={selectedType === "mecanique" ? "warning" : "outline-warning"}
              className="w-100"
              onClick={() => setSelectedType("mecanique")}
            >
              Mécanique
            </Button>
            <Button
              variant={selectedType === "tous" ? "dark" : "outline-dark"}
              className="w-100"
              onClick={() => setSelectedType("tous")}
            >
              Tous
            </Button>
          </div>

          {/* État du chargement : erreur visible plutôt qu'une liste vide */}
          {loadError && (
            <Alert variant="danger" className="d-flex justify-content-between align-items-center">
              <span>
                Impossible de charger les rendez-vous : {loadError}
              </span>
              <Button variant="outline-danger" size="sm" onClick={fetchRDV} disabled={loading}>
                Réessayer
              </Button>
            </Alert>
          )}
          {loading && (
            <div className="text-center text-muted my-3">
              <Spinner size="sm" className="me-2" />
              Chargement des rendez-vous…
            </div>
          )}
          {!loading && !loadError && sortedRDV.length === 0 && (
            <p className="text-center text-muted my-3">
              Aucun rendez-vous pour cette sélection.
            </p>
          )}

          {/* Desktop vs Mobile */}
          <div style={{ opacity: isSearching ? 0.6 : 1 }}>
            {isMobile ? renderMobileList() : renderDesktopTable()}
          </div>

          {sortedRDV.length > visibleCount && (
            <Button
              variant="outline-secondary"
              className="w-100 mt-2"
              onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
            >
              Afficher plus ({sortedRDV.length - visibleCount} restants)
            </Button>
          )}
        </Card.Body>
      </Card>
    </Container>
  );
};

export default App;
