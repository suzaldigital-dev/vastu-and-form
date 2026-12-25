import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabaseClient';

export default function ImageUploadField({ value, onChange, label, hint, accept = 'image/*' }) {
  const { user } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      if (!supabase || !user) throw new Error('Sign in to upload images.');
      const folder = user.id;
      const path = `${folder}/${Date.now()}-${file.name}`;
      const { error: uploadError } = await supabase.storage.from('media').upload(path, file);
      if (uploadError) throw uploadError;
      const publicUrl = supabase.storage.from('media').getPublicUrl(path).data.publicUrl;
      onChange(publicUrl);
    } catch (uploadError) {
      setError(uploadError?.message || 'The image could not be uploaded.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3">
      <label className="field-label">{label}</label>
      <input
        type="file"
        accept={accept}
        onChange={handleFile}
        disabled={busy}
        aria-label={label}
      />
      {busy && (
        <p className="mt-2 font-sans text-[11px] text-ink-muted" role="status">
          Uploading…
        </p>
      )}
      {value && (
        <div className="mt-3 h-24 w-full max-w-sm overflow-hidden border border-line bg-stone-200">
          <img src={value} alt="Upload preview" className="h-full w-full object-cover" />
        </div>
      )}
      {hint && <p className="mt-2 font-sans text-[10.5px] leading-relaxed text-ink-muted">{hint}</p>}
      {error && <p className="mt-2 font-sans text-[11px] text-clay-deep" role="alert">{error}</p>}
    </div>
  );
}
