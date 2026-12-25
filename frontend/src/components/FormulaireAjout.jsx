import React, { useState } from "react";
import { Card, Form, Button, Row, Col, Spinner } from "react-bootstrap";
import { api } from "../api";
import { DATE_MIN, dateMax } from "../dates";
import { PHONE_PATTERN, formatImmatriculation } from "../format";
import { useNotify } from "../notify";
import { useSingleFlight } from "../useSingleFlight";
import TextareaAuto from "./TextareaAuto";

const EMPTY_FORM = {
  vehicule: "",
  immatriculation: "",
  client: "",
  telephone: "",
  prisePar: "",
  date: "",
  tarif: "",
  intervention: "",
  typeIntervention: "",
};

const FormulaireAjout = ({ onAdded }) => {
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [submitting, runOnce] = useSingleFlight();
  const notify = useNotify();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    runOnce(async () => {
      try {
        await api("/api/rdv", { method: "POST", body: formData });
        setFormData(EMPTY_FORM);
        notify("Rendez-vous ajouté.");
        onAdded();
      } catch (err) {
        notify("Ajout impossible : " + err.message, "danger");
      }
    });
  };

  return (
    <div style={{ width: "100%" }}>
      <Card className="mb-4 border-0" style={{ width: "100%" }}>
        <Card.Body>
          <Form onSubmit={handleSubmit}>
            {/* Ligne 1 */}
            <Row className="mb-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Véhicule</Form.Label>
                  <Form.Control
                    name="vehicule"
                    placeholder="Véhicule"
                    value={formData.vehicule}
                    onChange={handleChange}
                    required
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

            {/* Ligne 2 */}
            <Row className="mb-3">
              <Col md={4}>
                <Form.Group>
                  <Form.Label>Client</Form.Label>
                  <Form.Control
                    name="client"
                    placeholder="Nom du client"
                    value={formData.client}
                    onChange={handleChange}
                    required
                  />
                </Form.Group>
              </Col>

              <Col md={4}>
                <Form.Group>
                  <Form.Label>Numéro de téléphone</Form.Label>
                  <Form.Control
                    type="tel"
                    name="telephone"
                    placeholder="Ex: 06 12 34 56 78"
                    value={formData.telephone}
                    onChange={handleChange}
                    pattern={PHONE_PATTERN}
                    title="Numéro français : 06 12 34 56 78 ou +33 6 12 34 56 78"
                    required
                  />
                </Form.Group>
              </Col>

              <Col md={4}>
                <Form.Group>
                  <Form.Label>Personne qui a donné le rendez-vous</Form.Label>
                  <Form.Control
                    name="prisePar"
                    placeholder="Nom de la personne"
                    value={formData.prisePar}
                    onChange={handleChange}
                    required
                  />
                </Form.Group>
              </Col>
            </Row>

            {/* Intervention */}
            <Row className="mb-3">
              <Col md={12}>
                <Form.Group>
                  <Form.Label>Intervention</Form.Label>
                  <TextareaAuto
                    minRows={3}
                    name="intervention"
                    placeholder="Détail de l'intervention"
                    value={formData.intervention}
                    onChange={handleChange}
                    required
                  />
                </Form.Group>
              </Col>
            </Row>

            {/* Ligne 3 */}
            <Row className="mb-3">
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
                    placeholder="Montant"
                    value={formData.tarif}
                    onChange={handleChange}
                    min="0"
                    step="0.01"
                    required
                  />
                </Form.Group>
              </Col>
            </Row>

            {/* Type */}
            <Form.Group className="mb-4">
              <Form.Label>Type d’intervention</Form.Label>
              <Form.Select
                name="typeIntervention"
                value={formData.typeIntervention}
                onChange={handleChange}
              >
                <option value="">-- Sélectionner --</option>
                <option value="diagnostic">Diagnostic</option>
                <option value="mecanique">Mécanique</option>
              </Form.Select>
            </Form.Group>

            <div className="text-end">
              <Button variant="primary" type="submit" disabled={submitting}>
                {submitting && <Spinner size="sm" className="me-2" />}
                {submitting ? "Ajout en cours…" : "Ajouter le rendez-vous"}
              </Button>
            </div>
          </Form>
        </Card.Body>
      </Card>
    </div>
  );
};

export default FormulaireAjout;
