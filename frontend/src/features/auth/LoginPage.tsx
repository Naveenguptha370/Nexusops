import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { Button, Input } from "@/components/common";
import { getErrorMessage } from "@/services/api";
import { authService } from "@/services/authService";
import { useAuthStore } from "@/stores/authStore";
import { useUIStore } from "@/stores/uiStore";

const loginSchema = z.object({
  email: z.string().email("Enter a valid work email"),
  password: z.string().min(1, "Password is required"),
});

type LoginForm = z.infer<typeof loginSchema>;

const DEMO_ACCOUNTS = [
  { label: "Executive (Elena)", email: "elena.rostova@vanguardsys.io" },
  { label: "Project Manager (Priya)", email: "priya.nair@vanguardsys.io" },
  { label: "Team Member (Liam)", email: "liam.oconnor@vanguardsys.io" },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const addToast = useUIStore((s) => s.addToast);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    setServerError(null);
    try {
      const res = await authService.login(data.email, data.password);
      setSession(res.user, res.access_token, res.refresh_token);
      addToast({ title: `Welcome back, ${res.user.full_name}`, variant: "success" });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err, "Invalid email or password"));
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex items-center justify-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-lavender-600 text-white font-display font-bold text-sm">
            N
          </span>
          <span className="font-display font-semibold text-xl tracking-tight text-ink">
            NexusOps
          </span>
        </div>
        <h1 className="mt-4 text-center text-xl font-semibold text-ink">
          Sign in to your workspace
        </h1>
        <p className="mt-1 text-center text-xs text-ink-muted">
          Plan Smarter. Execute Faster. Measure Everything.
        </p>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="rounded-lg border border-border bg-surface p-6 shadow-xs sm:p-8">
          {serverError && (
            <div className="mb-4 rounded-md border border-red-200 bg-status-danger-bg px-3 py-2 text-xs text-status-danger">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Input
              label="Work Email"
              type="email"
              placeholder="name@company.com"
              error={errors.email?.message}
              {...register("email")}
            />

            <Input
              label="Password"
              type="password"
              placeholder="Enter your password"
              error={errors.password?.message}
              {...register("password")}
            />

            <div className="flex items-center justify-between text-xs">
              <Link to="/forgot-password" className="text-lavender-600 hover:text-lavender-700">
                Forgot password?
              </Link>
              <Link to="/register" className="text-ink-secondary hover:text-ink">
                Create workspace
              </Link>
            </div>

            <Button type="submit" className="w-full" loading={isSubmitting}>
              Sign in
            </Button>
          </form>

          <div className="mt-6 border-t border-border pt-4">
            <p className="text-[11px] font-medium text-ink-muted uppercase tracking-wider mb-2">
              Vanguard Systems Demo Personas
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setValue("email", acc.email, { shouldValidate: true });
                    setValue("password", "NexusOps!2026", { shouldValidate: true });
                  }}
                  className="rounded border border-border bg-canvas px-2.5 py-1 text-[11px] text-ink-secondary hover:border-lavender-300 hover:bg-lavender-50 hover:text-lavender-700 transition-colors"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
