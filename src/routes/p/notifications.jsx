import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, Check } from "lucide-react";
import { usePatient } from "@/lib/patientContext";
import { getNotifications, markAllNotificationsRead, markNotificationRead } from "@/lib/api";
import { relativeTime } from "@/lib/format";
import { EmptyState, Loader, PageHeader, SectionCard } from "@/components/common/Primitives";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/p/notifications")({
  head: () => ({ meta: [{ title: "Notifications — Meditrail" }] }),
  component: NotificationsPage,
});

const TYPE_LABEL = {
  consent: "Consent",
  appointment: "Appointments",
  medication: "Medicines",
  report: "Reports",
  prescription: "Prescriptions",
  vaccination: "Vaccinations",
  emergency: "Emergency",
  ticket: "Support",
};

function NotificationsPage() {
  const { patient } = usePatient();
  const [items, setItems] = useState(null);
  const [filter, setFilter] = useState("all");

  const load = () => getNotifications(patient.id).then(setItems);

  useEffect(() => {
    if (patient?.id) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patient?.id]);

  if (!items) return <Loader label="Loading notifications…" />;

  const filtered = filter === "all" ? items : items.filter((n) => n.type === filter);
  const groups = filtered.reduce((acc, n) => {
    const day = new Date(n.createdAt).toDateString();
    acc[day] = acc[day] || [];
    acc[day].push(n);
    return acc;
  }, {});

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle="Consent requests, results, appointments and reminders."
        actions={
          <button
            onClick={async () => {
              await markAllNotificationsRead(patient.id);
              await load();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2.5 text-[12.5px] font-semibold text-ink-700"
          >
            <Check className="h-3.5 w-3.5" /> Mark all read
          </button>
        }
      />

      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1">
        {["all", "consent", "appointment", "medication", "report", "emergency"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-[11.5px] font-semibold capitalize transition",
              filter === f ? "border-teal bg-teal text-white" : "border-border bg-card text-ink-500",
            )}
          >
            {f === "all" ? "All" : TYPE_LABEL[f] || f}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications" body="Nothing in this category yet." />
      ) : (
        Object.entries(groups).map(([day, list]) => (
          <section key={day} className="mb-5">
            <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-500">
              {new Date(day).toLocaleDateString("en-IN", { weekday: "long", day: "2-digit", month: "short" })}
            </h2>
            <div className="space-y-2">
              {list.map((n) => (
                <div
                  key={n.id}
                  className={cn(
                    "surface flex items-start gap-3 p-3.5",
                    !n.readAt && "border-teal/30 bg-teal-50/50",
                  )}
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-card text-teal">
                    <Bell className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-ink">{n.title}</p>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-ink-500">{n.body}</p>
                    <div className="mt-1 flex items-center gap-3">
                      <span className="text-[10.5px] uppercase tracking-wide text-ink-500">
                        {relativeTime(n.createdAt)}
                      </span>
                      {n.link && (
                        <Link to={n.link} className="text-[11px] font-semibold text-teal">
                          Open
                        </Link>
                      )}
                      {!n.readAt && (
                        <button
                          onClick={async () => {
                            await markNotificationRead(n.id);
                            await load();
                          }}
                          className="text-[11px] font-medium text-ink-500"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))
      )}

      <SectionCard title="Preferences" subtitle="Saved on this device for the prototype">
        <ul className="divide-y divide-border">
          {Object.entries(TYPE_LABEL).map(([key, label]) => (
            <li key={key} className="flex items-center justify-between py-2.5">
              <span className="text-[12.5px] text-ink-700">{label}</span>
              <input type="checkbox" defaultChecked className="h-4 w-4 accent-[#10534F]" />
            </li>
          ))}
        </ul>
      </SectionCard>
    </div>
  );
}