import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertCircle, ArrowRight, CalendarDays, Stethoscope, Ticket as TicketIcon } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAdmin } from "@/lib/adminContext";
import { getAppointmentsForDoctor } from "@/lib/api";
import { countBy } from "@/lib/analytics";
import { fmtTime } from "@/lib/format";
import { Loader, PageHeader, Pill, SectionCard, Stat, StatusPill } from "@/components/common/Primitives";

export const Route = createFileRoute("/a/home")({
  head: () => ({ meta: [{ title: "Overview — Meditrail" }] }),
  component: AdminHome,
});

function AdminHome() {
  const { hospital, doctors, tickets, loading } = useAdmin();
  const [encounters, setEncounters] = useState([]);
  const [appointments, setAppointments] = useState([]);

  useEffect(() => {
    if (!hospital?.id) return;
    let active = true;
    base44.entities.Encounter
      .filter({ hospitalId: hospital.id }, { sort: "-date", limit: 200 })
      .then((page) => active && setEncounters(page.items || page));
    (async () => {
      const all = [];
      for (const d of doctors) {
        const list = await getAppointmentsForDoctor(d.id);
        all.push(...list.filter((a) => a.hospitalId === hospital.id));
      }
      if (active) setAppointments(all);
    })();
    return () => {
      active = false;
    };
  }, [hospital?.id, doctors]);

  const visitsByDay = useMemo(() => {
    const days = [];
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toDateString();
      days.push({
        label: d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
        visits: encounters.filter((e) => new Date(e.date).toDateString() === key).length,
      });
    }
    return days;
  }, [encounters]);

  const byDepartment = useMemo(() => {
    const counts = countBy(
      encounters.map((e) => ({
        department: doctors.find((d) => d.id === e.doctorId)?.department || "General Medicine",
      })),
      "department",
    );
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [encounters, doctors]);

  if (loading) return <Loader label="Loading the hospital workspace…" />;

  const today = new Date().toDateString();
  const todayAppointments = appointments.filter(
    (a) => new Date(a.start).toDateString() === today && a.status !== "cancelled",
  );
  const weekAgo = Date.now() - 7 * 864e5;
  const seenThisWeek = encounters.filter((e) => new Date(e.date).getTime() >= weekAgo).length;
  const pendingDoctors = doctors.filter((d) => d.status === "pending");
  const openTickets = tickets.filter((t) => t.status !== "resolved");

  return (
    <div>
      <PageHeader
        title={hospital.name}
        subtitle={`${hospital.city} · ${hospital.regNo} · ${doctors.length} doctors across ${(hospital.departments || []).length} departments`}
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Stat label="Seen this week" value={seenThisWeek} hint="consultations recorded" />
        <Stat label="Today" value={todayAppointments.length} hint="appointments" />
        <Stat
          label="Active doctors"
          value={doctors.filter((d) => d.status === "verified").length}
          hint={`${pendingDoctors.length} pending`}
        />
        <Stat label="Open tickets" value={openTickets.length} hint="patient support" tone="orange" />
        <Stat label="Departments" value={(hospital.departments || []).length} hint="active" />
      </div>

      {pendingDoctors.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-orange/50 bg-orange-100 px-4 py-3">
          <AlertCircle className="h-4 w-4 text-ink" />
          <p className="flex-1 text-[12.5px] font-medium text-ink">
            {pendingDoctors.length} doctor verification{pendingDoctors.length > 1 ? "s" : ""} waiting
            for review.
          </p>
          <Link to="/a/doctors" className="text-[12px] font-semibold text-ink underline">
            Review
          </Link>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <SectionCard title="Visits, last 14 days">
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={visitsByDay} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid stroke="#D8E3E2" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 9.5, fill: "#5B6464" }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#5B6464" }} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #D8E3E2", fontSize: 12 }} />
                <Bar dataKey="visits" fill="#10534F" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="By department">
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byDepartment} layout="vertical" margin={{ top: 4, right: 12, left: 40, bottom: 0 }}>
                <XAxis type="number" tick={{ fontSize: 10, fill: "#5B6464" }} tickLine={false} axisLine={false} allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 9.5, fill: "#5B6464" }}
                  tickLine={false}
                  axisLine={false}
                  width={80}
                />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #D8E3E2", fontSize: 12 }} />
                <Bar dataKey="value" fill="#43C5C2" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <SectionCard title="Today's appointments" action={<Link to="/a/doctors" className="text-[12px] font-semibold text-teal">Doctors</Link>}>
          {todayAppointments.length === 0 ? (
            <p className="flex items-center gap-2 py-4 text-[12.5px] text-ink-500">
              <CalendarDays className="h-4 w-4" /> Nothing booked today.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {todayAppointments.slice(0, 6).map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div>
                    <p className="text-[12.5px] font-medium text-ink">
                      {doctors.find((d) => d.id === a.doctorId)?.name || "Doctor"}
                    </p>
                    <p className="text-[11px] text-ink-500">{fmtTime(a.start)} · {a.reason}</p>
                  </div>
                  <StatusPill status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Open tickets" action={<Link to="/a/tickets" className="text-[12px] font-semibold text-teal">All</Link>}>
          {openTickets.length === 0 ? (
            <p className="flex items-center gap-2 py-4 text-[12.5px] text-ink-500">
              <TicketIcon className="h-4 w-4" /> No open tickets.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {openTickets.slice(0, 5).map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-medium text-ink">{t.subject}</p>
                    <p className="text-[11px] text-ink-500">{t.userName} · {t.kind.replace("-", " ")}</p>
                  </div>
                  <Link to="/a/tickets" className="text-[11px] font-semibold text-teal">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <SectionCard className="mt-4" title="Doctors">
        <ul className="divide-y divide-border">
          {doctors.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div className="flex items-center gap-2">
                <Stethoscope className="h-4 w-4 text-ink-500" />
                <div>
                  <p className="text-[12.5px] font-medium text-ink">{d.name}</p>
                  <p className="text-[11px] text-ink-500">{d.department} · {d.medicalRegNo}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Pill tone={d.status === "verified" ? "success" : d.status === "pending" ? "orange" : "critical"}>
                  {d.status}
                </Pill>
                <Link to="/a/doctors" className="text-[11px] font-semibold text-teal">
                  Manage
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </SectionCard>
    </div>
  );
}