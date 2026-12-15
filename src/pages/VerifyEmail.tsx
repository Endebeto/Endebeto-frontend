import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { CheckCircle2, XCircle, Loader2, MailCheck } from "lucide-react";
import { authService } from "@/services/auth.service";
import { getFriendlyErrorMessage } from "@/lib/errors";
import { BrandLogo } from "@/components/BrandLogo";
import { useAuth } from "@/context/AuthContext";

type Status = "idle" | "verifying" | "success" | "error";

const primaryButton =
  "inline-flex items-center justify-center gap-2 bg-primary text-white text-sm font-headline font-bold px-6 py-2.5 rounded-xl shadow-md shadow-primary/20 hover:opacity-90 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed";

function ResendVerificationForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [note, setNote] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || state === "sending") return;
    setState("sending");
    try {
      const res = await authService.resendVerificationEmail(email.trim());
      setState("sent");
      setNote(res.data.message);
    } catch (err) {
      setState("error");
      setNote(getFriendlyErrorMessage(err, "Could not send a new link. Please try again."));
    }
  };

  if (state === "sent") {
    return (
      <p className="text-on-surface-variant text-sm leading-relaxed" role="status">
        {note}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="text-left space-y-2">
      <label htmlFor="resend-email" className="block text-xs font-semibold text-on-surface-variant">
        Email address
      </label>
      <div className="flex gap-2">
        <input
          id="resend-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="min-w-0 flex-1 text-sm border border-outline-variant/50 rounded-xl px-3 py-2.5 bg-white dark:bg-night-900 focus:outline-none focus:ring-2 focus:ring-primary/25"
        />
        <button
          type="submit"
          disabled={state === "sending"}
          className="shrink-0 text-sm font-headline font-bold px-4 py-2.5 rounded-xl border border-outline-variant/50 text-primary hover:bg-surface-container transition-colors disabled:opacity-60"
        >
          {state === "sending" ? "Sending…" : "Send new link"}
        </button>
      </div>
      {state === "error" && (
        <p className="text-sm text-red-600" role="alert">
          {note}
        </p>
      )}
    </form>
  );
}

/**
 * F-H1: the email link lands here. Verification is a POST that the user
 * starts with a button, never on page load, so link-preview bots and mail
 * scanners that fetch the URL cannot use up the single-use token.
 */
const VerifyEmail = () => {
  const { token } = useParams<{ token: string }>();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [status, setStatus] = useState<Status>(token ? "idle" : "error");
  const [message, setMessage] = useState(token ? "" : "Invalid verification link.");

  const verify = async () => {
    if (!token || status === "verifying") return;
    setStatus("verifying");
    setMessage("");
    try {
      await authService.verifyEmail(token);
      setStatus("success");
    } catch (err) {
      setStatus("error");
      setMessage(
        getFriendlyErrorMessage(err, "The verification link is invalid or has expired."),
      );
    }
  };

  // Signing in requires a verified email, so a signed-in visitor is already
  // verified (e.g. they opened an old link again).
  const alreadyVerified = !authLoading && isAuthenticated && status !== "success";

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="max-w-sm w-full text-center" aria-live="polite">
        <div className="flex justify-center mb-6">
          <BrandLogo />
        </div>

        {alreadyVerified ? (
          <>
            <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-4" aria-hidden />
            <h1 className="font-headline font-extrabold text-2xl text-primary mb-2">
              Your email is already verified
            </h1>
            <p className="text-on-surface-variant text-sm leading-relaxed mb-6">
              You're signed in and ready to go.
            </p>
            <Link to="/experiences" className={primaryButton}>
              Explore experiences
            </Link>
          </>
        ) : (
          <>
            {(status === "idle" || status === "verifying") && (
              <>
                <MailCheck className="h-12 w-12 text-primary mx-auto mb-4" aria-hidden />
                <h1 className="font-headline font-extrabold text-2xl text-primary mb-2">
                  Verify your email
                </h1>
                <p className="text-on-surface-variant text-sm leading-relaxed mb-6">
                  Confirm this email address to activate your Endebeto account.
                </p>
                <button
                  type="button"
                  onClick={() => void verify()}
                  disabled={status === "verifying"}
                  className={primaryButton}
                >
                  {status === "verifying" && (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  )}
                  {status === "verifying" ? "Verifying…" : "Verify my email"}
                </button>
              </>
            )}

            {status === "success" && (
              <>
                <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-4" aria-hidden />
                <h1 className="font-headline font-extrabold text-2xl text-primary mb-2">
                  Email verified!
                </h1>
                <p className="text-on-surface-variant text-sm leading-relaxed mb-6">
                  Your account is now active. Sign in to start exploring Ethiopian
                  experiences.
                </p>
                <Link to="/login" className={primaryButton}>
                  Go to Sign In
                </Link>
              </>
            )}

            {status === "error" && (
              <>
                <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" aria-hidden />
                <h1 className="font-headline font-extrabold text-2xl text-primary mb-2">
                  Verification failed
                </h1>
                <p className="text-on-surface-variant text-sm leading-relaxed mb-2" role="alert">
                  {message}
                </p>
                <p className="text-on-surface-variant text-sm leading-relaxed mb-6">
                  Links work once and expire. If you already verified this email, just sign
                  in. Otherwise, request a new link below.
                </p>
                <div className="flex flex-wrap justify-center gap-3 mb-6">
                  <Link to="/login" className={primaryButton}>
                    Go to Sign In
                  </Link>
                </div>
                <ResendVerificationForm />
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default VerifyEmail;
