import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

export const CV_ACCESS_KEY = "lacuna_cv_access";
export const CV_ACCESS_DAYS = 30;
const CV_ACCESS_EVENT = "lacuna-cv-access";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** The stored CV link, or null when there is none, it is malformed, or it is older than 30 days. */
export const readCvAccess = (now: number = Date.now()): string | null => {
  try {
    const raw = window.localStorage.getItem(CV_ACCESS_KEY);
    if (!raw) return null;
    const entry = JSON.parse(raw) as { url?: unknown; at?: unknown };
    if (typeof entry.url !== "string" || !entry.url.startsWith("/docs/")) return null;
    if (typeof entry.at !== "number" || entry.at > now) return null;
    if (now - entry.at > CV_ACCESS_DAYS * 24 * 60 * 60 * 1000) return null;
    return entry.url;
  } catch {
    return null;
  }
};

interface CvDownloadButtonProps {
  className?: string;
  children: ReactNode;
  /** Runs when the visitor activates the control, e.g. to close the mobile menu. */
  onNavigate?: () => void;
}

export const CvDownloadButton = ({ className, children, onNavigate }: CvDownloadButtonProps) => {
  const location = useLocation();
  const [storedUrl, setStoredUrl] = useState<string | null>(() => readCvAccess());
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [readyUrl, setReadyUrl] = useState<string | null>(null);
  const openLinkRef = useRef<HTMLAnchorElement>(null);
  const autoOpened = useRef(false);

  // Other CV buttons on the page pick up the unlock without a reload.
  useEffect(() => {
    const sync = () => setStoredUrl(readCvAccess());
    window.addEventListener(CV_ACCESS_EVENT, sync);
    return () => window.removeEventListener(CV_ACCESS_EVENT, sync);
  }, []);

  // Open the PDF once without a second click, where the browser allows it.
  useEffect(() => {
    if (!readyUrl || autoOpened.current) return;
    autoOpened.current = true;
    openLinkRef.current?.click();
  }, [readyUrl]);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    const value = email.trim();
    if (!EMAIL_RE.test(value)) {
      setError("Please enter a valid email address.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      // Loaded on demand so the backend client stays out of the first download.
      const { supabase } = await import("@/integrations/supabase/client");
      const { data, error: invokeError } = await supabase.functions.invoke("request-cv", {
        body: { email: value, page: location.pathname, company_website: honeypot },
      });
      const url = data && typeof data.url === "string" ? data.url : null;
      if (invokeError || !url) throw invokeError ?? new Error("No CV link returned");
      try {
        window.localStorage.setItem(CV_ACCESS_KEY, JSON.stringify({ url, at: Date.now() }));
      } catch {
        // Private browsing: the visitor still gets the file this time.
      }
      setReadyUrl(url);
      window.dispatchEvent(new Event(CV_ACCESS_EVENT));
    } catch (err) {
      console.error("request-cv failed:", err);
      toast({ variant: "destructive", description: "Something went wrong, please try again." });
    } finally {
      setSubmitting(false);
    }
  };

  // Keep the dialog mounted while it is open, even once the link is unlocked.
  if (storedUrl && !open) {
    return (
      <a href={storedUrl} target="_blank" rel="noopener noreferrer" className={className} onClick={onNavigate}>
        {children}
      </a>
    );
  }

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => {
          onNavigate?.();
          setOpen(true);
        }}
      >
        {children}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Download my CV</DialogTitle>
            <DialogDescription>
              Pop in your email and the PDF opens straight away. I only use it to follow up about roles, nothing else.
            </DialogDescription>
          </DialogHeader>
          {readyUrl ? (
            <div className="space-y-4" role="status">
              <p className="text-sm font-medium text-foreground">Thanks, your CV is ready.</p>
              <Button asChild size="lg" className="w-full">
                <a ref={openLinkRef} href={readyUrl} target="_blank" rel="noopener noreferrer" download>
                  Open the PDF ↓
                </a>
              </Button>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="cv-email" className="sr-only">Email address</label>
                <Input
                  id="cv-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError("");
                  }}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? "cv-email-error" : undefined}
                />
                {error && (
                  <p id="cv-email-error" role="alert" className="text-sm text-destructive">{error}</p>
                )}
              </div>
              <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                <input
                  name="company_website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>
              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Download CV ↓
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CvDownloadButton;
