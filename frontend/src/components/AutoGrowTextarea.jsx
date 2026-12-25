import React from "react";

/* ===== Texte multi-ligne en lecture seule =====
   Un simple <div> stylé comme un champ : la hauteur s'adapte toute seule,
   sans mesurer chaque ligne (l'ancien textarea bloquait la page avec
   des milliers de résultats). */
export default function AutoGrowTextarea({ value = "", className = "", style }) {
  return (
    <div
      className={`form-control ${className}`}
      style={{
        whiteSpace: "pre-wrap",
        textAlign: "left",
        minHeight: "calc(1.5em + 0.75rem + 2px)",
        ...style,
      }}
    >
      {value}
    </div>
  );
}
