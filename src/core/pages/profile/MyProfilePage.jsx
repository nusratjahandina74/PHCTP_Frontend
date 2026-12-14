import { useEffect, useRef, useState } from "react";
import { Save, KeyRound, UserRound, Mail, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { PageHeader, SectionCard, FormField, useToast } from "../../components/common.jsx";
import PasswordInput from "../../components/PasswordInput.jsx";
import { getCoreUser, setCoreUser } from "../../api/coreClient.js";
import { coreMe, coreUpdateProfile, coreChangePassword } from "../../api/coreAuth.js";

// ---------------------------------------------------------------------------
// "My Profile" — shared by every enterprise portal (Super Admin / project admin
// / staff). The logged-in user edits their OWN full name + phone, and changes
// their own password. Email is read-only.
//   PATCH /api/core/auth/profile          -> name, phone
//   PATCH /api/core/auth/change-password  -> currentPassword, newPassword
// ---------------------------------------------------------------------------

// Same look as the shared <Input/> so the PasswordInput matches the other fields.
const PASSWORD_INPUT_CLASS =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

const PHONE_RE = /^\+?[0-9]{7,16}$/;
const cleanPhone = (raw) => {
  let p = String(raw ?? "").trim().replace(/[\s\-().]/g, "");
  if (p.startsWith("00")) p = `+${p.slice(2)}`;
  return p;
};

const errorMessage = (err, fallback) =>
  err?.response?.data?.message || err?.message || fallback;

const roleLabel = (user) => {
  const role = String(user?.role || "").replace(/([a-z])([A-Z])/g, "$1 $2");
  return [role, user?.project].filter(Boolean).join(" · ");
};

const FieldError = ({ children }) =>
  children ? <p className="text-xs text-destructive">{children}</p> : null;

export default function MyProfilePage() {
  const toast = useToast();
  const initial = getCoreUser() || {};

  const [user, setUser] = useState(initial);
  const [name, setName] = useState(initial.name || "");
  const [phone, setPhone] = useState(initial.phone || "");
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);
  const touched = useRef(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordErrors, setPasswordErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);

  // Refresh from the server once (the cached user may pre-date the phone field).
  useEffect(() => {
    let alive = true;
    coreMe()
      .then((fresh) => {
        if (!alive || !fresh) return;
        setUser(fresh);
        if (!touched.current) {
          setName(fresh.name || "");
          setPhone(fresh.phone || "");
        }
      })
      .catch(() => { /* cached values stay on screen; a 401 is handled by coreClient */ });
    return () => { alive = false; };
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    const errors = {};
    const trimmed = name.trim();
    const phoneValue = cleanPhone(phone);
    if (!trimmed) errors.name = "Full name is required.";
    if (phoneValue && !PHONE_RE.test(phoneValue)) errors.phone = "Enter a valid phone number, e.g. +8801819151895 or 01819151895.";
    setProfileErrors(errors);
    if (Object.keys(errors).length) return;

    setSavingProfile(true);
    try {
      const data = await coreUpdateProfile({ name: trimmed, phone: phoneValue });
      const next = data.user ? { ...user, ...data.user } : { ...user, name: trimmed, phone: phoneValue };
      setUser(next);
      setName(next.name || "");
      setPhone(next.phone || "");
      touched.current = false;
      toast.success(data.message || "Profile updated successfully.");
    } catch (err) {
      toast.error(errorMessage(err, "Could not update your profile."));
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!currentPassword) errors.currentPassword = "Enter your current password.";
    if (!newPassword) errors.newPassword = "Enter a new password.";
    else if (newPassword.length < 8) errors.newPassword = "Password must be at least 8 characters.";
    else if (!/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) errors.newPassword = "Password must contain at least one letter and one number.";
    else if (newPassword === currentPassword) errors.newPassword = "New password must be different from the current password.";
    if (!confirmPassword) errors.confirmPassword = "Confirm your new password.";
    else if (confirmPassword !== newPassword) errors.confirmPassword = "Passwords do not match.";
    setPasswordErrors(errors);
    if (Object.keys(errors).length) return;

    setSavingPassword(true);
    try {
      const data = await coreChangePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordErrors({});
      // The server cleared mustChangePassword — mirror it in the stored user.
      const stored = getCoreUser();
      if (stored) setCoreUser({ ...stored, mustChangePassword: false });
      toast.success(data.message || "Password changed successfully.");
    } catch (err) {
      const message = errorMessage(err, "Could not change your password.");
      if (/current password/i.test(message)) setPasswordErrors({ currentPassword: message });
      toast.error(message);
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="max-w-5xl">
      <PageHeader title="Profile Settings" subtitle="Manage your personal information and keep your account secure." />

      <div className="grid gap-5 lg:grid-cols-2 items-start">
        {/* ---------------- Personal information ---------------- */}
        <form onSubmit={saveProfile} noValidate>
          <SectionCard
            title="Personal Information"
            description="Your name and phone number"
            actions={<UserRound className="h-4 w-4 text-muted-foreground" />}
            bodyClassName="space-y-4"
          >
            <FormField label="Full Name" required>
              <Input
                value={name}
                onChange={(e) => { touched.current = true; setName(e.target.value); }}
                placeholder="Your full name"
                autoComplete="name"
                maxLength={100}
              />
              <FieldError>{profileErrors.name}</FieldError>
            </FormField>

            <FormField label="Phone Number" hint="Optional. Include the country code, or use a local 01XXXXXXXXX number.">
              <Input
                value={phone}
                onChange={(e) => { touched.current = true; setPhone(e.target.value); }}
                placeholder="+8801XXXXXXXXX"
                autoComplete="tel"
                inputMode="tel"
              />
              <FieldError>{profileErrors.phone}</FieldError>
            </FormField>

            <FormField label="Email" hint="Your email is your login ID and can't be changed here.">
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={user.email || ""} readOnly disabled className="pl-9" />
              </div>
            </FormField>

            {roleLabel(user) && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground capitalize">
                <ShieldCheck className="h-3.5 w-3.5" /> {roleLabel(user)}
              </div>
            )}

            <div className="pt-1">
              <Button type="submit" disabled={savingProfile}>
                {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {savingProfile ? "Saving…" : "Save Changes"}
              </Button>
            </div>
          </SectionCard>
        </form>

        {/* ---------------- Change password ---------------- */}
        <form onSubmit={changePassword} noValidate>
          <SectionCard
            title="Change Password"
            description="Use at least 8 characters with a letter and a number"
            actions={<KeyRound className="h-4 w-4 text-muted-foreground" />}
            bodyClassName="space-y-4"
          >
            <FormField label="Current Password" required>
              <PasswordInput
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                autoComplete="current-password"
                inputClassName={PASSWORD_INPUT_CLASS}
              />
              <FieldError>{passwordErrors.currentPassword}</FieldError>
            </FormField>

            <FormField label="New Password" required>
              <PasswordInput
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                autoComplete="new-password"
                inputClassName={PASSWORD_INPUT_CLASS}
              />
              <FieldError>{passwordErrors.newPassword}</FieldError>
            </FormField>

            <FormField label="Confirm New Password" required>
              <PasswordInput
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                autoComplete="new-password"
                inputClassName={PASSWORD_INPUT_CLASS}
              />
              <FieldError>{passwordErrors.confirmPassword}</FieldError>
            </FormField>

            <div className="pt-1">
              <Button type="submit" disabled={savingPassword}>
                {savingPassword ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                {savingPassword ? "Updating…" : "Change Password"}
              </Button>
            </div>
          </SectionCard>
        </form>
      </div>
    </div>
  );
}
