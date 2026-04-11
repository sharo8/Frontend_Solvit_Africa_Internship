import { useState, useRef } from 'react';
import { filesApi } from '../../api/endpoints';
import { ImagePlus, Link2 } from 'lucide-react';

interface ProfilePhotoInputProps {
  value: string | undefined;
  onChange: (url: string | undefined) => void;
  label?: string;
  optional?: boolean;
}

export default function ProfilePhotoInput({
  value,
  onChange,
  label = 'Profile Photo',
  optional = true,
}: ProfilePhotoInputProps) {
  const [mode, setMode] = useState<'url' | 'file'>('url');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setUploadError('Please select an image (JPEG, PNG, GIF, or WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Image must be less than 5 MB.');
      return;
    }
    setUploadError('');
    setUploading(true);
    try {
      const { data } = await filesApi.upload(file);
      onChange(data.url);
    } catch {
      setUploadError('Upload failed. Please try again.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const inputClass =
    'w-full rounded-xl border px-3 py-2.5 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent';
  const inputStyle = { borderColor: 'var(--border)', background: 'var(--surface)' };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-m)' }}>
        {label} {optional && <span className="font-normal text-slate-400">(optional)</span>}
      </label>

      <div className="flex gap-2 mb-2">
        <button
          type="button"
          onClick={() => { setMode('url'); setUploadError(''); }}
          className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
            mode === 'url' ? 'bg-[var(--accent)] text-white' : 'bg-[var(--surface2)]'
          }`}
          style={mode !== 'url' ? { color: 'var(--text-m)' } : undefined}
        >
          <Link2 size={16} />
          URL
        </button>
        <button
          type="button"
          onClick={() => { setMode('file'); setUploadError(''); fileInputRef.current?.click(); }}
          className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
            mode === 'file' ? 'bg-[var(--accent)] text-white' : 'bg-[var(--surface2)]'
          }`}
          style={mode !== 'file' ? { color: 'var(--text-m)' } : undefined}
        >
          <ImagePlus size={16} />
          Upload from computer
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {mode === 'url' ? (
        <input
          type="url"
          placeholder="https://example.com/photo.jpg"
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value?.trim() || undefined)}
          className={inputClass}
          style={inputStyle}
        />
      ) : (
        <div className="flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm" style={inputStyle}>
          {value ? (
            <>
              <img
                src={value.startsWith('http') ? value : `${import.meta.env.VITE_API_URL || ''}${value}`}
                alt="Preview"
                className="h-12 w-12 rounded-lg object-cover"
              />
              <span className="flex-1 truncate" style={{ color: 'var(--text-m)' }}>Photo selected</span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="text-sm font-medium"
                style={{ color: 'var(--accent)' }}
              >
                Change
              </button>
              <button
                type="button"
                onClick={() => onChange(undefined)}
                className="text-sm text-red-600 hover:underline"
              >
                Remove
              </button>
            </>
          ) : uploading ? (
            <span style={{ color: 'var(--text-m)' }}>Uploading...</span>
          ) : (
            <>
              <span className="flex-1" style={{ color: 'var(--text-m)' }}>No photo selected</span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-white"
                style={{ background: 'var(--accent)' }}
              >
                Choose file
              </button>
            </>
          )}
        </div>
      )}

      {uploadError && <p className="text-sm text-red-600">{uploadError}</p>}
    </div>
  );
}
