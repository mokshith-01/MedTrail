import { useEffect, useRef, useState } from "react";
import { CheckCircle2, RefreshCw } from "lucide-react";
import {
  formatMaskedMobile,
  OTP_EXPIRY_MS,
  OTP_LOCK_SECONDS,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_SECONDS,
  verifyOtpValue,
} from "@/lib/otp";
import { useT } from "@/lib/i18n";
import { toast } from "sonner";

export default function OtpVerifyCard({
  mobile,
  onVerified,
  onChangeNumber,
  busy = false,
  initialSentAt,
}) {
  const t = useT();
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [sentNotice, setSentNotice] = useState(true);
  const [sentAt, setSentAt] = useState(initialSentAt || Date.now());
  const [resendLeft, setResendLeft] = useState(OTP_RESEND_SECONDS);
  const [attempts, setAttempts] = useState(0);
  const [lockUntil, setLockUntil] = useState(0);
  const [lockLeft, setLockLeft] = useState(0);
  const inputs = useRef([]);

  useEffect(() => {
    inputs.current[0]?.focus();
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setResendLeft((prev) => (prev > 0 ? prev - 1 : 0));
      if (lockUntil > 0) {
        const rem = Math.max(0, Math.ceil((lockUntil - Date.now()) / 1000));
        setLockLeft(rem);
        if (rem === 0) {
          setLockUntil(0);
          setAttempts(0);
          setError("");
        }
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [lockUntil]);

  useEffect(() => {
    if (!sentNotice) return;
    const id = window.setTimeout(() => setSentNotice(false), 3500);
    return () => window.clearTimeout(id);
  }, [sentNotice]);

  const locked = lockLeft > 0;
  const code = digits.join("");

  const handleChange = (index, val) => {
    const onlyDigits = val.replace(/\D/g, "");
    if (!onlyDigits) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }
    if (onlyDigits.length > 1) {
      const sliced = onlyDigits.slice(0, 6).split("");
      setDigits((prev) => {
        const next = [...prev];
        for (let i = 0; i < 6; i += 1) {
          if (sliced[i] !== undefined) next[i] = sliced[i];
        }
        return next;
      });
      const targetIdx = Math.min(5, onlyDigits.length - 1);
      inputs.current[targetIdx]?.focus();
      setError("");
      return;
    }
    setDigits((prev) => {
      const next = [...prev];
      next[index] = onlyDigits;
      return next;
    });
    setError("");
    if (index < 5) inputs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputs.current[index + 1]?.focus();
    } else if (e.key === "Enter" && code.length === 6) {
      handleVerify();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = (e.clipboardData?.getData("text") || "").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    const next = ["", "", "", "", "", ""];
    for (let i = 0; i < pasted.length; i += 1) next[i] = pasted[i];
    setDigits(next);
    setError("");
    inputs.current[Math.min(5, pasted.length - 1)]?.focus();
  };

  const handleResend = () => {
    if (resendLeft > 0) return;
    setDigits(["", "", "", "", "", ""]);
    setError("");
    setSentAt(Date.now());
    setResendLeft(OTP_RESEND_SECONDS);
    setSentNotice(true);
    toast.success(t("auth_code_sent"));
    inputs.current[0]?.focus();
  };

  const handleVerify = (e) => {
    if (e) e.preventDefault();
    if (locked) {
      setError(t("auth_otp_locked", { seconds: lockLeft }));
      return;
    }
    if (Date.now() - sentAt > OTP_EXPIRY_MS) {
      setError(t("auth_otp_expired"));
      return;
    }
    if (code.length < 6) {
      setError(t("auth_otp_incomplete"));
      return;
    }
    if (!verifyOtpValue(code)) {
      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);
      if (nextAttempts >= OTP_MAX_ATTEMPTS) {
        const until = Date.now() + OTP_LOCK_SECONDS * 1000;
        setLockUntil(until);
        setLockLeft(OTP_LOCK_SECONDS);
        setError(t("auth_otp_locked", { seconds: OTP_LOCK_SECONDS }));
      } else {
        setError(t("auth_otp_incorrect"));
      }
      setDigits(["", "", "", "", "", ""]);
      inputs.current[0]?.focus();
      return;
    }
    setError("");
    onVerified();
  };

  return (
    <form onSubmit={handleVerify} className="mt-6 rounded-2xl border border-border bg-card p-6 shadow-sm">
      <h2 className="text-[19px] font-semibold text-ink">{t("auth_otp_title")}</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-500">
        {t("auth_otp_sent_to")}{" "}
        <span className="font-semibold text-ink num whitespace-nowrap">
          {formatMaskedMobile(mobile)}
        </span>
      </p>

      {sentNotice && (
        <div
          role="status"
          className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#E6F4EC] px-3 py-1 text-[14px] font-semibold text-[#1F6B45]"
        >
          <CheckCircle2 className="h-4 w-4" />
          {t("auth_code_sent")}
        </div>
      )}

      <div className="mt-5 grid grid-cols-6 gap-2 sm:gap-3" onPaste={handlePaste}>
        {digits.map((digit, i) => (
          <input
            key={i}
            ref={(el) => {
              inputs.current[i] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            maxLength={6}
            value={digit}
            disabled={locked || busy}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            aria-label={`Digit ${i + 1}`}
            data-testid={`otp-digit-${i}`}
            className="h-14 w-full rounded-xl border border-border bg-background text-center text-[22px] font-semibold text-ink num outline-none transition focus:border-teal focus:ring-2 focus:ring-teal/20 disabled:opacity-50"
          />
        ))}
      </div>

      {error && (
        <p className="mt-3 text-[14px] font-medium text-critical" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={locked || busy}
        className="mt-5 flex w-full items-center justify-center rounded-xl bg-teal px-4 py-3 text-[15px] font-semibold text-white transition hover:bg-teal-900 disabled:opacity-50"
      >
        {busy ? t("auth_verifying") : t("auth_verify")}
      </button>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleResend}
          disabled={resendLeft > 0 || busy}
          className="inline-flex min-h-[48px] items-center gap-1.5 text-[14px] font-semibold text-teal hover:underline disabled:text-ink-500 disabled:no-underline"
        >
          <RefreshCw className="h-4 w-4" />
          {resendLeft > 0 ? t("auth_resend_in", { seconds: resendLeft }) : t("auth_resend_code")}
        </button>
        <button
          type="button"
          onClick={onChangeNumber}
          className="min-h-[48px] text-[14px] font-semibold text-ink-500 hover:text-teal hover:underline"
        >
          {t("auth_change_number")}
        </button>
      </div>
    </form>
  );
}
