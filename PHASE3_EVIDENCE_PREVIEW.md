# Phase 3 — Evidence Preview

## Scope

This change is limited to the evidence-preview path: secure evidence URLs, image MIME recovery, preview thumbnails, the evidence preview modal, and focused backend tests. No case-management, analysis, report, or other feature behavior was changed.

## Files modified

| File | Change |
| --- | --- |
| `frontend/src/components/evidence/EvidencePreviewModal.tsx` | Rebuilt the preview modal around secure URLs, real thumbnails, zoom/pan, fullscreen, download, responsive metadata, and retryable error states. |
| `frontend/src/pages/CaseDetailsPage.tsx` | Added a safe inline evidence-thumbnail state with retry support and mounts the modal only while open so each preview starts cleanly. |
| `backend/app/services/supabase_storage.py` | Corrected signed URL generation, URL-path handling, and required Supabase `apikey` request header. Missing storage configuration now returns a clear 503 instead of a fake URL. |
| `backend/app/api/v1/evidence.py` | Recovers accurate MIME types from known file extensions when the browser supplies an empty or generic MIME type. |
| `backend/tests/test_evidence.py` | Added focused tests for MIME recovery and the secure signed-URL endpoint. |

## Root cause of the original preview failures

1. When Supabase service credentials were absent, `get_signed_url()` returned a fabricated `mock_url_for_…` string. The frontend passed it to `<img>`, so the browser attempted to load a non-existent image.
2. Signed URL construction assumed one exact Supabase response path. Supabase can return an absolute URL, a `/storage/v1/...` path, or an `/object/...` path; the previous concatenation could produce an invalid URL.
3. Storage requests did not send the Supabase `apikey` header, which can cause signed URL/storage calls to fail depending on project configuration.
4. The old modal showed icon-only thumbnail placeholders, did not refresh expired URL cache entries, and had no retry action for a failed image request.
5. An upload reported as `application/octet-stream` could be stored as that generic type even when its filename was a supported image.

## Implementation summary

- Signed URLs now use encoded object paths and handle absolute, `/storage/v1/...`, and `/object/...` responses correctly.
- Missing storage configuration produces an explicit `503 Evidence storage is not configured` response. The UI renders a professional, retryable preview state instead of attempting to render a broken URL.
- Evidence MIME type falls back to the filename-derived MIME type when the supplied value is missing or generic. For example, `camera-image.jpg` is stored as `image/jpeg`.
- The modal provides:
  - Large secure image preview.
  - Signed-URL-backed thumbnail navigation.
  - Mouse/touch pan and wheel zoom.
  - Fullscreen toggle and keyboard navigation.
  - Blob-based download using the original filename.
  - Responsive metadata sidebar with filename, MIME type, file size, dimensions, SHA-256, and upload timestamp.
  - A non-image/failure placeholder with an informative message, retry control, and download option when a secure URL is available.
- Signed URLs are cached for 50 minutes, below their one-hour server expiry, and Retry invalidates the relevant query before requesting a fresh URL.

## Test results

| Check | Result |
| --- | --- |
| `npm run lint` | Passed with 0 errors and 0 warnings. |
| `npm run build` | Passed. Vite retains the pre-existing >500 kB bundle-size warning. |
| Focused backend evidence tests | Passed: `2 passed in 3.98s`. |
| Signed URL API behavior | Covered by a mocked-storage API test. |
| MIME recovery for generic image uploads | Covered by a mocked-storage API test. |

## Manual verification status

The local frontend (`:5173`) and backend (`:8000`) were confirmed to be listening. Interactive browser verification could not be completed in this desktop session because the available browser-control runtime failed to initialize (`Cannot redefine property: process`). No manual browser result is claimed for the following checks:

- Upload image.
- Preview image.
- Zoom and pan.
- Fullscreen.
- Download.
- Metadata sidebar.
- Placeholder/retry behavior.

The required implementation paths are covered by static review, the production frontend build, lint, and focused backend tests. Run the seven checks above in a browser with a configured Supabase Storage bucket before release.

## Remaining issues

- Supabase Storage CORS must allow the deployed frontend origin for blob-based downloads to work across origins.
- TIFF is accepted as evidence but is not consistently browser-previewable; it receives the preview-unavailable state and remains downloadable.
- The existing project has a configured live storage singleton during tests; new tests explicitly mock storage calls to keep them non-destructive. The broader test suite should eventually centralize that mock in `conftest.py`.
