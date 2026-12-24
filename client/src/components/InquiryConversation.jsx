import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { formatDateTime } from '../lib/format';

export default function InquiryConversation({ inquiry, viewerRole, onSendMessage }) {
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const listRef = useRef(null);
  const closed = inquiry.status === 'Closed';
  const messageCount = inquiry.messages.length;

  useEffect(() => {
    setBody('');
    setError('');
  }, [inquiry.id]);

  useEffect(() => {
    const node = listRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messageCount, inquiry.id]);

  const ordered = [...inquiry.messages].sort(
    (a, b) => new Date(a.at).getTime() - new Date(b.at).getTime(),
  );

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    const clean = body.trim();
    if (clean.length < 2) {
      setError('Write a short reply before sending.');
      return;
    }
    if (clean.length > 2000) {
      setError('Keep replies under 2,000 characters.');
      return;
    }
    const sent = await onSendMessage(clean);
    if (sent !== false) {
      setBody('');
    }
  }

  return (
    <div>
      <div
        ref={listRef}
        className="max-h-[380px] space-y-4 overflow-y-auto pr-1 sm:max-h-[420px]"
        aria-live="polite"
        aria-label="Conversation history"
      >
        {ordered.map((message) => {
          const own = message.senderRole === viewerRole;
          return (
            <div key={message.id} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[90%] border px-4 py-3 sm:max-w-[78%] ${
                  own ? 'border-ink bg-ink text-stone-50' : 'border-line bg-stone-50 text-ink'
                }`}
              >
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <span
                    className={`font-sans text-[9px] font-semibold uppercase tracking-[0.14em] ${
                      own ? 'text-stone-50/55' : 'text-clay'
                    }`}
                  >
                    {own ? 'You' : message.senderName}
                  </span>
                  <span
                    className={`font-sans text-[9px] ${own ? 'text-stone-50/45' : 'text-stone-400'}`}
                  >
                    {formatDateTime(message.at)}
                  </span>
                </div>
                <p className="whitespace-pre-line break-words font-sans text-[13px] leading-relaxed">
                  {message.body}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {closed ? (
        <p className="mt-5 border border-line bg-stone px-4 py-3 font-sans text-xs leading-relaxed text-ink-muted">
          This conversation is closed. The full history stays here for your records.
        </p>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-5 border-t border-line pt-4">
          <label htmlFor={`reply-${inquiry.id}`} className="field-label">
            {viewerRole === 'designer' ? 'Reply to client' : 'Reply to studio'}
          </label>
          <textarea
            id={`reply-${inquiry.id}`}
            rows={3}
            maxLength={2000}
            value={body}
            onChange={(event) => {
              setBody(event.target.value);
              if (error) setError('');
            }}
            placeholder={
              viewerRole === 'designer'
                ? 'Answer the brief, ask for drawings or suggest a site visit…'
                : 'Share a drawing, a preferred time or a question for the studio…'
            }
            className="field min-h-[92px]"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `reply-error-${inquiry.id}` : undefined}
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="font-sans text-[10px] text-ink-muted">
              {body.length}/2000 · plain text only, HTML is stripped
            </p>
            <button type="submit" className="btn btn-primary btn-sm">
              <span className="relative z-10">Send reply</span>
              <Send size={13} className="relative z-10" aria-hidden="true" />
            </button>
          </div>
          {error && (
            <p id={`reply-error-${inquiry.id}`} className="field-error" role="alert">
              {error}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
