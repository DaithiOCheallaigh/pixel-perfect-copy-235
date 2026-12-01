import { corsHeaders, escapeHtml, isValidEmail, json, sendResend, str, subjectSafe } from "../_shared/email-utils.ts";

/** The only place the CV's path is written down; the client learns it from this response. */
const CV_FILE_PATH = "/docs/DavidKelly_CV_2026-x4q9tm.pdf";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  if (!body || typeof body !== "object") return json({ error: "Missing body" }, 400);

  // Honeypot: bots that fill the hidden field get a quiet success, no file and no email.
  if (typeof body.company_website === "string" && body.company_website.trim()) return json({ success: true, url: null });

  const email = typeof body.email === "string" ? body.email.trim() : "";
  if (!isValidEmail(email)) return json({ error: "Invalid fields", fields: ["email"] }, 400);
  const page = str(body.page, 200) ?? "";

  // A failed notification must never cost the visitor the file.
  try {
    const e = escapeHtml;
    const html = `
      <h1>CV downloaded</h1>
      <hr/>
      <p><strong>Email:</strong> ${e(email)}</p>
      <p><strong>Page:</strong> ${e(page || "/")}</p>
      <p><strong>Time:</strong> ${e(new Date().toISOString())}</p>
      <p><strong>User agent:</strong> ${e((req.headers.get("user-agent") ?? "").slice(0, 400))}</p>
      <p><strong>Referer:</strong> ${e((req.headers.get("referer") ?? "").slice(0, 400))}</p>
    `;
    const sent = await sendResend({
      reply_to: email,
      subject: subjectSafe(`CV downloaded: ${email}`),
      html,
    });
    if (!sent.ok) console.error("request-cv: notification failed", sent.status);
  } catch (err) {
    console.error("request-cv: notification error:", err);
  }

  return json({ success: true, url: CV_FILE_PATH });
});
