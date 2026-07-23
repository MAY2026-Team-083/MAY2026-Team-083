import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useProfile, useUpdateProfile, useChangePassword } from "../hooks/useProfile";
import { updateProfileSchema, changePasswordSchema, type UpdateProfileFormValues, type ChangePasswordFormValues } from "../schemas";

export function ProfilePage() {
  const { data: profileResponse, isLoading } = useProfile();
  const updateProfileMutation = useUpdateProfile();
  const changePasswordMutation = useChangePassword();

  const profile = profileResponse?.data;

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors },
  } = useForm<UpdateProfileFormValues>({
    resolver: zodResolver(updateProfileSchema),
    values: {
      fullName: profile?.fullName || "",
      phone: profile?.phone || "",
    },
  });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPasswordForm,
    formState: { errors: passwordErrors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
  });

  const onProfileUpdate = (values: UpdateProfileFormValues) => {
    updateProfileMutation.mutate(values, {
      onSuccess: () => toast.success("Profile updated successfully"),
      onError: () => toast.error("Failed to update profile"),
    });
  };

  const onPasswordChange = (values: ChangePasswordFormValues) => {
    changePasswordMutation.mutate(values, {
      onSuccess: () => {
        toast.success("Password changed successfully");
        resetPasswordForm();
      },
      onError: () => toast.error("Failed to change password"),
    });
  };

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-32 bg-surface-variant rounded-lg"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-64 bg-surface-variant rounded-lg"></div>
          <div className="h-64 bg-surface-variant rounded-lg"></div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return <div className="text-center text-on-surface">Profile not found.</div>;
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-display-sm font-bold text-on-surface">My Profile</h1>
        <p className="text-body-md text-on-surface-variant mt-1">Manage your account settings and preferences.</p>
      </header>

      {/* Profile Summary Card */}
      <div className="bg-surface border border-outline-variant rounded-lg p-6 flex items-center gap-6">
        <div className="w-20 h-20 rounded-full bg-primary flex items-center justify-center text-on-primary text-display-sm font-bold uppercase">
          {profile.fullName.charAt(0)}
        </div>
        <div>
          <h2 className="text-title-lg font-semibold text-on-surface">{profile.fullName}</h2>
          <p className="text-body-md text-on-surface-variant">{profile.email}</p>
          <div className="flex gap-2 mt-2">
            <span className="px-2 py-1 bg-primary-container text-on-primary-container text-label-sm font-medium rounded-md capitalize">
              {profile.role.replace(/_/g, ' ')}
            </span>
            <span className="px-2 py-1 bg-surface-container-high text-on-surface text-label-sm font-medium rounded-md">
              {profile.status}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Update Profile Form */}
        <div className="bg-surface border border-outline-variant rounded-lg p-6">
          <h2 className="text-title-md font-semibold text-on-surface mb-4">Personal Information</h2>
          <form onSubmit={handleProfileSubmit(onProfileUpdate)} className="space-y-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="fullName" className="text-label-md text-on-surface font-medium">Full Name</label>
              <input
                id="fullName"
                type="text"
                {...registerProfile("fullName")}
                className="border border-outline-variant rounded-md px-3 py-2 text-body-md bg-surface-container-lowest text-on-surface focus:ring-2 focus:ring-primary focus:outline-none"
              />
              {profileErrors.fullName && <span className="text-error text-label-sm">{profileErrors.fullName.message}</span>}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="email" className="text-label-md text-on-surface font-medium">Email (Read-only)</label>
              <input
                id="email"
                type="email"
                value={profile.email}
                disabled
                className="border border-outline-variant rounded-md px-3 py-2 text-body-md bg-surface-container-lowest text-on-surface disabled:opacity-50"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="phone" className="text-label-md text-on-surface font-medium">Phone Number</label>
              <input
                id="phone"
                type="text"
                {...registerProfile("phone")}
                className="border border-outline-variant rounded-md px-3 py-2 text-body-md bg-surface-container-lowest text-on-surface focus:ring-2 focus:ring-primary focus:outline-none"
              />
              {profileErrors.phone && <span className="text-error text-label-sm">{profileErrors.phone.message}</span>}
            </div>

            <button
              type="submit"
              disabled={updateProfileMutation.isPending}
              className="w-full px-4 py-2 bg-primary text-on-primary rounded-md font-medium text-label-md hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              {updateProfileMutation.isPending ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>

        {/* Change Password Form */}
        <div className="bg-surface border border-outline-variant rounded-lg p-6">
          <h2 className="text-title-md font-semibold text-on-surface mb-4">Change Password</h2>
          <form onSubmit={handlePasswordSubmit(onPasswordChange)} className="space-y-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="currentPassword" className="text-label-md text-on-surface font-medium">Current Password</label>
              <input
                id="currentPassword"
                type="password"
                {...registerPassword("currentPassword")}
                className="border border-outline-variant rounded-md px-3 py-2 text-body-md bg-surface-container-lowest text-on-surface focus:ring-2 focus:ring-primary focus:outline-none"
              />
              {passwordErrors.currentPassword && <span className="text-error text-label-sm">{passwordErrors.currentPassword.message}</span>}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="newPassword" className="text-label-md text-on-surface font-medium">New Password</label>
              <input
                id="newPassword"
                type="password"
                {...registerPassword("newPassword")}
                className="border border-outline-variant rounded-md px-3 py-2 text-body-md bg-surface-container-lowest text-on-surface focus:ring-2 focus:ring-primary focus:outline-none"
              />
              {passwordErrors.newPassword && <span className="text-error text-label-sm">{passwordErrors.newPassword.message}</span>}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="confirmPassword" className="text-label-md text-on-surface font-medium">Confirm New Password</label>
              <input
                id="confirmPassword"
                type="password"
                {...registerPassword("confirmPassword")}
                className="border border-outline-variant rounded-md px-3 py-2 text-body-md bg-surface-container-lowest text-on-surface focus:ring-2 focus:ring-primary focus:outline-none"
              />
              {passwordErrors.confirmPassword && <span className="text-error text-label-sm">{passwordErrors.confirmPassword.message}</span>}
            </div>

            <button
              type="submit"
              disabled={changePasswordMutation.isPending}
              className="w-full px-4 py-2 bg-surface-container-high text-on-surface border border-outline-variant rounded-md font-medium text-label-md hover:bg-surface-container transition-colors disabled:opacity-50"
            >
              {changePasswordMutation.isPending ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
