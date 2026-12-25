import React, { useCallback, useState } from "react";
import { Toast, ToastContainer } from "react-bootstrap";
import { NotifyContext } from "../notify";

// Notifications discrètes (remplacent les alert()) : notify("Message", "success" | "danger").

export function NotificationsProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, variant = "success") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, variant }]);
  }, []);

  const remove = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));

  return (
    <NotifyContext.Provider value={notify}>
      {children}
      <ToastContainer position="bottom-end" className="p-3" style={{ zIndex: 2000 }}>
        {toasts.map((t) => (
          <Toast
            key={t.id}
            bg={t.variant}
            onClose={() => remove(t.id)}
            delay={t.variant === "danger" ? 8000 : 3000}
            autohide
          >
            <Toast.Body className="text-white">{t.message}</Toast.Body>
          </Toast>
        ))}
      </ToastContainer>
    </NotifyContext.Provider>
  );
}
