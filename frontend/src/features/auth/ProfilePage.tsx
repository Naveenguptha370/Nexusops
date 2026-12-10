import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Avatar, Badge, Button, Input } from "@/components/common";
import { getErrorMessage } from "@/services/api";
import { authService } from "@/services/authService";
import { useAuthStore } from "@/stores/authStore";
import { useUIStore } from "@/stores/uiStore";

const profileSchema = z.object({
  full_name: z.string().min(2, "Name must be at least 2 characters"),
  job_title: z.string().optional(),
  avatar_url: z.string().optional(),
});

type ProfileForm = z.infer<typeof profileSchema>;

export default function ProfilePage() {
  const { user, setUser } = useAuthStore();
  const addToast = useUIStore((s) => s.addToast);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: user?.full_name || "",
      job_title: user?.job_title || "",
      avatar_url: user?.avatar_url || "",
    },
  });

  const onSubmit = async (data: ProfileForm) => {
    try {
      const updated = await authService.updateMe(data);
      setUser(updated);
      addToast({ title: "Profile updated", variant: "success" });
    } catch (err) {
      addToast({ title: "Update failed", description: getErrorMessage(err), variant: "error" });
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-ink">Profile &amp; Account</h1>
        <p className="text-sm text-ink-muted">Manage your personal workspace details.</p>
      </div>

      <div className="rounded-lg border border-border bg-surface p-6 space-y-6">
        <div className="flex items-center gap-4 border-b border-border pb-5">
          <Avatar name={user.full_name} src={user.avatar_url} size="lg" />
          <div>
            <h2 className="text-base font-semibold text-ink">{user.full_name}</h2>
            <p className="text-xs text-ink-muted">{user.email}</p>
            <div className="mt-1.5 flex items-center gap-2">
              <Badge variant="lavender">{user.role.replace("_", " ")}</Badge>
              {user.department_name && <Badge variant="neutral">{user.department_name}</Badge>}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Full Name" error={errors.full_name?.message} {...register("full_name")} />
          <Input label="Job Title" error={errors.job_title?.message} {...register("job_title")} />
          <Input
            label="Avatar URL"
            placeholder="https://..."
            error={errors.avatar_url?.message}
            {...register("avatar_url")}
          />
          <div className="pt-2">
            <Button type="submit" loading={isSubmitting}>
              Save changes
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
