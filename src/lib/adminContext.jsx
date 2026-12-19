import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useSession } from "@/lib/session";
import { ensureSeeded, getDoctors, getHospitals, getTickets } from "@/lib/api";

const AdminContext = createContext(null);

export function AdminProvider({ children }) {
  const { actorId } = useSession();
  const [hospitals, setHospitals] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);

  const load = useCallback(async () => {
    await ensureSeeded();
    const [h, d, t] = await Promise.all([getHospitals(), getDoctors(), getTickets()]);
    setHospitals(h);
    setDoctors(d);
    setTickets(t);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    load().catch(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [load, version]);

  const refresh = () => setVersion((v) => v + 1);

  const hospital = hospitals.find((h) => h.id === actorId) || hospitals[0] || null;

  const value = useMemo(
    () => ({ hospital, hospitals, doctors, tickets, loading, refresh }),
    [hospital, hospitals, doctors, tickets, loading],
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used inside AdminProvider");
  return ctx;
}
