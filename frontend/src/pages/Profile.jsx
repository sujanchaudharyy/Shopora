import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import api from "../services/api.js";

const initialProfile = {
  name: "",
  email: "",
  mobile: "",
  address: "",
  country: "",
};

const getProfileFields = (user = {}) => ({
  name: user.name || "",
  email: user.email || "",
  mobile: user.mobile || user.phone || "",
  address:
    typeof user.address === "string"
      ? user.address
      : user.address?.street || user.address?.address || "",
  country: user.country || user.address?.country || "",
});

export default function Profile() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(initialProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editingProfile, setEditingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const loadProfile = useCallback(
    async (signal) => {
      setLoading(true);
      setError("");

      try {
        const response = await api.get("/auth/me");
        if (signal?.aborted) return;

        const currentUser = response.data?.user;

        if (!currentUser) {
          throw new Error("The server did not return your profile.");
        }

        setUser(currentUser);
        setProfile(getProfileFields(currentUser));
        localStorage.setItem("user", JSON.stringify(currentUser));
      } catch (err) {
        if (signal?.aborted) return;

        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login", { replace: true });
          return;
        }

        setError(
          err.response?.data?.message ||
            err.message ||
            "Unable to load your profile.",
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [navigate],
  );

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/login", { replace: true });
      return;
    }

    const controller = new AbortController();
    loadProfile(controller.signal);

    return () => controller.abort();
  }, [loadProfile, navigate]);

  const updateField = (event) => {
    const { name, value } = event.target;

    setProfile((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    const name = profile.name.trim();
    const email = profile.email.trim();
    const mobile = profile.mobile.trim();
    const address = profile.address.trim();
    const country = profile.country.trim();

    if (!name || !email) {
      setError("Full name and email address are required.");
      return;
    }

    if (name.length > 80) {
      setError("Your name cannot exceed 80 characters.");
      return;
    }

    if (mobile.length > 30) {
      setError("Your mobile number cannot exceed 30 characters.");
      return;
    }

    if (address.length > 250) {
      setError("Your address cannot exceed 250 characters.");
      return;
    }

    if (country.length > 100) {
      setError("Your country cannot exceed 100 characters.");
      return;
    }

    setSaving(true);

    try {
      // Keep the existing endpoint and send the additional profile fields.
      const response = await api.patch("/auth/profile", {
        name,
        email,
        mobile,
        address,
        country,
      });

      const updatedUser = response.data?.user;

      if (!updatedUser) {
        throw new Error("The server did not return the updated profile.");
      }

      setUser(updatedUser);
      setProfile(getProfileFields(updatedUser));
      localStorage.setItem("user", JSON.stringify(updatedUser));

      setEditingProfile(false);
      setMessage("Your profile has been updated.");
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login", { replace: true });
        return;
      }

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to update your profile.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!currentPassword) {
      setError("Enter your current password.");
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 72) {
      setError("Your new password must be between 8 and 72 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("The new passwords do not match.");
      return;
    }

    if (newPassword === currentPassword) {
      setError("Your new password must differ from your current password.");
      return;
    }

    setSaving(true);

    try {
      const response = await api.patch("/auth/change-password", {
        currentPassword,
        newPassword,
      });

      // Clear sensitive form values immediately after a successful change.
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      localStorage.removeItem("token");
      localStorage.removeItem("user");

      setMessage(
        response.data?.message ||
          "Password changed successfully. Please log in again.",
      );

      // The existing behavior logs the user out after a password change.
      navigate("/login", {
        replace: true,
        state: { passwordChanged: true },
      });
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login", { replace: true });
        return;
      }

      setError(
        err.response?.data?.message || "Unable to change your password.",
      );
    } finally {
      setSaving(false);
    }
  };

  const cancelProfileEdit = () => {
    setProfile(getProfileFields(user));
    setEditingProfile(false);
    setError("");
    setMessage("");
  };

  const cancelPasswordChange = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setChangingPassword(false);
    setError("");
    setMessage("");
  };

  const initials = (user?.name || "User")
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50">
        <Navbar />
        <Loading message="Loading your account..." />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 text-gray-800">
      <Navbar />

      <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Link
          to={user?.role === "admin" ? "/admin" : "/shop"}
          className="font-semibold text-orange-600 transition hover:text-orange-700"
        >
          ← Back to {user?.role === "admin" ? "Dashboard" : "Shop"}
        </Link>

        <div className="mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center gap-4 bg-gradient-to-r from-orange-600 to-amber-500 px-6 py-8 text-white">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-xl font-extrabold text-orange-600">
              {initials || "U"}
            </div>

            <div>
              <h1 className="text-2xl font-extrabold">My Profile</h1>
              <p className="mt-1 text-sm text-orange-50">
                Manage your Shopora account.
              </p>
            </div>
          </div>

          <div className="space-y-8 p-6 sm:p-8">
            {error && (
              <ErrorMessage
                message={error}
                onRetry={loading ? undefined : undefined}
              />
            )}

            {message && (
              <p
                role="status"
                className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700"
              >
                {message}
              </p>
            )}

            <section>
              <h2 className="text-xl font-bold">Account Information</h2>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-sm text-gray-500">Full name</p>
                  <p className="mt-1 break-words font-semibold">
                    {user?.name || "Not available"}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Email address</p>
                  <p className="mt-1 break-all font-semibold">
                    {user?.email || "Not available"}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Account role</p>
                  <span className="mt-1 inline-block rounded-full bg-orange-50 px-3 py-1 text-sm font-semibold capitalize text-orange-700">
                    {user?.role || "customer"}
                  </span>
                  <p className="mt-1 text-xs text-gray-500">
                    Your account role cannot be changed here.
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Member since</p>
                  <p className="mt-1 font-semibold">
                    {user?.createdAt &&
                    !Number.isNaN(new Date(user.createdAt).getTime())
                      ? new Date(user.createdAt).toLocaleDateString()
                      : "Not available"}
                  </p>
                </div>
              </div>
            </section>

            <hr className="border-gray-200" />

            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold">Personal Information</h2>

                {!editingProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfile(getProfileFields(user));
                      setEditingProfile(true);
                      setChangingPassword(false);
                      setError("");
                      setMessage("");
                    }}
                    className="rounded-lg bg-orange-500 px-4 py-2 font-semibold text-white transition hover:bg-orange-600"
                  >
                    Edit Profile
                  </button>
                )}
              </div>

              {!editingProfile ? (
                <div className="grid gap-5 rounded-xl border border-gray-200 p-4 sm:grid-cols-2 sm:p-5">
                  <div>
                    <p className="text-sm text-gray-500">Mobile number</p>
                    <p className="mt-1 break-words font-semibold">
                      {profile.mobile || "Not provided"}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">Country</p>
                    <p className="mt-1 font-semibold">
                      {profile.country || "Not provided"}
                    </p>
                  </div>

                  <div className="sm:col-span-2">
                    <p className="text-sm text-gray-500">Address</p>
                    <p className="mt-1 break-words font-semibold">
                      {profile.address || "Not provided"}
                    </p>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleProfileSubmit}
                  className="space-y-4 rounded-xl border border-gray-200 p-4 sm:p-5"
                >
                  <div>
                    <label
                      htmlFor="profileName"
                      className="mb-2 block text-sm font-semibold"
                    >
                      Full name
                    </label>
                    <input
                      id="profileName"
                      name="name"
                      value={profile.name}
                      onChange={updateField}
                      maxLength={80}
                      autoComplete="name"
                      required
                      className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profileEmail"
                      className="mb-2 block text-sm font-semibold"
                    >
                      Email address
                    </label>
                    <input
                      id="profileEmail"
                      name="email"
                      type="email"
                      value={profile.email}
                      onChange={updateField}
                      autoComplete="email"
                      required
                      className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profileMobile"
                      className="mb-2 block text-sm font-semibold"
                    >
                      Mobile number
                    </label>
                    <input
                      id="profileMobile"
                      name="mobile"
                      type="tel"
                      value={profile.mobile}
                      onChange={updateField}
                      maxLength={30}
                      autoComplete="tel"
                      placeholder="Enter your mobile number"
                      className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profileCountry"
                      className="mb-2 block text-sm font-semibold"
                    >
                      Country
                    </label>
                    <input
                      id="profileCountry"
                      name="country"
                      value={profile.country}
                      onChange={updateField}
                      maxLength={100}
                      autoComplete="country-name"
                      placeholder="Enter your country"
                      className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profileAddress"
                      className="mb-2 block text-sm font-semibold"
                    >
                      Address
                    </label>
                    <textarea
                      id="profileAddress"
                      name="address"
                      value={profile.address}
                      onChange={updateField}
                      maxLength={250}
                      autoComplete="street-address"
                      rows={3}
                      placeholder="Enter your delivery address"
                      className="w-full resize-y rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                    />
                  </div>

                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-lg bg-orange-500 px-5 py-3 font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {saving ? "Saving..." : "Save Changes"}
                    </button>

                    <button
                      type="button"
                      disabled={saving}
                      onClick={cancelProfileEdit}
                      className="rounded-lg border border-gray-300 px-5 py-3 font-semibold transition hover:bg-gray-50 disabled:opacity-60"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </section>

            <section className="space-y-4 border-t border-gray-200 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">Password & Security</h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Keep your account secure by updating your password.
                  </p>
                </div>

                {!changingPassword && (
                  <button
                    type="button"
                    onClick={() => {
                      setChangingPassword(true);
                      setEditingProfile(false);
                      setError("");
                      setMessage("");
                    }}
                    className="rounded-lg border border-gray-300 px-4 py-2 font-semibold transition hover:bg-gray-50"
                  >
                    Change Password
                  </button>
                )}
              </div>

              {changingPassword && (
                <form
                  onSubmit={handlePasswordSubmit}
                  className="space-y-4 rounded-xl border border-gray-200 p-4 sm:p-5"
                >
                  <div>
                    <label
                      htmlFor="currentPassword"
                      className="mb-2 block text-sm font-semibold"
                    >
                      Current password
                    </label>
                    <input
                      id="currentPassword"
                      type="password"
                      value={currentPassword}
                      onChange={(event) =>
                        setCurrentPassword(event.target.value)
                      }
                      autoComplete="current-password"
                      maxLength={72}
                      required
                      className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="newPassword"
                      className="mb-2 block text-sm font-semibold"
                    >
                      New password
                    </label>
                    <input
                      id="newPassword"
                      type="password"
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={72}
                      required
                      className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Use between 8 and 72 characters.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="confirmPassword"
                      className="mb-2 block text-sm font-semibold"
                    >
                      Confirm new password
                    </label>
                    <input
                      id="confirmPassword"
                      type="password"
                      value={confirmPassword}
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={72}
                      required
                      className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                    />
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-lg bg-orange-500 px-5 py-3 font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {saving ? "Updating..." : "Update Password"}
                    </button>

                    <button
                      type="button"
                      disabled={saving}
                      onClick={cancelPasswordChange}
                      className="rounded-lg border border-gray-300 px-5 py-3 font-semibold transition hover:bg-gray-50 disabled:opacity-60"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </section>
          </div>
        </div>
      </section>
    </main>
  );
}
