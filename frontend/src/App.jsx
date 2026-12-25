import React, { useCallback, useEffect, useState, useMemo, useDeferredValue } from "react";
import {
  Alert,
  Container,
  Button,
  Modal,
  Form,
  Card,
  Row,
  Col,
  Spinner,
} from "react-bootstrap";
import FormulaireAjout from "./components/FormulaireAjout";
import ModalEditionRDV from "./components/ModalEditionRDV";
import RdvList, { RdvSummary } from "./components/RdvList";
import { useNotify } from "./notify";
import { api, REFRESH_EVENT } from "./api";
import { todayLocal } from "./dates";
import { PAIEMENT_LABEL, formatDayLong, formatEuro } from "./format";
import { useSingleFlight } from "./useSingleFlight";
import { useSessionState } from "./useSessionState";

// Nombre de lignes affichées à la fois (bouton « Afficher plus » pour la suite)
const PAGE_SIZE = 100;

const App = () => {
  const [rdvs, setRdvs] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  // Filtres mémorisés : en revenant d'une fiche, la liste est comme on l'a laissée
  const [search, setSearch] = useSessionState("liste.search", "");
  const [selectedDate, setSelectedDate] = useSessionState("liste.date", todayLocal);
  const [selectedType, setSelectedType] = useSessionState("liste.type", "tous");
  const [sortConfig, setSortConfig] = useSessionState("liste.tri", { key: null, direction: "asc" });
  const [editModalRdv, setEditModalRdv] = useState(null);
  const [confirmModal, setConfirmModal] = useState(false);
  const [selectedPaiement, setSelectedPaiement] = useState("");
  const [selectedRdv, setSelectedRdv] = useState(null);
  const [filteredMode, setFilteredMode] = useSessionState("liste.mode", null);
  const [deleteModal, setDeleteModal] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [actionPending, runOnce] = useSingleFlight();
  const notify = useNotify();

  // helpers compat champs DB
  const getTypeIntervention = (rdv) =>
    rdv.typeIntervention ?? rdv.typeintervention ?? "";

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
  // Données prêtes : pas d'erreur, et pas le tout premier chargement
  const dataReady = !loadError && !(loading && rdvs.length === 0);
  // Un seul jour affiché (ni recherche, ni « tous les jours ») : son en-tête
  // reste visible même s'il n'a aucun rendez-vous
  const singleDay = !filteredMode && !deferredSearch.trim() && selectedDate ? selectedDate : null;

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
        notify(`Paiement ${(PAIEMENT_LABEL[selectedPaiement] || selectedPaiement).toLowerCase()} de ${formatEuro(selectedRdv.tarif)} enregistré pour ${selectedRdv.client}.`);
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
          Encaisser <strong>{formatEuro(selectedRdv?.tarif)}</strong> en{" "}
          <strong>{(PAIEMENT_LABEL[selectedPaiement] || selectedPaiement).toLowerCase()}</strong> pour{" "}
          <strong>{selectedRdv?.client}</strong>
          {selectedRdv?.vehicule && <> ({selectedRdv.vehicule} {selectedRdv.immatriculation})</>} ?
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
          <strong>{formatDayLong(selectedRdv?.date)}</strong> ?<br />
          <span className="text-muted small">Il pourra être restauré depuis la corbeille.</span>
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
          <Row className="mb-2 mb-md-3 g-2">
            <Col xs={12} md={6}>
              <Form.Control
                placeholder="Nom, véhicule, immatriculation ou téléphone"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </Col>
            <Col xs={7} md={3}>
              <Form.Control
                type="date"
                aria-label="Date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </Col>
            <Col xs={5} md={3}>
              <Button className="w-100 app-filter-btn" variant="dark" onClick={resetFilter}>
                Réinitialiser
              </Button>
            </Col>
          </Row>

          {/* Navigation jours (libellés courts sur mobile) */}
          <Row className="mb-2 mb-md-3 g-2">
            <Col xs={4}>
              <Button
                variant="outline-primary"
                className="w-100 app-filter-btn"
                onClick={showAllPreviousDays}
                aria-label="Tous les jours précédents"
              >
                ← <span className="d-none d-md-inline">Tous les jours précédents</span>
                <span className="d-md-none">Précédents</span>
              </Button>
            </Col>
            <Col xs={4}>
              <Button
                variant="outline-secondary"
                className="w-100 app-filter-btn"
                onClick={goToToday}
              >
                Aujourd&apos;hui
              </Button>
            </Col>
            <Col xs={4}>
              <Button
                variant="outline-primary"
                className="w-100 app-filter-btn"
                onClick={showAllNextDays}
                aria-label="Tous les jours suivants"
              >
                <span className="d-none d-md-inline">Tous les jours suivants</span>
                <span className="d-md-none">Suivants</span> →
              </Button>
            </Col>
          </Row>

          {/* Filtres type */}
          <div className="d-flex gap-2 mb-3">
            <Button
              variant={selectedType === "diagnostic" ? "info" : "outline-info"}
              className="w-100 app-filter-btn"
              onClick={() => setSelectedType("diagnostic")}
            >
              Diagnostic
            </Button>
            <Button
              variant={selectedType === "mecanique" ? "warning" : "outline-warning"}
              className="w-100 app-filter-btn"
              onClick={() => setSelectedType("mecanique")}
            >
              Mécanique
            </Button>
            <Button
              variant={selectedType === "tous" ? "dark" : "outline-dark"}
              className="w-100 app-filter-btn"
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

          {/* Desktop vs Mobile */}
          {/* Synthèse et tableau toujours visibles une fois les données chargées,
              même pour une journée vide (0 RDV, 0 €) */}
          {dataReady && <RdvSummary rdvs={sortedRDV} />}

          <div style={{ opacity: isSearching ? 0.6 : 1 }}>
            {dataReady && (
              <RdvList
                emptyDay={singleDay}
                emptyMessage={
                  deferredSearch.trim()
                    ? `Aucun rendez-vous ne correspond à « ${deferredSearch.trim()} ».`
                    : singleDay
                      ? "Aucun rendez-vous ce jour-là."
                      : "Aucun rendez-vous pour cette sélection."
                }
                rdvs={visibleRDV}
                allRdvs={sortedRDV}
                grouped={!sortConfig.key || sortConfig.key === "date"}
                todayDate={todayDate}
                isMobile={isMobile}
                sortConfig={sortConfig}
                onSort={handleSort}
                onPay={openPaiementModal}
                onEdit={setEditModalRdv}
                onDelete={openDeleteModal}
              />
            )}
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
