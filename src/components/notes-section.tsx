"use client";

import {
  useState,
  type FormEvent,
} from "react";

import {
  MessageSquare,
  Send,
  Loader2,
  AlertCircle,
  LockKeyhole,
} from "lucide-react";

import {
  createRequestNote,
  ApiClientError,
} from "@/lib/api-client";

import { createNoteSchema } from "@/lib/validation";

import type { RequestNote } from "@/types";

interface NotesSectionProps {
  requestId: string;
  notes: RequestNote[];
  onNoteAdded: () => void;
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

export default function NotesSection({
  requestId,
  notes,
  onNoteAdded,
}: NotesSectionProps) {
  const [content, setContent] = useState("");

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (submitting) return;

    setError(null);

    const result = createNoteSchema.safeParse({
      content,
    });

    if (!result.success) {
      setError(
        result.error.issues[0]?.message ??
          "Enter a valid note."
      );

      return;
    }

    setSubmitting(true);

    try {
      await createRequestNote(
        requestId,
        result.data
      );

      setContent("");
      onNoteAdded();
    } catch (error: unknown) {
      if (error instanceof ApiClientError) {
        setError(
          error.details?.content?.[0] ??
            error.message
        );
      } else {
        setError(
          error instanceof Error
            ? error.message
            : "Unable to add note. Please try again."
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="surface p-5 sm:p-7">
      <div className="mb-6 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-stone-50 text-stone-600">
          <MessageSquare size={19} />
        </div>

        <div>
          <h2 className="text-base font-semibold text-stone-900">
            Activity and notes

            <span className="ml-2 rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 text-xs font-medium text-stone-500">
              {notes.length}
            </span>
          </h2>

          <p className="mt-1 text-sm text-stone-500">
            A permanent record of conversations and decisions.
          </p>
        </div>
      </div>

      {notes.length === 0 ? (
        <div className="rounded-lg border border-dashed border-stone-200 bg-stone-50 px-4 py-9 text-center">
          <MessageSquare
            size={26}
            strokeWidth={1.5}
            className="mx-auto mb-3 text-stone-400"
          />

          <p className="text-sm font-medium text-stone-700">
            No notes yet
          </p>

          <p className="mt-1 text-xs leading-relaxed text-stone-500">
            Add the first note to start documenting this request.
          </p>
        </div>
      ) : (
        <ol className="space-y-5">
          {notes.map((note, index) => (
            <li
              key={note.id}
              className="relative flex items-start gap-3"
            >
              {index < notes.length - 1 && (
                <div className="absolute top-9 bottom-[-20px] left-[15px] w-px bg-stone-200" />
              )}

              <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-500">
                <MessageSquare size={14} />
              </div>

              <div className="min-w-0 flex-1 rounded-lg border border-stone-200 bg-stone-50/60 p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-stone-700">
                    Support note
                  </span>

                  <time
                    dateTime={note.createdAt}
                    className="text-xs text-stone-500"
                  >
                    {formatDate(note.createdAt)}
                  </time>
                </div>

                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-stone-700">
                  {note.content}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-7 space-y-3 border-t border-stone-200 pt-6"
      >
        <label
          htmlFor="note-content"
          className="block text-sm font-semibold text-stone-800"
        >
          Add a note
        </label>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            <AlertCircle
              size={16}
              className="mt-0.5 shrink-0"
            />

            {error}
          </div>
        )}

        <textarea
          id="note-content"
          value={content}
          onChange={(event) => {
            setContent(event.target.value);
            setError(null);
          }}
          placeholder="Document a customer conversation, review or decision..."
          rows={4}
          maxLength={5000}
          disabled={submitting}
          className="form-control min-h-28 resize-y leading-relaxed"
        />

        <div className="flex items-center justify-between gap-3 text-xs text-stone-400">
          <span className="inline-flex items-center gap-1.5">
            <LockKeyhole size={13} />

            Notes cannot be edited or deleted.
          </span>

          <span className="shrink-0">
            {content.length}/5000
          </span>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={submitting || !content.trim()}
            className="primary-button w-full sm:w-auto"
          >
            {submitting ? (
              <Loader2
                size={16}
                className="animate-spin"
              />
            ) : (
              <Send size={15} />
            )}

            {submitting ? "Adding note..." : "Add note"}
          </button>
        </div>
      </form>
    </section>
  );
}