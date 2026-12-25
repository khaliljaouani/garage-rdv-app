// Page Devis / Facture — en maintenance pour l'instant.
// L'identifiant du RDV (#/documents/:rdvId) servira à pré-remplir le document.
import React from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "react-bootstrap";
import { FaArrowLeft, FaTools } from "react-icons/fa";
import Logo from "./Logo";

export default function DevisFacture() {
  const navigate = useNavigate();

  return (
    <div className="maintenance-page">
      <Logo size={180} className="maintenance-logo" />
      <h1 className="maintenance-title">Devis &amp; Factures</h1>
      <div className="maintenance-badge">
        <FaTools className="me-2" />
        Page en maintenance
      </div>
      <p className="maintenance-text">
        La rédaction des devis et des factures arrive bientôt.
        <br />
        Merci de votre patience.
      </p>
      <Button variant="outline-primary" onClick={() => navigate(-1)}>
        <FaArrowLeft className="me-2" />
        Retour aux rendez-vous
      </Button>
    </div>
  );
}
