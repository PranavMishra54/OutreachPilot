import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { fetchProfile, uploadResume } from '@/lib/api';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ACCEPTED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isAcceptedFile(file: File): boolean {
  if (ACCEPTED_MIME_TYPES.has(file.type)) return true;
  const lower = file.name.toLowerCase();
  return (
    lower.endsWith('.pdf') ||
    lower.endsWith('.png') ||
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg') ||
    lower.endsWith('.webp')
  );
}

export default function ResumeUploadPage() {
  const { user, loading: authLoading } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loadingExisting, setLoadingExisting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [justUploaded, setJustUploaded] = useState(false);
  const [extractedSummary, setExtractedSummary] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoadingExisting(true);

    fetchProfile()
      .then((profile) => {
        if (!active || !profile) return;
        if (profile.resume_url) {
          setUploadedUrl(profile.resume_url);
          setUploadedFileName(profile.resume_file_name || 'Uploaded resume');
        }
      })
      .catch(() => {
        // Non-blocking if profile doesn't exist yet
      })
      .finally(() => {
        if (active) setLoadingExisting(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!selectedFile || !selectedFile.type.startsWith('image/')) {
      setPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedFile]);

  const validateAndSelectFile = (file: File | undefined | null) => {
    if (!file) return;
    setError(null);
    setJustUploaded(false);

    if (!isAcceptedFile(file)) {
      setError('Unsupported file format. Please upload a PDF or an image (PNG, JPG, WebP).');
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError(
        `File is ${formatBytes(file.size)}. Maximum allowed file size is 5 MB.`
      );
      return;
    }

    setSelectedFile(file);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    validateAndSelectFile(event.target.files?.[0]);
    event.target.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    validateAndSelectFile(event.dataTransfer.files?.[0]);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Please choose a PDF or image file first.');
      return;
    }

    setError(null);
    setUploading(true);
    setJustUploaded(false);

    try {
      const res = await uploadResume(selectedFile);
      setUploadedUrl(res.resumeUrl);
      setUploadedFileName(res.resumeFileName || selectedFile.name);
      setSelectedFile(null);
      setJustUploaded(true);

      if (res.extracted) {
        const filled = [
          res.extracted.education && 'education',
          res.extracted.companies && 'companies',
          res.extracted.skills && 'skills',
          res.extracted.interests && 'interests',
          res.extracted.goal && 'target role',
          res.extracted.background && 'resume summary',
        ].filter(Boolean);
        setExtractedSummary(
          filled.length > 0
            ? `Autofilled ${filled.join(', ')} in your profile.`
            : null
        );
      } else {
        setExtractedSummary(null);
      }
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Failed to upload resume. Please try again.'
      );
    } finally {
      setUploading(false);
    }
  };

  const isSelectedPdf =
    selectedFile &&
    (selectedFile.type === 'application/pdf' ||
      selectedFile.name.toLowerCase().endsWith('.pdf'));

  return (
    <main className="mx-auto max-w-screen-2xl px-5 pb-16 pt-24 sm:px-8 sm:pb-20 sm:pt-28">
      <header className="mx-auto mb-8 max-w-4xl text-center">
        <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
          Upload your resume.
        </h1>
        <p className="mt-4 font-inter text-lg leading-relaxed text-ink/65">
          Upload your resume as a PDF or image (up to 5 MB). We securely store it on Cloudinary and
          save the link to your profile.
        </p>
      </header>

      {authLoading ? (
        <div className="flex items-center justify-center gap-3 py-12 text-ink/60" role="status">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Checking your session...</span>
        </div>
      ) : !user ? (
        <section className="mx-auto max-w-2xl rounded-3xl border border-ink/10 bg-white/70 p-8 text-center">
          <h2 className="font-display text-2xl font-bold text-ink">
            Sign in with Google to upload your resume
          </h2>
          <p className="mt-3 font-inter text-sm leading-relaxed text-ink/65">
            Your resume URL is saved directly to your OutreachPilot account in Supabase.
          </p>
          <a
            href="/login?redirect=/resume"
            className="btn-primary mt-6 inline-flex"
          >
            Sign in with Google
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </section>
      ) : (
        <div className="mx-auto grid max-w-5xl gap-6">
          {/* Existing / newly uploaded resume banner */}
          {loadingExisting ? (
            <div className="flex items-center gap-2 text-sm text-ink/60">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Checking existing resume...</span>
            </div>
          ) : (
            uploadedUrl && (
              <section
                aria-label="Saved resume"
                className="flex flex-col justify-between gap-4 rounded-3xl border border-ink/10 bg-lime/30 p-6 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-lime">
                    <CheckCircle2 className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-base font-bold text-ink">
                      {justUploaded ? 'Resume uploaded and saved!' : 'Saved resume on file'}
                    </p>
                    <p className="mt-0.5 truncate font-inter text-sm text-ink/75">
                      {uploadedFileName || 'Resume file'}
                    </p>
                    {extractedSummary && (
                      <p className="mt-1 font-inter text-xs text-ink/70">
                        {extractedSummary}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <a href="/start" className="btn-primary py-2.5 text-xs">
                    Continue to profile
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </section>
            )
          )}

          {/* Upload dropzone card */}
          <section className="rounded-3xl border border-ink/10 bg-white/75 p-6 shadow-sm sm:p-8">
            {error && (
              <div
                role="alert"
                className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
              >
                {error}
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf,image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Choose resume PDF or image file"
            />

            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all ${
                dragging
                  ? 'border-ink bg-lime/20'
                  : 'border-ink/20 bg-cream/60 hover:border-ink/50 hover:bg-cream'
              }`}
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-ink text-lime">
                <Upload className="h-6 w-6" />
              </div>
              <p className="mt-4 font-display text-lg font-bold text-ink">
                Drop your resume here, or click to browse
              </p>
              <p className="mt-1.5 font-inter text-sm text-ink/60">
                Supports PDF, PNG, JPG, or WebP · Max size 5 MB
              </p>
            </div>

            {selectedFile && (
              <div className="mt-6 rounded-2xl border border-ink/10 bg-cream/70 p-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white border border-ink/10 text-ink">
                      {isSelectedPdf ? (
                        <FileText className="h-5 w-5" />
                      ) : (
                        <ImageIcon className="h-5 w-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold text-ink">
                        {selectedFile.name}
                      </p>
                      <p className="font-mono-display text-xs text-ink/55">
                        {isSelectedPdf ? 'PDF' : 'IMAGE'} · {formatBytes(selectedFile.size)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedFile(null)}
                    disabled={uploading}
                    aria-label="Remove selected file"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink/50 transition-colors hover:bg-ink/10 hover:text-ink disabled:opacity-40"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {previewUrl && (
                  <div className="mt-4 overflow-hidden rounded-xl border border-ink/10 bg-white">
                    <img
                      src={previewUrl}
                      alt="Selected resume preview"
                      className="max-h-72 w-full object-contain"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => void handleUpload()}
                disabled={!selectedFile || uploading}
                className="btn-primary disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Uploading to Cloudinary...
                  </>
                ) : (
                  <>
                    {uploadedUrl ? 'Replace resume' : 'Upload & save resume'}
                    <ArrowUpRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <a
                href="/start"
                className="font-inter text-sm font-medium text-ink/60 transition-colors hover:text-ink hover:underline"
              >
                {uploadedUrl ? 'Go to profile setup' : 'Skip for now'}
              </a>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
