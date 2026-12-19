import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useSession } from "@/lib/session";
import { ensureSeeded, expireConsents, getPatients } from "@/lib/api";

const PatientContext = createContext(null);

export function PatientProvider({ children }) {
  const { role, actorId, profileId, set } = useSession();
  const [patients, setPatients] = useState([]);
  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);

  const load = useCallback(async () => {
    await ensureSeeded();
    const list = await getPatients();
    setPatients(list);
    const id = profileId || actorId;
    setPatient(list.find((p) => p.id === id) || list[0] || null);
    setLoading(false);
  }, [actorId, profileId]);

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

  const switchProfile = (id) => {
    set({ profileId: id });
  };

  const refresh = () => setVersion((v) => v + 1);

  const actor = useMemo(
    () => ({
      role: "patient",
      patientId: patient?.id,
      label: patient?.name || "Patient",
    }),
    [patient],
  );

  const value = useMemo(
    () => ({
      patient,
      patients,
      actor,
      loading,
      role,
      dependents: patients.filter((p) => (patient?.dependentIds || []).includes(p.id)),
      family: patients.filter((p) => p.id === patient?.id || (patient?.dependentIds || []).includes(p.id)),
      switchProfile,
      refresh,
    }),
    [patient, patients, actor, loading, role, switchProfile],
  );

  return <PatientContext.Provider value={value}>{children}</PatientContext.Provider>;
}

export function usePatient() {
  const ctx = useContext(PatientContext);
  if (!ctx) throw new Error("usePatient must be used inside PatientProvider");
  return ctx;
}