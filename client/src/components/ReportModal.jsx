import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flag } from 'lucide-react';
import Modal from './Modal';
import { useApp } from '../context/AppContext';
import { REPORT_REASONS } from '../lib/constants';

export default function ReportModal({ open, onClose, target }) {
  const { user, submitReport, notify } = useApp();
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (open) {
      setReason('');
      setDetails('');
      setError('');
      setSubmitted(false);
    }
  }, [open, target?.id]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!REPORT_REASONS.includes(reason)) {
      setError('Choose a reason for the report.');
      return;
    }
    if (details.trim().length < 10) {
      setError('Describe the issue in at least 10 characters.');
      return;
    }
    if (details.trim().length > 600) {
      setError('Keep the description under 600 characters.');
      return;
    }
    try {
      await submitReport({
        targetType: target.type,
        targetId: target.id,
        targetLabel: target.label,
        reason,
        details,
      });
      setSubmitted(true);
      notify('Report submitted. An administrator will review it.');
    } catch (submitError) {
      setError(submitError.message || 'The report could not be submitted.');
    }
  }

  return (
    <Modal open={open} onClose={onClose} labelledBy="report-modal-title" size="max-w-lg">
      <div className="p-7 sm:p-9">
        {submitted ? (
          <div className="py-4 text-center">
            <span className="mx-auto mb-5 flex h-12 w-12 items-center justify-center border border-forest/30 bg-[#E9EFEA] text-forest">
              <Flag size={19} strokeWidth={1.5} />
            </span>
            <h2 id="report-modal-title" className="font-display text-[34px] leading-none">
              Report received
            </h2>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-ink-muted">
              Thank you for helping keep the directory trustworthy. Our moderation desk reviews every report and
              records the outcome in the admin log.
            </p>
            <button type="button" onClick={onClose} className="btn btn-outline btn-sm mt-7">
              <span className="relative z-10">Close</span>
            </button>
          </div>
        ) : (
          <>
            <p className="eyebrow text-clay">Moderation desk</p>
            <h2 id="report-modal-title" className="mt-4 pr-10 font-display text-[34px] leading-[1.02]">
              Report an issue
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              You are reporting: <span className="font-medium text-ink">{target?.label || 'this item'}</span>
            </p>

            {!user ? (
              <div className="mt-7 border border-line bg-stone p-5">
                <p className="text-sm leading-relaxed text-ink-soft">
                  Please sign in to submit a report so the moderation desk can follow up with you.
                </p>
                <Link to="/auth" onClick={onClose} className="btn btn-primary btn-sm mt-5">
                  <span className="relative z-10">Sign in to report</span>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
                <div>
                  <label htmlFor="report-reason" className="field-label">
                    Reason
                  </label>
                  <select
                    id="report-reason"
                    className="field"
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    aria-invalid={Boolean(error && !reason)}
                  >
                    <option value="">Select a reason</option>
                    {REPORT_REASONS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="report-details" className="field-label">
                    What should we know?
                  </label>
                  <textarea
                    id="report-details"
                    rows={4}
                    maxLength={600}
                    className="field"
                    placeholder="Share specific details so the moderation desk can verify the issue."
                    value={details}
                    onChange={(event) => setDetails(event.target.value)}
                    aria-invalid={Boolean(error && details.trim().length < 10)}
                  />
                  <p className="field-hint">{details.length}/600 characters · minimum 10</p>
                </div>
                {error && (
                  <p className="field-error" role="alert">
                    {error}
                  </p>
                )}
                <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
                  <button type="button" onClick={onClose} className="btn btn-outline btn-sm">
                    <span className="relative z-10">Cancel</span>
                  </button>
                  <button type="submit" className="btn btn-clay btn-sm">
                    <span className="relative z-10">Submit report</span>
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
