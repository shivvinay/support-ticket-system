
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Ticket,
  Send,
  Clock,
  RefreshCw,
  MessageCircle,
} from "lucide-react";

import api from "@/lib/api";

interface TicketData {
  _id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
  user: {
    _id: string;
    name: string;
    email: string;
  };
}

interface CommentData {
  _id: string;
  message: string;
  createdAt: string;
  user: {
    _id: string;
    name: string;
    email: string;
    role?: string;
  };
}

interface CurrentUser {
  _id: string;
  name: string;
  email: string;
  role: string;
}

interface Props {
  ticketId: string;
}

export default function TicketDetailsClient({
  ticketId,
}: Props) {
  const router = useRouter();

  const [ticket, setTicket] = useState<TicketData | null>(null);
  const [comments, setComments] = useState<CommentData[]>([]);
  const [user, setUser] = useState<CurrentUser | null>(null);

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const loadTicket = useCallback(async () => {
    try {
      setError("");

      const [userResponse, ticketResponse, commentsResponse] =
        await Promise.all([
          api.get("/auth/me"),
          api.get(`/tickets/${ticketId}`),
          api.get(`/comments/${ticketId}`),
        ]);

      setUser(userResponse.data.user);
      setTicket(ticketResponse.data.ticket);
      setComments(commentsResponse.data.comments || []);
    } catch (err: any) {
      if (err.response?.status === 401) {
        router.replace("/login");
        return;
      }

      if (
        err.response?.status === 403 ||
        err.response?.status === 404
      ) {
        setError(
          "Ticket not found or you do not have permission to view it."
        );
        return;
      }

      setError(
        err.response?.data?.message ||
          "Failed to load ticket details."
      );
    } finally {
      setLoading(false);
    }
  }, [ticketId, router]);

  useEffect(() => {
    if (ticketId) {
      loadTicket();
    }
  }, [ticketId, loadTicket]);

  const handleSendComment = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!message.trim()) return;

    setSending(true);
    setError("");

    try {
      await api.post(`/comments/${ticketId}`, {
        message: message.trim(),
      });

      setMessage("");
      await loadTicket();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.errors?.[0]?.msg ||
          "Failed to send comment."
      );
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <RefreshCw className="animate-spin text-violet-400" />
      </main>
    );
  }

  if (!ticket) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-white">
        <div className="text-center">
          <h2 className="text-xl font-bold">
            Unable to Open Ticket
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            {error}
          </p>

          <Link
            href="/dashboard"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-3"
          >
            <ArrowLeft size={17} />
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  const isAdmin = user?.role === "admin";
  const isOwner = ticket.user?._id === user?._id;
  const canComment =
    ticket.status !== "Closed" && (isOwner || isAdmin);

  const statusColors: Record<string, string> = {
    Open: "bg-blue-500/10 text-blue-400",
    "In Progress": "bg-amber-500/10 text-amber-400",
    Resolved: "bg-green-500/10 text-green-400",
    Closed: "bg-slate-500/10 text-slate-400",
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      {/* Header */}

      <header className="border-b border-slate-800 bg-slate-900">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <Ticket className="text-violet-400" size={25} />
            <h1 className="font-bold">Support Desk</h1>
          </div>

          <span className="text-sm text-slate-400">
            {user?.name}
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-8">
        <Link
          href={isAdmin ? "/admin" : "/dashboard"}
          className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        {error && (
          <div className="mb-5 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Ticket Details */}

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-7">
          <div className="flex flex-col justify-between gap-4 sm:flex-row">
            <div>
              <p className="text-xs text-violet-400">
                TICKET #{ticket._id.slice(-8)}
              </p>

              <h2 className="mt-2 text-2xl font-bold">
                {ticket.title}
              </h2>

              <p className="mt-2 text-sm text-slate-400">
                Created by {ticket.user?.name || "User"}
              </p>
            </div>

            <span
              className={`h-fit w-fit rounded-full px-4 py-2 text-sm font-medium ${
                statusColors[ticket.status] ||
                "bg-slate-700 text-slate-300"
              }`}
            >
              {ticket.status}
            </span>
          </div>

          <div className="my-6 grid grid-cols-1 gap-4 border-y border-slate-800 py-5 sm:grid-cols-3">
            <div>
              <p className="text-xs text-slate-500">
                Category
              </p>
              <p className="mt-1 font-medium">
                {ticket.category}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">
                Priority
              </p>
              <p className="mt-1 font-medium">
                {ticket.priority}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">
                Created
              </p>
              <p className="mt-1 flex items-center gap-2 text-sm">
                <Clock size={15} className="text-slate-400" />
                {new Date(ticket.createdAt).toLocaleString()}
              </p>
            </div>
          </div>

          <h3 className="mb-3 font-semibold">
            Description
          </h3>

          <p className="whitespace-pre-wrap text-sm leading-7 text-slate-300">
            {ticket.description}
          </p>
        </section>

        {/* Comments */}

        <section className="mt-7 rounded-2xl border border-slate-800 bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-800 p-5">
            <div className="flex items-center gap-2">
              <MessageCircle className="text-violet-400" />
              <h3 className="text-lg font-bold">
                Conversation ({comments.length})
              </h3>
            </div>

            <button
              onClick={loadTicket}
              className="rounded-lg border border-slate-700 p-2 text-slate-400 hover:bg-slate-800"
              title="Refresh comments"
            >
              <RefreshCw size={17} />
            </button>
          </div>

          <div className="space-y-5 p-5">
            {comments.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No comments yet. Start the conversation.
              </p>
            ) : (
              comments.map((comment) => {
                const ownComment =
                  comment.user?._id === user?._id;

                return (
                  <div
                    key={comment._id}
                    className={`flex ${
                      ownComment ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl p-4 sm:max-w-[75%] ${
                        ownComment
                          ? "bg-violet-600/20 border border-violet-500/20"
                          : "bg-slate-800 border border-slate-700"
                      }`}
                    >
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold">
                          {comment.user?.name || "User"}
                        </span>

                        {comment.user?.role === "admin" && (
                          <span className="rounded-full bg-amber-500/10 px-2 py-1 text-xs text-amber-400">
                            Admin
                          </span>
                        )}
                      </div>

                      <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-200">
                        {comment.message}
                      </p>

                      <p className="mt-3 text-right text-xs text-slate-500">
                        {new Date(comment.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Comment Form */}

          {canComment ? (
            <form
              onSubmit={handleSendComment}
              className="border-t border-slate-800 p-5"
            >
              <label className="mb-3 block text-sm font-medium text-slate-300">
                Write a Reply
              </label>

              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type your message here..."
                rows={3}
                maxLength={2000}
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
              />

              <div className="mt-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <p className="text-xs text-slate-500">
                  Maximum 2000 characters
                </p>

                <button
                  type="submit"
                  disabled={sending || !message.trim()}
                  className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold transition hover:bg-violet-700 disabled:opacity-50"
                >
                  <Send size={16} />
                  {sending ? "Sending..." : "Send Reply"}
                </button>
              </div>
            </form>
          ) : (
            <div className="border-t border-slate-800 p-5 text-center text-sm text-slate-400">
              This ticket is closed. Comments are disabled.
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
