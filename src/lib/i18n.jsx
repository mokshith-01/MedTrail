import { useSession } from "@/lib/session";
import en from "@/lib/locales/en";
import hi from "@/lib/locales/hi";
import te from "@/lib/locales/te";

export const LANGUAGES = [
  { code: "en", label: "English", native: "English" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
  { code: "te", label: "Telugu", native: "తెలుగు" },
];

export const UPCOMING_LANGUAGES = ["தமிழ்", "ಕನ್ನಡ", "मराठी", "বাংলা"];

const DICTS = { en, hi, te };

export function translate(lang, key, vars) {
  const dict = DICTS[lang] || en;
  let str = dict[key] ?? en[key] ?? key;
  if (vars && typeof str === "string") {
    Object.entries(vars).forEach(([k, v]) => {
      str = str.replace(new RegExp(`\\{\\{${k}\\}\\}`, "g"), String(v ?? ""));
    });
  }
  return str;
}

export function useT() {
  const { lang } = useSession();
  return (key, vars) => translate(lang, key, vars);
}
