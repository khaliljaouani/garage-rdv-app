import { createContext, useContext } from "react";

// notify("Message", "success" | "danger") — fourni par <NotificationsProvider>
export const NotifyContext = createContext(() => {});

export const useNotify = () => useContext(NotifyContext);
