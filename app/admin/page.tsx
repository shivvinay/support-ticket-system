
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import {
  Users,
  Ticket,
  MessageSquare,
  CheckCircle,
  LogOut,
  Search,
  RefreshCw,
  ShieldCheck,
  Clock,
  AlertCircle,
} from "lucide-react";

interface TicketItem {
  _id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  user?: {
    name: string;
    email: string;
  };
  createdAt: string;
}

interface Activity {
  _id: string;
  action: string;
  details?: {
    message?: string;
  };
  user?: {
    name: string;
  };
  createdAt: string;
}

interface Stats {
  totalUsers: number;
  totalTickets: number;
  totalComments: number;
  openTickets: number;
  inProgressTickets: number;
  resolvedTickets: number;
  closedTickets: number;
  recentActivities: Activity[];
}

interface EditValues {
  status: string;
  priority: string;
}

export default function AdminDashboard() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");

  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  const [edits, setEdits] = useState<Record<string, EditValues>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      setError("");

      const meResponse = await api.get("/auth/me");
      const currentUser = meResponse.data.user;

      if (currentUser?.role !== "admin") {
        router.replace("/dashboard");
        return;
      }

      const [statsResponse, ticketsResponse] = await Promise.all([
        api.get("/admin/dashboard"),
        api.get("/tickets", {
          params: {
            page,
            limit: 10,
            search: search || undefined,
            status: statusFilter !== "All" ? statusFilter : undefined,
            priority:
              priorityFilter !== "All" ? priorityFilter : undefined,
          },
        }),
      ]);

      const dashboardData = statsResponse.data.stats;

      setStats(dashboardData);
      setActivities(dashboardData.recentActivities || []);

      setTickets(ticketsResponse.data.tickets || []);
      setPages(ticketsResponse.data.pages || 1);
    } catch (err: any) {
      if (err.response?.status === 401) {
        router.replace("/login");
      } else {
        setError(
          err.response?.data?.message ||
            "Dashboard load नहीं हो पाया।"
        );
      }
    } finally {
      setLoading(false);
    }
  }, [router, page, search, statusFilter, priorityFilter]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const updateEdit = (
    id: string,
    field: keyof EditValues,
    value: string
  ) => {
    const ticket = tickets.find((item) => item._id === id);

    if (!ticket) return;

    setEdits((prev) => ({
      ...prev,
      [id]: {
        status: prev[id]?.status ?? ticket.status,
        priority: prev[id]?.priority ?? ticket.priority,
        [field]: value,
      },
    }));
  };

  const saveTicket = async (ticket: TicketItem) => {
    const values = edits[ticket._id] || {
      status: ticket.status,
      priority: ticket.priority,
    };

    try {
      setSavingId(ticket._id);
      setError("");

      await api.patch(`/tickets/${ticket._id}/admin`, {
        status: values.status,
        priority: values.priority,
      });

      setEdits((prev) => {
        const updated = { ...prev };
        delete updated[ticket._id];
        return updated;
      });

      await loadDashboard();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Ticket update नहीं हो पाया।"
      );
    } finally {
      setSavingId(null);
    }
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Login page पर वापस जाएँ
    }

    router.replace("/login");
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0B14] flex items-center justify-center text-white">
        Loading Admin Dashboard...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#0B0B14] text-white">
      <header className="border-b border-white/10 bg-[#10101C]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-purple-600/20 p-3 rounded-xl">
              <ShieldCheck className="text-purple-400" />
            </div>

            <div>
              <h1 className="text-xl font-bold">
                Admin Dashboard
              </h1>
              <p className="text-gray-400 text-sm">
                Support Ticket Management
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={loadDashboard}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10"
            >
              <RefreshCw size={17} />
              Refresh
            </button>

            <button
              onClick={logout}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20"
            >
              <LogOut size={17} />
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400">
            {error}
          </div>
        )}

        {/* Statistics */}

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: "Total Users",
              value: stats?.totalUsers ?? 0,
              icon: Users,
              color: "text-blue-400",
            },
            {
              title: "Total Tickets",
              value: stats?.totalTickets ?? 0,
              icon: Ticket,
              color: "text-purple-400",
            },
            {
              title: "Total Comments",
              value: stats?.totalComments ?? 0,
              icon: MessageSquare,
              color: "text-pink-400",
            },
            {
              title: "Resolved Tickets",
              value: stats?.resolvedTickets ?? 0,
              icon: CheckCircle,
              color: "text-green-400",
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="bg-[#151525] border border-white/10 rounded-2xl p-5"
              >
                <div className="flex justify-between items-center">
                  <p className="text-gray-400 text-sm">
                    {item.title}
                  </p>
                  <Icon className={item.color} size={22} />
                </div>

                <h2 className="text-3xl font-bold mt-4">
                  {item.value}
                </h2>
              </div>
            );
          })}
        </section>

        {/* Ticket Status */}

        <section className="mt-8 bg-[#151525] border border-white/10 rounded-2xl p-5">
          <h2 className="text-lg font-bold mb-5">
            Ticket Status Overview
          </h2>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              {
                name: "Open",
                value: stats?.openTickets ?? 0,
                color: "text-blue-400",
              },
              {
                name: "In Progress",
                value: stats?.inProgressTickets ?? 0,
                color: "text-yellow-400",
              },
              {
                name: "Resolved",
                value: stats?.resolvedTickets ?? 0,
                color: "text-green-400",
              },
              {
                name: "Closed",
                value: stats?.closedTickets ?? 0,
                color: "text-gray-400",
              },
            ].map((item) => (
              <div
                key={item.name}
                className="bg-white/5 rounded-xl p-4"
              >
                <p className="text-gray-400 text-sm">
                  {item.name}
                </p>
                <p className={`text-2xl font-bold mt-2 ${item.color}`}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Tickets */}

        <section className="mt-8">
          <div className="flex flex-wrap justify-between items-center gap-4 mb-5">
            <div>
              <h2 className="text-xl font-bold">
                All Support Tickets
              </h2>
              <p className="text-gray-400 text-sm mt-1">
                Manage user tickets and update their status.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
            <div className="relative">
              <Search
                className="absolute left-3 top-3 text-gray-500"
                size={18}
              />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search tickets..."
                className="w-full bg-[#151525] border border-white/10 rounded-xl py-3 pl-10 pr-4 outline-none focus:border-purple-500"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="bg-[#151525] border border-white/10 rounded-xl px-4 py-3 outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
              <option value="Closed">Closed</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value);
                setPage(1);
              }}
              className="bg-[#151525] border border-white/10 rounded-xl px-4 py-3 outline-none"
            >
              <option value="All">All Priorities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </select>
          </div>

          <div className="space-y-4">
            {tickets.length === 0 ? (
              <div className="bg-[#151525] border border-white/10 rounded-2xl p-10 text-center text-gray-400">
                No tickets found.
              </div>
            ) : (
              tickets.map((ticket) => {
                const currentEdit = edits[ticket._id] || {
                  status: ticket.status,
                  priority: ticket.priority,
                };

                return (
                  <div
                    key={ticket._id}
                    className="bg-[#151525] border border-white/10 rounded-2xl p-5"
                  >
                    <div className="flex flex-col lg:flex-row justify-between gap-5">
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <h3 className="font-semibold text-lg">
                            {ticket.title}
                          </h3>

                          <span className="text-xs px-2 py-1 rounded-full bg-purple-500/10 text-purple-300">
                            {ticket.category}
                          </span>
                        </div>

                        <p className="text-gray-400 text-sm line-clamp-2">
                          {ticket.description}
                        </p>

                        <div className="mt-4 text-sm text-gray-500 flex flex-wrap gap-4">
                          <span>
                            User: {ticket.user?.name || "Unknown"}
                          </span>
                          <span>
                            {ticket.user?.email || ""}
                          </span>
                          <span>
                            {formatDate(ticket.createdAt)}
                          </span>
                        </div>

                        <Link
                          href={`/tickets/${ticket._id}`}
                          className="inline-block mt-4 text-purple-400 hover:text-purple-300 text-sm"
                        >
                          View Ticket & Comments →
                        </Link>
                      </div>

                      <div className="w-full lg:w-64 space-y-3">
                        <div>
                          <label className="block text-xs text-gray-400 mb-2">
                            Update Status
                          </label>

                          <select
                            value={currentEdit.status}
                            onChange={(e) =>
                              updateEdit(
                                ticket._id,
                                "status",
                                e.target.value
                              )
                            }
                            className="w-full bg-[#0B0B14] border border-white/10 rounded-lg p-2.5"
                          >
                            <option value="Open">Open</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Resolved">Resolved</option>
                            <option value="Closed">Closed</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs text-gray-400 mb-2">
                            Update Priority
                          </label>

                          <select
                            value={currentEdit.priority}
                            onChange={(e) =>
                              updateEdit(
                                ticket._id,
                                "priority",
                                e.target.value
                              )
                            }
                            className="w-full bg-[#0B0B14] border border-white/10 rounded-lg p-2.5"
                          >
                            <option value="Low">Low</option>
                            <option value="Medium">Medium</option>
                            <option value="High">High</option>
                            <option value="Urgent">Urgent</option>
                          </select>
                        </div>

                        <button
                          onClick={() => saveTicket(ticket)}
                          disabled={savingId === ticket._id}
                          className="w-full bg-gradient-to-r from-violet-600 to-purple-500 rounded-lg py-2.5 font-medium hover:opacity-90 disabled:opacity-50"
                        >
                          {savingId === ticket._id
                            ? "Saving..."
                            : "Save Changes"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Pagination */}

          <div className="flex justify-center items-center gap-4 mt-6">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-4 py-2 rounded-lg bg-[#151525] disabled:opacity-30"
            >
              Previous
            </button>

            <span className="text-gray-400 text-sm">
              Page {page} of {pages}
            </span>

            <button
              disabled={page >= pages}
              onClick={() => setPage((p) => p + 1)}
              className="px-4 py-2 rounded-lg bg-[#151525] disabled:opacity-30"
            >
              Next
            </button>
          </div>
        </section>

        {/* Recent Activities */}

        <section className="mt-10">
          <h2 className="text-xl font-bold mb-5">
            Recent Activity Logs
          </h2>

          <div className="bg-[#151525] border border-white/10 rounded-2xl p-5">
            {activities.length === 0 ? (
              <p className="text-gray-400 text-sm">
                No recent activities.
              </p>
            ) : (
              <div className="space-y-5">
                {activities.map((activity) => (
                  <div
                    key={activity._id}
                    className="flex gap-3 items-start"
                  >
                    <div className="bg-purple-500/10 p-2 rounded-lg">
                      <Clock
                        size={17}
                        className="text-purple-400"
                      />
                    </div>

                    <div className="flex-1">
                      <p className="text-sm font-medium">
                        {activity.action.replaceAll("_", " ")}
                      </p>

                      <p className="text-gray-400 text-xs mt-1">
                        By {activity.user?.name || "User"} ·{" "}
                        {formatDate(activity.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
