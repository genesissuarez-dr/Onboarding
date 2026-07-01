-- =====================================================================
-- Question updates (round 1 of post-launch polish):
--   * Logo + About-page images no longer required
--   * URL fields → plain text so any format (example.com, www.example.com,
--     https://example.com) is accepted without browser validation rejecting it
--   * Paid-ads keyword questions deactivated (kept for answer history)
-- =====================================================================

update public.questions set is_required = false
  where slug in ('logo', 'about-images');

update public.questions set question_type = 'text'
  where question_type = 'url';

update public.questions set is_active = false
  where slug in ('ads-keywords', 'ads-negative-keywords');
