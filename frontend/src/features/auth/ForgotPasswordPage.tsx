import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Input } from "@/components/common";
import { getErrorMessage } from "@/services/api";
import { authService } from "@/services/authService";
import { useUIStore } from "@/stores/uiStore";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const addToast = useUIStore((s) => s.addToast);
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState<"request" | "confirm">("request");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [issuedToken, setIssuedToken] = useState<string | null>(null);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await authService.requestRecovery(email);
      if (res.recovery_token) {
        setIssuedToken(res.recovery_token);
        setToken(res.recovery_token);
      }
      setStep("confirm");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await authService.confirmRecovery(token, newPassword);
      addToast({ title: "Password reset successfully", variant: "success" });
      navigate("/login");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md rounded-lg border border-border bg-surface p-6 shadow-xs sm:p-8">
        <h1 className="text-lg font-semibold text-ink">Password Recovery</h1>
        <p className="mt-1 text-xs text-ink-muted">
          {step === "request"
            ? "Enter your account email to generate a local recovery token."
            : "Enter your recovery token and a new password."}
        </p>

        {error && (
          <div className="mt-3 rounded-md border border-red-200 bg-status-danger-bg px-3 py-2 text-xs text-status-danger">
            {error}
          </div>
        )}

        {issuedToken && (
          <div className="mt-3 rounded-md border border-lavender-200 bg-lavender-50 px-3 py-2 text-xs text-lavender-700 break-all">
            Local recovery token: <span className="font-mono font-medium">{issuedToken}</span>
          </div>
        )}

        {step === "request" ? (
          <form onSubmit={handleRequest} className="mt-4 space-y-4">
            <Input
              label="Work Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Button type="submit" className="w-full" loading={loading}>
              Generate Recovery Token
            </Button>
          </form>
        ) : (
          <form onSubmit={handleConfirm} className="mt-4 space-y-4">
            <Input
              label="Recovery Token"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
            <Input
              label="New Password"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <Button type="submit" className="w-full" loading={loading}>
              Reset Password
            </Button>
          </form>
        )}

        <div className="mt-4 text-center text-xs">
          <Link to="/login" className="text-lavender-600 hover:text-lavender-700">
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
