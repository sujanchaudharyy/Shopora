import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import api from "../../services/api";

const money = (value) => `Rs. ${Number(value || 0).toLocaleString("en-IN")}`;

const periods = [
  { label: "Last 7 days", value: "7days" },
  { label: "Last 30 days", value: "30days" },
  { label: "Last 12 months", value: "12months" },
];

export default function SalesChart() {
  const [period, setPeriod] = useState("7days");
  const [data, setData] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadSales() {
      setLoading(true);
      setError("");

      try {
        const response = await api.get("/admin/sales", {
          params: { period },
        });

        const result = response?.data?.data || response?.data;

        if (!cancelled) {
          setData(result.chartData || []);
          setSummary(result.summary || null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err?.response?.data?.message ||
              "Unable to load sales data. Please try again.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadSales();

    return () => {
      cancelled = true;
    };
  }, [period]);

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Sales Analytics</h2>
          <p className="mt-1 text-sm text-gray-500">
            Revenue and order trends from your store.
          </p>
        </div>

        <select
          value={period}
          onChange={(event) => setPeriod(event.target.value)}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2"
          aria-label="Sales date range"
        >
          {periods.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="rounded-xl border border-gray-200 p-8 text-center text-gray-500">
          Loading sales analytics...
        </p>
      ) : error ? (
        <p
          role="alert"
          className="rounded-xl border border-red-200 p-5 text-red-700"
        >
          {error}
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["Revenue (non-cancelled)", money(summary?.totalRevenue)],
              ["Non-cancelled orders", summary?.totalOrders ?? 0],
              ["Average order value", money(summary?.averageOrderValue)],
              ["Delivered revenue", money(summary?.deliveredRevenue)],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl border border-gray-200 bg-white p-5"
              >
                <p className="text-sm text-gray-500">{label}</p>
                <p className="mt-2 text-xl font-bold text-gray-900">{value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <h3 className="mb-5 font-bold text-gray-900">
                Revenue over time
              </h3>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="label" />
                    <YAxis tickFormatter={(value) => `Rs. ${value}`} />
                    <Tooltip formatter={(value) => [money(value), "Revenue"]} />
                    <Line
                      type="monotone"
                      dataKey="revenue"
                      name="Revenue"
                      stroke="#2563eb"
                      strokeWidth={3}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <h3 className="mb-5 font-bold text-gray-900">Orders over time</h3>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="label" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar
                      dataKey="orders"
                      name="Orders"
                      fill="#0d9488"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
