import { useState } from "react";
import { apiFetch } from "../api/client.js";
import { Banner } from "../components/Toast.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const [profile, setProfile] = useState({
    name: user?.name || "",
    email: user?.email || "",
    institution: user?.institution || "",
    bio: user?.bio || "",
  });
  const [profileMsg, setProfileMsg] = useState({ type: "success", text: "" });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({ current_password: "", new_password: "" });
  const [pwMsg, setPwMsg] = useState({ type: "success", text: "" });
  const [savingPw, setSavingPw] = useState(false);

  async function saveProfile(e) {
    e.preventDefault();
    if (!profile.name.trim() || !profile.email.trim()) {
      setProfileMsg({ type: "error", text: "Name and email are required." });
      return;
    }
    setSavingProfile(true);
    setProfileMsg({ type: "success", text: "" });
    try {
      const updated = await apiFetch("/api/users/me", {
        method: "PUT",
        body: {
          name: profile.name.trim(),
          email: profile.email.trim(),
          institution: profile.institution.trim() || null,
          bio: profile.bio.trim() || null,
        },
      });
      setUser(updated);
      setProfileMsg({ type: "success", text: "Profile updated successfully." });
    } catch (err) {
      setProfileMsg({ type: "error", text: err.message });
    } finally {
      setSavingProfile(false);
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    if (!passwords.current_password || passwords.new_password.length < 8) {
      setPwMsg({ type: "error", text: "Enter your current password and a new password (min 8 characters)." });
      return;
    }
    setSavingPw(true);
    setPwMsg({ type: "success", text: "" });
    try {
      await apiFetch("/api/users/me/password", { method: "POST", body: passwords });
      setPasswords({ current_password: "", new_password: "" });
      setPwMsg({ type: "success", text: "Password changed successfully." });
    } catch (err) {
      setPwMsg({ type: "error", text: err.message });
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Profile &amp; account</h1>
          <p>
            Manage your personal details and password · Role:{" "}
            <span className={`badge ${user?.role === "admin" ? "accent" : "ok"}`}>{user?.role}</span>
          </p>
        </div>
      </div>

      <div className="dashboard-columns">
        <section className="panel panel-pad">
          <div className="section-head">
            <h2>Personal information</h2>
          </div>
          <Banner
            message={profileMsg.text}
            type={profileMsg.type}
            onDismiss={() => setProfileMsg({ type: "success", text: "" })}
          />
          <form className="form-grid" onSubmit={saveProfile} noValidate>
            <div className="field">
              <label htmlFor="prof-name">Full name *</label>
              <input
                id="prof-name"
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="prof-email">Email *</label>
              <input
                id="prof-email"
                type="email"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="prof-inst">Institution</label>
              <input
                id="prof-inst"
                value={profile.institution}
                placeholder="UMT Lahore"
                onChange={(e) => setProfile({ ...profile, institution: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="prof-bio">Research bio</label>
              <textarea
                id="prof-bio"
                value={profile.bio}
                placeholder="Share your research focus…"
                onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
              />
            </div>
            <div>
              <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                {savingProfile ? "Saving…" : "Save profile"}
              </button>
            </div>
          </form>
        </section>

        <section className="panel panel-pad">
          <div className="section-head">
            <h2>Change password</h2>
          </div>
          <Banner
            message={pwMsg.text}
            type={pwMsg.type}
            onDismiss={() => setPwMsg({ type: "success", text: "" })}
          />
          <form className="form-grid" onSubmit={changePassword} noValidate>
            <div className="field">
              <label htmlFor="pw-curr">Current password *</label>
              <input
                id="pw-curr"
                type="password"
                value={passwords.current_password}
                onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="pw-new">New password * (min 8 chars)</label>
              <input
                id="pw-new"
                type="password"
                value={passwords.new_password}
                onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })}
              />
            </div>
            <div>
              <button type="submit" className="btn btn-primary" disabled={savingPw}>
                {savingPw ? "Updating…" : "Update password"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
