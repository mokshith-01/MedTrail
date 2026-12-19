import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useSession } from "@/lib/session";
import { ensureSeeded, expireConsents, getDoctor, getHospitals } from "@/lib/api";

const DoctorContext = createContext(null);

export function DoctorProvider({ children }) {
  const { actorId } = useSession();
  const [doctor, setDoctor] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);

  const load = useCallback(async () => {
    await ensureSeeded();
    const [d, h] = await Promise.all([getDoctor(actorId), getHospitals()]);
    setDoctor(d);
    setHospitals(h);
    setLoading(false);
  }, [actorId]);

  useEffect(() => {
    let active = true;
    load().catch(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [load, version]);

  useEffect(() => {
    const tick = window.setInterval(() => {
      expireConsents().catch(() => {});
    }, 30000);
    return () => window.clearInterval(tick);
  }, []);

  const refresh = () => setVersion((v) => v + 1);

  const hospital = hospitals.find((h) => h.id === doctor?.hospitalId);

  const actor = useMemo(
    () => ({
      role: "doctor",
      doctorId: doctor?.id,
      label: doctor ? `${doctor.name} · ${hospital?.name || "Hospital"}` : "Doctor",
    }),
    [doctor, hospital],
  );

  const value = useMemo(
    () => ({ doctor, hospitals, hospital, actor, loading, refresh }),
    [doctor, hospitals, hospital, actor, loading],
  );

  return <DoctorContext.Provider value={value}>{children}</DoctorContext.Provider>;
}

export function useDoctor() {
  const ctx = useContext(DoctorContext);
  if (!ctx) throw new Error("useDoctor must be used inside DoctorProvider");
  return ctx;
}