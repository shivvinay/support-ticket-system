
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Ticket,
  Plus,
  LogOut,
  Search,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";
import api from "@/lib/api";

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
}

interface TicketItem {
  _id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
}

const statusColors: Record<string, string> = {
  Open: "bg-blue-500/10 text-blue-400",
  "In Progress": "bg-amber-500/10 text-amber-400",
  Resolved: "bg-green-500/10 text-green-400",
  Closed: "bg-slate-500/10 text-slate-400",
};

const priorityColors: Record<string, string> = {
  Low: "text-slate-400",
  Medium: "text-blue-400",
  High: "text-orange-400",
  Urgent: "text-red-400",
};

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Technical");
  const [priority, setPriority] = useState("Medium");

  const loadDashboard = useCallback(async () => {
    try {
      setError("");

      const [userResponse, ticketResponse] = await Promise.all([
        api.get("/auth/me"),
        api.get("/tickets"),
      ]);

      if (userResponse.data.user.role === "admin") {
        router.replace("/admin");
        return;
      }

      setUser(userResponse.data.user);
      setTickets(ticketResponse.data.tickets || []);
    } catch (err: any) {
      if (err.response?.status === 401) {
        router.replace("/login");
        return;
      }

      setError(
        err.response?.data?.message ||
          "Unable to load dashboard. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleCreateTicket = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    setCreating(true);
    setError("");
    setSuccess("");

    try {
      await api.post("/tickets", {
        title,
        description,
        category,
        priority,
      });

      setTitle("");
      setDescription("");
      setCategory("Technical");
      setPriority("Medium");
      setShowForm(false);
      setSuccess("Your ticket has been created successfully!");

      await loadDashboard();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.errors?.[0]?.msg ||
          "Failed to create ticket."
      );
    } finally {
      setCreating(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Continue to login even if the logout request fails.
    }

    router.replace("/login");
  };

  const filteredTickets = tickets.filter((ticket) => {
    const matchesSearch =
      ticket.title.toLowerCase().includes(search.toLowerCase()) ||
      ticket.description.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "All" || ticket.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const counts = {
    total: tickets.length,
    open: tickets.filter((t) => t.status === "Open").length,
    progress: tickets.filter((t) => t.status === "In Progress").length,
    resolved: tickets.filter(
      (t) => t.status === "Resolved" || t.status === "Closed"
    ).length,
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <div className="text-center">
          <RefreshCw className="mx-auto mb-3 animate-spin text-violet-400" />
          <p className="text-slate-400">Loading dashboard...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/80">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-violet-600 p-2">
              <Ticket size={23} />
            </div>

            <div>
              <h1 className="text-lg font-bold">Support Desk</h1>
              <p className="text-xs text-slate-400">User Dashboard</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold">
                {user?.name || "User"}
              </p>
              <p className="text-xs text-slate-400">
                {user?.email}
              </p>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:bg-slate-800"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Welcome */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm text-violet-400">USER PORTAL</p>
            <h2 className="mt-1 text-2xl font-bold sm:text-3xl">
              Welcome, {user?.name || "User"}!
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Manage your support requests from one place.
            </p>
          </div>

          <button
            onClick={() => {
              setShowForm(!showForm);
              setError("");
              setSuccess("");
            }}
            className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 font-semibold transition hover:bg-violet-700"
          >
            {showForm ? <X size={19} /> : <Plus size={19} />}
            {showForm ? "Close Form" : "Create Ticket"}
          </button>
        </div>

        {/* Messages */}
        {error && (
          <div className="mb-5 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-400">
            {success}
          </div>
        )}

        {/* Statistics */}
        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "Total Tickets",
              value: counts.total,
              icon: Ticket,
              color: "text-violet-400",
            },
            {
              label: "Open Tickets",
              value: counts.open,
              icon: AlertCircle,
              color: "text-blue-400",
            },
            {
              label: "In Progress",
              value: counts.progress,
              icon: Clock,
              color: "text-amber-400",
            },
            {
              label: "Resolved",
              value: counts.resolved,
              icon: CheckCircle2,
              color: "text-green-400",
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-2xl border border-slate-800 bg-slate-900 p-5"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-400">
                    {item.label}
                  </p>
                  <Icon className={item.color} size={22} />
                </div>

                <h3 className="mt-4 text-3xl font-bold">
                  {item.value}
                </h3>
              </div>
            );
          })}
        </section>

        {/* Create Ticket Form */}
        {showForm && (
          <section className="mb-8 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-7">
            <h3 className="mb-6 text-xl font-bold">
              Create New Support Ticket
            </h3>

            <form onSubmit={handleCreateTicket} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Ticket Title
                </label>

                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  minLength={3}
                  maxLength={120}
                  required
                  placeholder="Enter your issue title"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Description
                </label>

                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  minLength={10}
                  maxLength={5000}
                  required
                  rows={4}
                  placeholder="Describe your issue in detail..."
                  className="w-full resize-y rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-violet-500"
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm text-slate-300">
                    Category
                  </label>

                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-violet-500"
                  >
                    <option value="Technical">Technical</option>
                    <option value="Billing">Billing</option>
                    <option value="Account">Account</option>
                    <option value="General">General</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm text-slate-300">
                    Priority
                  </label>

                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-violet-500"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={creating}
                className="w-full rounded-xl bg-violet-600 px-6 py-3 font-semibold transition hover:bg-violet-700 disabled:opacity-60 sm:w-auto"
              >
                {creating ? "Creating..." : "Submit Ticket"}
              </button>
            </form>
          </section>
        )}

        {/* Tickets List */}
        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
          <div className="flex flex-col gap-4 border-b border-slate-800 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-xl font-bold">My Tickets</h3>
              <p className="mt-1 text-sm text-slate-400">
                View and track your support requests.
              </p>
            </div>

            <button
              onClick={loadDashboard}
              className="flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
            >
              <RefreshCw size={15} />
              Refresh
            </button>
          </div>

          {/* Search and Filter */}
          <div className="flex flex-col gap-3 border-b border-slate-800 p-5 sm:flex-row">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tickets..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-violet-500"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
            >
              <option value="All">All Status</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
              <option value="Closed">Closed</option>
            </select>
          </div>

          {/* Ticket Cards */}
          <div className="divide-y divide-slate-800">
            {filteredTickets.length === 0 ? (
              <div className="px-5 py-16 text-center">
                <Ticket
                  size={42}
                  className="mx-auto mb-4 text-slate-600"
                />

                <h4 className="text-lg font-semibold">
                  No Tickets Found
                </h4>

                <p className="mt-2 text-sm text-slate-400">
                  Create a ticket to get support for your issue.
                </p>
              </div>
            ) : (
              filteredTickets.map((ticket) => (
                <div
                  key={ticket._id}
                  className="flex flex-col gap-4 p-5 transition hover:bg-slate-800/30 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="text-xs text-slate-500">
                        #{ticket._id.slice(-8)}
                      </span>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          statusColors[ticket.status] ||
                          "bg-slate-700 text-slate-300"
                        }`}
                      >
                        {ticket.status}
                      </span>
                    </div>

                    <h4 className="truncate font-semibold text-white">
                      {ticket.title}
                    </h4>

                    <p className="mt-1 line-clamp-2 text-sm text-slate-400">
                      {ticket.description}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
                      <span>{ticket.category}</span>

                      <span
                        className={
                          priorityColors[ticket.priority] || ""
                        }
                      >
                        {ticket.priority} Priority
                      </span>

                      <span>
                        {new Date(ticket.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <Link
                    href={`/tickets/${ticket._id}`}
                    className="shrink-0 rounded-lg border border-violet-500/40 px-4 py-2 text-center text-sm font-medium text-violet-400 transition hover:bg-violet-500/10"
                  >
                    View Details
                  </Link>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
