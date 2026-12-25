import React, { useEffect, useState } from "react";
import { Modal, Button, Form, Row, Col, Spinner } from "react-bootstrap";
import { api } from "../api";
import { DATE_MIN, dateMax } from "../dates";
import { formatImmatriculation } from "../format";
import { useNotify } from "../notify";
import { useSingleFlight } from "../useSingleFlight";

const ModalEditionRDV = ({ rdv, onClose, onUpdated }) => {
  const [formData, setFormData] = useState(null);
  const [submitting, runOnce] = useSingleFlight();
  const notify = useNotify();

  useEffect(() => {
    if (rdv) {
      setFormData({
        vehicule: rdv.vehicule || "",
        immatriculation: rdv.immatriculation || "",
        client: rdv.client || "",
        telephone: rdv.telephone || "",
        intervention: rdv.intervention || "",
        tarif: rdv.tarif ?? "",
        date: rdv.date || "",
        prisePar: rdv.prisePar || rdv.prisepar || "",
        typeIntervention: rdv.typeIntervention || rdv.typeintervention || "",
      });
    }
  }, [rdv]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    runOnce(async () => {
      try {
        await api(`/api/rdv/${rdv.id}`, { method: "PUT", body: formData });
        notify("Rendez-vous modifié.");
        onUpdated();
        onClose();
      } catch (err) {
        notify("Modification impossible : " + err.message, "danger");
      }
    });
  };

  if (!formData) return null;

  return (
    <Modal show={!!rdv} onHide={onClose} size="xl" centered>
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>Modifier un rendez-vous</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Row className="mb-2">
            <Col md={6}>
              <Form.Group>
                <Form.Label>Véhicule</Form.Label>
                <Form.Control
                  name="vehicule"
                  value={formData.vehicule}
                  onChange={handleChange}
                />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group>
                <Form.Label>Immatriculation</Form.Label>
                <Form.Control
                  name="immatriculation"
                  placeholder="Ex: AZ-123-ET"
                  value={formData.immatriculation}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      immatriculation: formatImmatriculation(e.target.value),
                    }))
                  }
                  required
                />
              </Form.Group>
            </Col>
          </Row>

          <Row className="mb-2">
            <Col md={4}>
              <Form.Group>
                <Form.Label>Client</Form.Label>
                <Form.Control
                  name="client"
                  value={formData.client}
                  onChange={handleChange}
                />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group>
                <Form.Label>Numéro de téléphone</Form.Label>
                <Form.Control
                  name="telephone"
                  type="tel"
                  value={formData.telephone}
                  onChange={handleChange}
                />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group>
                <Form.Label>Personne qui a donné le rendez-vous</Form.Label>
                <Form.Control
                  name="prisePar"
                  value={formData.prisePar}
                  onChange={handleChange}
                />
              </Form.Group>
            </Col>
          </Row>

          <Form.Group className="mb-3">
            <Form.Label>Intervention</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              name="intervention"
              value={formData.intervention}
              onChange={handleChange}
            />
          </Form.Group>

          <Row className="mb-2">
            <Col md={6}>
              <Form.Group>
                <Form.Label>Date</Form.Label>
                <Form.Control
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  min={DATE_MIN}
                  max={dateMax()}
                  required
                />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group>
                <Form.Label>Tarif (€)</Form.Label>
                <Form.Control
                  type="number"
                  name="tarif"
                  value={formData.tarif}
                  onChange={handleChange}
                  min="0"
                  step="0.01"
                />
              </Form.Group>
            </Col>
          </Row>

          <Form.Group className="mb-4">
            <Form.Label>Type d’intervention</Form.Label>
            <Form.Select
              name="typeIntervention"
              value={formData.typeIntervention || ""}
              onChange={handleChange}
            >
              <option value="">-- Sélectionner --</option>
              <option value="diagnostic">Diagnostic</option>
              <option value="mecanique">Mécanique</option>
            </Form.Select>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Annuler
          </Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting && <Spinner size="sm" className="me-2" />}
            {submitting ? "Enregistrement…" : "Modifier"}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};

export default ModalEditionRDV;
