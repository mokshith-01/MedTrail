import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EmptyState } from "@/components/common/Primitives";
import { buildChartData, vitalSeries } from "@/lib/flags";
import { useT } from "@/lib/i18n";
import { TrendingUp } from "lucide-react";

const AXIS = { fontSize: 14, fill: "#5B6464" };

function Chart({ title, unit, data, domain, band, color = "#10534F" }) {
  if (!data.length) return null;
  return (
    <div className="surface p-5">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="text-[16px] font-semibold text-ink">{title}</h3>
        <span className="text-[14px] text-ink-500">{unit}</span>
      </div>
      <div className="h-[200px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 10, left: -8, bottom: 0 }}>
            <CartesianGrid stroke="#D8E3E2" strokeDasharray="3 3" vertical={false} />
            {band && <ReferenceArea y1={band[0]} y2={band[1]} fill="#43C5C2" fillOpacity={0.12} />}
            <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} domain={domain} />
            <Tooltip
              contentStyle={{
                borderRadius: 12,
                border: "1px solid #D8E3E2",
                fontSize: 14,
              }}
              formatter={(v) => [`${v} ${unit}`, title]}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={2.6}
              dot={{ r: 4, fill: color, strokeWidth: 0 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function TrendsPanel({ labs, vitals }) {
  const t = useT();
  const a1c = buildChartData(labs, "hba1c");
  const creatinine = buildChartData(labs, "creatinine");
  const ldl = buildChartData(labs, "ldl");

  const bp = vitalSeries(vitals, "bp").map((v) => ({
    label: new Date(v.ts).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
    systolic: v.systolic,
    diastolic: v.diastolic,
  }));
  const glucose = vitalSeries(vitals, "glucose").map((v) => ({
    label: new Date(v.ts).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
    value: v.value,
  }));
  const weight = vitalSeries(vitals, "weight").map((v) => ({
    label: new Date(v.ts).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
    value: v.value,
  }));

  const hasAny = a1c.length || creatinine.length || ldl.length || bp.length || glucose.length || weight.length;

  if (!hasAny) {
    return (
      <EmptyState
        icon={TrendingUp}
        title={t("trends_empty_title")}
        body={t("trends_empty_body")}
      />
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Chart title="HbA1c" unit="%" data={a1c} domain={[5, 11]} band={[4, 7]} />
      <Chart title="Creatinine" unit="mg/dL" data={creatinine} domain={[0.4, 2]} band={[0.7, 1.2]} color="#C2362B" />
      <Chart title="LDL cholesterol" unit="mg/dL" data={ldl} domain={[40, 200]} band={[0, 100]} color="#F9A51A" />
      <Chart title={t("trends_glucose_title")} unit="mg/dL" data={glucose} domain={[80, 260]} band={[70, 140]} color="#43C5C2" />
      <Chart title={t("trends_weight_title")} unit="kg" data={weight} domain={[60, 100]} />
      {bp.length > 0 && (
        <div className="surface p-5">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h3 className="text-[16px] font-semibold text-ink">{t("trends_bp_title")}</h3>
            <span className="text-[14px] text-ink-500">mmHg</span>
          </div>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={bp} margin={{ top: 8, right: 10, left: -8, bottom: 0 }}>
                <CartesianGrid stroke="#D8E3E2" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} />
                <YAxis tick={AXIS} tickLine={false} axisLine={false} domain={[60, 180]} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #D8E3E2", fontSize: 14 }} />
                <Line type="monotone" dataKey="systolic" stroke="#10534F" strokeWidth={2.6} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="diastolic" stroke="#43C5C2" strokeWidth={2.6} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-[14px] text-ink-500">{t("trends_bp_legend")}</p>
        </div>
      )}
    </div>
  );
}
