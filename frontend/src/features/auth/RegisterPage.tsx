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

const registerSchema = z.object({
  full_name: z.string().min(2, "Full name is required"),
  email: z.string().email("Enter a valid work email"),
  organization_name: z.string().optional(),
  job_title: z.string().optional(),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const addToast = useUIStore((s) => s.addToast);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data: RegisterForm) => {
    setServerError(null);
    try {
      const res = await authService.register({
        full_name: data.full_name,
        email: data.email,
        password: data.password,
        organization_name: data.organization_name || undefined,
        job_title: data.job_title || undefined,
      });
      setSession(res.user, res.access_token, res.refresh_token);
      addToast({ title: "Workspace account created", variant: "success" });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err, "Registration failed"));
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
          Create your NexusOps account
        </h1>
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
              label="Full Name"
              placeholder="Elena Rostova"
              error={errors.full_name?.message}
              {...register("full_name")}
            />
            <Input
              label="Work Email"
              type="email"
              placeholder="elena@company.io"
              error={errors.email?.message}
              {...register("email")}
            />
            <Input
              label="Organization Name (optional)"
              placeholder="Leave blank to join Vanguard Systems"
              error={errors.organization_name?.message}
              {...register("organization_name")}
            />
            <Input
              label="Job Title (optional)"
              placeholder="Operations Manager"
              error={errors.job_title?.message}
              {...register("job_title")}
            />
            <Input
              label="Password"
              type="password"
              placeholder="Minimum 8 characters"
              error={errors.password?.message}
              {...register("password")}
            />

            <Button type="submit" className="w-full" loading={isSubmitting}>
              Create account
            </Button>
          </form>

          <p className="mt-4 text-center text-xs text-ink-muted">
            Already have an account?{" "}
            <Link to="/login" className="text-lavender-600 hover:text-lavender-700 font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
