
import { useEffect, useState } from "react";
import {
  MessageCircle,
  Send,
  Loader2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import {
  getTaskComments,
  addComment,
} from "../../services/commentService";

const TaskComments = ({ taskId }) => {
  const [comments, setComments] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitError, setSubmitError] = useState("");

  // Fetch comments for the task
  const fetchComments = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getTaskComments(taskId);
      setComments(data.comments || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load comments. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComments();
  }, [taskId]);

  // Format comment date
  const formatDate = (date) => {
    if (!date) return "";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "";
    }

    return parsedDate.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  // Get author initials
  const getInitials = (name) => {
    if (!name) return "U";

    return name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();
  };

  // Submit a new comment
  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedMessage = message.trim();

    if (!trimmedMessage) {
      setSubmitError("Please enter a comment.");
      return;
    }

    if (trimmedMessage.length > 1000) {
      setSubmitError("Comment cannot exceed 1000 characters.");
      return;
    }

    try {
      setSubmitting(true);
      setSubmitError("");

      const data = await addComment(taskId, trimmedMessage);

      if (data.comment) {
        setComments((previousComments) => [
          ...previousComments,
          data.comment,
        ]);
      } else {
        await fetchComments();
      }

      setMessage("");
    } catch (err) {
      setSubmitError(
        err.response?.data?.message ||
          "Unable to add comment. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      {/* Section Heading */}
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-100 p-3 text-indigo-600">
            <MessageCircle size={21} />
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Task Discussion
            </h2>

            <p className="text-sm text-slate-500">
              Share updates and discuss this task with your team.
            </p>
          </div>
        </div>

        <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-semibold text-indigo-700">
          {comments.length} {comments.length === 1 ? "Comment" : "Comments"}
        </span>
      </div>

      {/* Comments List */}
      {loading ? (
        <div className="py-10 text-center">
          <RefreshCw
            size={24}
            className="mx-auto animate-spin text-indigo-600"
          />

          <p className="mt-3 text-sm text-slate-500">
            Loading comments...
          </p>
        </div>
      ) : error ? (
        <div className="rounded-xl bg-red-50 p-5 text-center">
          <AlertCircle
            size={24}
            className="mx-auto text-red-500"
          />

          <p className="mt-2 text-sm text-red-700">
            {error}
          </p>

          <button
            type="button"
            onClick={fetchComments}
            className="mt-3 text-sm font-semibold text-red-700 underline"
          >
            Try Again
          </button>
        </div>
      ) : comments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-10 text-center">
          <MessageCircle
            size={30}
            className="mx-auto text-slate-300"
          />

          <p className="mt-3 font-semibold text-slate-600">
            No comments yet
          </p>

          <p className="mt-1 text-sm text-slate-400">
            Be the first to start the discussion.
          </p>
        </div>
      ) : (
        <div className="max-h-[450px] space-y-5 overflow-y-auto pr-2">
          {comments.map((comment) => (
            <div
              key={comment._id}
              className="flex items-start gap-3"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
                {getInitials(comment.author?.name)}
              </div>

              <div className="min-w-0 flex-1 rounded-xl bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-slate-800">
                    {comment.author?.name || "Unknown User"}
                  </p>

                  <span className="text-xs text-slate-400">
                    {formatDate(comment.createdAt)}
                  </span>
                </div>

                <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
                  {comment.message}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Comment Form */}
      <form
        onSubmit={handleSubmit}
        className="mt-6 border-t border-slate-100 pt-5"
      >
        <label
          htmlFor="task-comment"
          className="mb-2 block text-sm font-semibold text-slate-700"
        >
          Add a comment
        </label>

        <textarea
          id="task-comment"
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            setSubmitError("");
          }}
          placeholder="Write your thoughts or share an update..."
          rows={3}
          maxLength={1000}
          disabled={submitting}
          className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:opacity-60"
        />

        <div className="mt-2 flex items-center justify-between">
          <span className="text-xs text-slate-400">
            {message.length}/1000 characters
          </span>

          <button
            type="submit"
            disabled={submitting || !message.trim()}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Posting...
              </>
            ) : (
              <>
                <Send size={16} />
                Post Comment
              </>
            )}
          </button>
        </div>

        {submitError && (
          <p className="mt-3 flex items-center gap-2 text-sm font-medium text-red-600">
            <AlertCircle size={16} />
            {submitError}
          </p>
        )}
      </form>
    </div>
  );
};

export default TaskComments;
