import React, { useLayoutEffect, useRef } from "react";
import { Form } from "react-bootstrap";

/* Zone de texte modifiable dont la hauteur suit le contenu
   (à l'ouverture et pendant la saisie), sans barre de défilement. */
export default function TextareaAuto({ value, minRows = 2, style, ...props }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = el.scrollHeight + 2 + "px"; // + bordures
  }, [value]);

  return (
    <Form.Control
      as="textarea"
      ref={ref}
      rows={minRows}
      value={value}
      style={{ overflow: "hidden", resize: "none", ...style }}
      {...props}
    />
  );
}
