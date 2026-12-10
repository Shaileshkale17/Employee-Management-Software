import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { useDispatch } from "react-redux";
import { KeyRound, ShieldCheck } from "lucide-react";
import { api } from "../utils/api";
import { setUser } from "../redux/slices/authSlice";
import Button from "./Button";
import InputBox from "./InputBox";
import TextArea from "./TextArea";
import SelectBox from "./SelectBox";
import { SkeletonList } from "./Skeleton";

const WORK_LOCATIONS = [
  { value: "on-site", label: "On-site" },
  { value: "hybrid", label: "Hybrid" },
  { value: "Remote", label: "Remote" },
  { value: "Office", label: "Office" },
];

const ReadOnlyField = ({ label, value }) => (
  <div className="flex flex-col items-start gap-1.5 w-full">
    <span className="text-[13px] font-semibold text-ink-800">{label}</span>
    <div className="w-full rounded-lg border border-ink-200 bg-ink-50/70 px-3 py-2.5 text-sm text-ink-600 cursor-not-allowed dark:border-ink-700/40 dark:bg-white/5 dark:text-ink-300">
      {value || "-"}
    </div>
  </div>
);

const UserSettings = () => {
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    phone: "",
    designation: "",
    workLocation: "Office",
    skills: "",
    address: "",
    profileImg: "",
  });

  const [pass, setPass] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [savingPass, setSavingPass] = useState(false);
  const [togglingMfa, setTogglingMfa] = useState(false);
  const [mfaEnabled, setMfaEnabled] = useState(false);

  useEffect(() => {
    api
      .get("/emp/profile")
      .then((res) => {
        const p = res.data.data;
        setProfile(p);
        setForm({
          phone: p.phone || "",
          designation: p.designation || "",
          workLocation: p.workLocation || "Office",
          skills: (p.skills || []).join(", "),
          address: p.address || "",
          profileImg: p.profileImg || "",
        });
        setMfaEnabled(!!p.mfaEnabled);
      })
      .catch(() => toast.error("Failed to load profile"))
      .finally(() => setLoading(false));
  }, []);

  const set = (key) => (v) => setForm((p) => ({ ...p, [key]: v }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const rest = { ...form };
      delete rest.profileImg;
      const payload = {
        ...rest,
        skills: form.skills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      };
      const res = await api.put("/emp/profile", payload);
      setProfile((p) => ({ ...p, ...res.data.data }));
      toast.success("Profile updated");
    } catch {
      toast.error("Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const syncStoredUser = (img) => {
    try {
      const stored = JSON.parse(localStorage.getItem("user"));
      if (stored) {
        stored.user = { ...(stored.user || {}), img };
        localStorage.setItem("user", JSON.stringify(stored));
        dispatch(setUser(stored));
      }
    } catch {
      /* ignore */
    }
  };

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      toast.error("Please choose a PNG, JPG or WEBP image");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be under 2MB");
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("profileImg", file);
      const res = await api.put("/emp/profile-image", fd);
      const updated = res.data.data;
      setForm((p) => ({ ...p, profileImg: updated.profileImg || "" }));
      setProfile((p) => ({ ...p, ...updated }));
      syncStoredUser(updated.profileImg);
      toast.success("Profile image updated");
    } catch {
      toast.error("Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = async () => {
    setUploading(true);
    try {
      const res = await api.put("/emp/profile", { profileImg: "" });
      setForm((p) => ({ ...p, profileImg: "" }));
      setProfile((p) => ({ ...p, ...res.data.data }));
      syncStoredUser("");
      toast.success("Profile image removed");
    } catch {
      toast.error("Failed to remove image");
    } finally {
      setUploading(false);
    }
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    if (!pass.currentPassword || !pass.newPassword || !pass.confirmPassword) {
      toast.error("All password fields are required");
      return;
    }
    if (pass.newPassword !== pass.confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }
    if (pass.newPassword.length < 6) {
      toast.error("New password must be at least 6 characters");
      return;
    }
    setSavingPass(true);
    try {
      await api.put("/emp/change-password", pass);
      setPass({ currentPassword: "", newPassword: "", confirmPassword: "" });
      toast.success("Password changed");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to change password");
    } finally {
      setSavingPass(false);
    }
  };

  const handleMfa = async () => {
    setTogglingMfa(true);
    try {
      const res = await api.put("/emp/mfa");
      setMfaEnabled(!!res.data.data.mfaEnabled);
      toast.success(res.data.message || "Two-factor authentication updated");
    } catch {
      toast.error("Failed to update two-factor authentication");
    } finally {
      setTogglingMfa(false);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 card-surface p-5 sm:p-6 space-y-5">
          <SkeletonList rows={3} />
        </div>
        <div className="card-surface p-5 sm:p-6 h-fit">
          <SkeletonList rows={3} />
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <form onSubmit={handleSave} className="lg:col-span-2 card-surface p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-ink-950">Personal Profile</h2>
          <p className="text-xs text-ink-400 mt-0.5">Update your details. Name, employee ID and email are fixed.</p>
        </div>

          <div className="flex items-center gap-4">
            {form.profileImg ? (
              <img
                src={form.profileImg}
                alt={profile?.name || "Profile"}
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
                className="h-16 w-16 rounded-full object-cover border-2 border-ink-200 dark:border-ink-700/40"
              />
            ) : (
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-lg font-bold text-white">
                {(profile?.name || "?")
                  .split(" ")
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()}
              </span>
            )}
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold text-ink-400 uppercase tracking-wider">Profile image</span>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleImageChange}
                className="hidden"
                aria-label="Upload profile image"
              />
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  label={uploading ? "Uploading..." : form.profileImg ? "Change photo" : "Upload photo"}
                  loading={uploading}
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                />
                {form.profileImg && (
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    disabled={uploading}
                    className="rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-ink-500 transition-colors hover:bg-ink-100 hover:text-red-600 disabled:opacity-50"
                  >
                    Remove
                  </button>
                )}
              </div>
              <p className="text-[11px] text-ink-400">PNG, JPG or WEBP up to 2MB</p>
            </div>
          </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ReadOnlyField label="Name" value={profile?.name} />
          <ReadOnlyField label="Employee ID" value={profile?.employeeId} />
        </div>
        <ReadOnlyField label="Email" value={profile?.email} />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InputBox label="Phone" id="phone" placeholder="+91 ..." name="phone" setInput={set("phone")} getInput={form.phone} />
          <InputBox label="Designation" id="designation" placeholder="Software Engineer" name="designation" setInput={set("designation")} getInput={form.designation} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SelectBox label="Work location" id="workLocation" name="workLocation" option={WORK_LOCATIONS} setInput={set("workLocation")} getInput={form.workLocation} />
          <InputBox label="Skills" id="skills" placeholder="React, Node.js" name="skills" setInput={set("skills")} getInput={form.skills} hint="Comma separated" />
        </div>
        <TextArea label="Address" id="address" placeholder="Full address" name="address" value={form.address} onChange={(e) => set("address")(e.target.value)} rows={3} />

        <div className="flex justify-end pt-1">
          <Button type="submit" label="Save changes" loading={saving} disabled={saving} />
        </div>
      </form>

      <div className="card-surface p-5 sm:p-6 h-fit space-y-6">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <ShieldCheck className="h-4 w-4 text-brand-600" />
            <h2 className="text-sm font-semibold text-ink-950">Security</h2>
          </div>

          <form onSubmit={handlePassword} className="space-y-3">
            <InputBox label="Current password" type="password" id="currentPassword" name="currentPassword" setInput={(v) => setPass((p) => ({ ...p, currentPassword: v }))} getInput={pass.currentPassword} />
            <InputBox label="New password" type="password" id="newPassword" name="newPassword" setInput={(v) => setPass((p) => ({ ...p, newPassword: v }))} getInput={pass.newPassword} />
            <InputBox label="Confirm new password" type="password" id="confirmPassword" name="confirmPassword" setInput={(v) => setPass((p) => ({ ...p, confirmPassword: v }))} getInput={pass.confirmPassword} />
            <Button type="submit" label="Update password" loading={savingPass} disabled={savingPass} size="sm" />
          </form>
        </div>

        <div className="border-t border-ink-100 pt-5 dark:border-ink-700/40">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-brand-600" />
              <div>
                <p className="text-sm font-semibold text-ink-950">Two-factor authentication</p>
                <p className="text-xs text-ink-400 mt-0.5">Require a one-time code when signing in</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleMfa}
              disabled={togglingMfa}
              aria-pressed={mfaEnabled}
              aria-label="Toggle two-factor authentication"
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus-ring disabled:opacity-50 ${
                mfaEnabled ? "bg-brand-600" : "bg-ink-200 dark:bg-white/15"
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
                  mfaEnabled ? "translate-x-[1.4rem]" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserSettings;
