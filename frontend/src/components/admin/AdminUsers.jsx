import { useEffect, useMemo, useState } from "react";
import api from "../../services/api";

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadUsers() {
      try {
        setLoading(true);
        setError("");

        const { data } = await api.get("/admin/users");

        if (!cancelled) setUsers(data.users || []);
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || "Unable to load customers."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadUsers();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return users;

    return users.filter((user) =>
      [user.name, user.email, user.role]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query))
    );
  }, [users, search]);

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
          Customers & Users
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          View registered accounts and their registration dates.
        </p>
      </div>

      <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm text-gray-500">Total accounts</p>
            <p className="text-2xl font-bold text-gray-900">
              {loading ? "..." : users.length}
            </p>
          </div>

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, email, or role..."
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm
                       outline-none transition focus:border-indigo-500 focus:ring-2
                       focus:ring-indigo-100 sm:max-w-sm"
          />
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </p>
        )}

        {loading ? (
          <p className="py-8 text-center text-sm text-gray-500">
            Loading users...
          </p>
        ) : !error && filteredUsers.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">
            No matching users found.
          </p>
        ) : !error ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-\[600px\] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">User</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Joined</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredUsers.map((user) => (
                  <tr key={user._id} className="hover:bg-gray-50">
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center
                                        justify-center rounded-full bg-indigo-100
                                        font-bold text-indigo-700">
                          {(user.name || user.email || "U")
                            .charAt(0)
                            .toUpperCase()}
                        </div>
                        <span className="font-semibold text-gray-900">
                          {user.name || "Unnamed user"}
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-4 text-gray-600">{user.email}</td>

                    <td className="px-4 py-4">
                      <span className="rounded-full bg-gray-100 px-3 py-1 text-xs
                                       font-semibold capitalize text-gray-700">
                        {user.role || "user"}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-gray-500">
                      {user.createdAt
                        ? new Date(user.createdAt).toLocaleDateString()
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </section>
  );
};
