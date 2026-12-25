import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter as Router, Routes, Route, Link } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';

import './styles.css';

import App from './App.jsx';
import Corbeille from './components/Corbeille.jsx';
import FicheClient from './components/FicheClient.jsx';
import DevisFacture from './components/DevisFacture.jsx';
import { NotificationsProvider } from './components/Notifications.jsx';
import { REFRESH_EVENT } from './api.js';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <NotificationsProvider>
      <Router>
        {/* Barre du haut */}
        <div className="app-topbar p-3 bg-light border-bottom mb-3 d-flex justify-content-between align-items-center">

          {/* Liens de navigation */}
          <nav className="d-flex gap-3">
            <Link to="/" className="text-decoration-none">🏠 Accueil</Link>
            <Link to="/corbeille" className="text-decoration-none">🗑️ Corbeille</Link>
          </nav>

          {/* 🔄 Recharge les données de la page, sans recharger toute l'appli */}
          <button
            className="btn-refresh-right"
            onClick={() => window.dispatchEvent(new Event(REFRESH_EVENT))}
            title="Rafraîchir les données"
          >
            <i className="bi bi-arrow-repeat"></i>
          </button>
        </div>

        {/* Routes */}
        <Routes>
          <Route path="/" element={<App />} />
          <Route path="/corbeille" element={<Corbeille />} />
          <Route path="/client/:id" element={<FicheClient mode="client" />} />
          <Route path="/vehicule/:id" element={<FicheClient mode="vehicule" />} />
          <Route path="/documents/:rdvId" element={<DevisFacture />} />
        </Routes>
      </Router>
    </NotificationsProvider>
  </StrictMode>
);
