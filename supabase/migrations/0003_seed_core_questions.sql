-- =====================================================================
-- Seed: CORE sections + questions.
-- These are asked of every client, once, before any service-specific
-- questions. Values flow through to every service section that needs
-- them — no duplicate questions.
-- =====================================================================

do $$
declare
  s_poc uuid;
  s_basics uuid;
  s_about uuid;
  s_audience uuid;
  s_brand uuid;
  s_social uuid;
  s_credentials uuid;
begin
  -- ---------------------------------------------------------------
  -- Section 1: Point of Contact (internal only)
  -- ---------------------------------------------------------------
  insert into public.sections (service_id, slug, name, description, sort_order, is_core)
  values (null, 'point-of-contact', 'Your point of contact',
    'Just so we know who to talk to. This stays internal — we won''t publish it anywhere.',
    10, true)
  returning id into s_poc;

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order) values
    (s_poc, 'poc-name',  'Your full name',  'Who''s our day-to-day on your side?', 'text',  true, 10),
    (s_poc, 'poc-email', 'Your email',      'Where we send updates, questions, and the occasional thank-you note.', 'email', true, 20),
    (s_poc, 'poc-phone', 'Your phone number','Only used for urgent stuff — we promise not to spam you.', 'tel',  true, 30),
    (s_poc, 'poc-role',  'Your role at the company','Owner, Office Manager, Marketing Lead, etc.', 'text', false, 40);

  -- ---------------------------------------------------------------
  -- Section 2: Business Basics (publicly visible in marketing)
  -- ---------------------------------------------------------------
  insert into public.sections (service_id, slug, name, description, sort_order, is_core)
  values (null, 'business-basics', 'Business basics',
    'The publicly visible stuff — exactly how it should appear in your marketing.',
    20, true)
  returning id into s_basics;

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order) values
    (s_basics, 'business-name',       'Business name',           'Spell it exactly how you want it to appear publicly.', 'text', true, 10),
    (s_basics, 'business-website',    'Business website',        null, 'url',   true, 20),
    (s_basics, 'business-phone',      'Public business phone',   'The number you want customers to call.', 'tel',  true, 30),
    (s_basics, 'business-email',      'Public business email',   null, 'email', true, 40),
    (s_basics, 'business-address',    'Business address',        null, 'address', true, 50),
    (s_basics, 'business-hours',      'Operating hours',          'When are you open? We use this on your website, ads, and review responses.', 'schedule', true, 60),
    (s_basics, 'business-timezone',   'Time zone',                null, 'select', true, 70),
    (s_basics, 'holiday-closures',    'Holiday closures',         'Any dates you''ll be closed this year? (Optional)', 'textarea', false, 80);

  update public.questions set options = '[
    {"value":"eastern","label":"Eastern (ET)"},
    {"value":"central","label":"Central (CT)"},
    {"value":"mountain","label":"Mountain (MT)"},
    {"value":"pacific","label":"Pacific (PT)"},
    {"value":"alaska","label":"Alaska (AKT)"},
    {"value":"hawaii","label":"Hawaii (HST)"},
    {"value":"other","label":"Other"}
  ]'::jsonb where slug = 'business-timezone';

  -- ---------------------------------------------------------------
  -- Section 3: About your business
  -- ---------------------------------------------------------------
  insert into public.sections (service_id, slug, name, description, sort_order, is_core)
  values (null, 'about-business', 'About your business',
    'Help us understand who you are and what makes you different.',
    30, true)
  returning id into s_about;

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, options) values
    (s_about, 'industry',         'What industry are you in?',  'Be specific — "pediatric dentist," "residential roofer," "fitness franchise," etc.', 'text', true, 10, '[]'::jsonb),
    (s_about, 'is-dental',        'Is your business dental?',   'We''ve got specific dental questions later if so.', 'radio', true, 20,
      '[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}]'::jsonb),
    (s_about, 'business-description','Describe your business',  '2–3 sentences. The way you''d tell a friend at a dinner party.', 'textarea', true, 30, '[]'::jsonb),
    (s_about, 'mission-statement','Mission statement',           'If you have one. Skip if not.', 'textarea', false, 40, '[]'::jsonb),
    (s_about, 'top-services',     'Your top 3 services or products', 'These are what we''ll highlight first in marketing.', 'textarea', true, 50, '[]'::jsonb),
    (s_about, 'revenue-per-sale', 'Average revenue per sale or lead', 'Roughly — helps us know what a customer is worth.', 'text', false, 60, '[]'::jsonb),
    (s_about, 'competitors',      'Your main competitors',       'One per line. Even better with their websites.', 'textarea', true, 70, '[]'::jsonb),
    (s_about, 'usp',              'What makes you different?',   'Your unique selling points — the stuff competitors can''t copy.', 'textarea', true, 80, '[]'::jsonb),
    (s_about, 'service-area',     'Where do you serve customers?','City, county, neighborhood, radius — be as specific as you can.', 'textarea', true, 90, '[]'::jsonb);

  -- ---------------------------------------------------------------
  -- Section 4: Your ideal customer
  -- ---------------------------------------------------------------
  insert into public.sections (service_id, slug, name, description, sort_order, is_core)
  values (null, 'ideal-customer', 'Your ideal customer',
    'The better we know who you''re trying to reach, the sharper everything we make for you will be.',
    40, true)
  returning id into s_audience;

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order) values
    (s_audience, 'ideal-customer-description', 'Paint us a picture of your ideal customer',
      'Age range, lifestyle, family situation, what they do for fun, where they shop, what they value.', 'textarea', true, 10),
    (s_audience, 'community-description', 'What does your local community look like?',
      'Income level, popular activities, family vs. singles, notable employers. (Optional but super helpful.)', 'textarea', false, 20),
    (s_audience, 'seasonal-patterns', 'Are there seasonal patterns we should know about?',
      'Tourism waves, holiday rush, school year, sports seasons — anything that shifts your demand.', 'textarea', false, 30);

  -- ---------------------------------------------------------------
  -- Section 5: Brand & assets
  -- ---------------------------------------------------------------
  insert into public.sections (service_id, slug, name, description, sort_order, is_core)
  values (null, 'brand-assets', 'Brand & assets',
    'The visual stuff. Anything you give us here gets used everywhere we design for you.',
    50, true)
  returning id into s_brand;

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, config) values
    (s_brand, 'logo',             'Upload your logo',          'Vector preferred (.ai, .eps, .svg, .pdf). PNG works in a pinch.', 'file', true, 10,
      '{"maxFiles":1,"allowedExtensions":["ai","eps","svg","pdf","psd","png","jpg","jpeg"]}'::jsonb),
    (s_brand, 'logo-variations',  'Logo variations',           'Light/dark versions, icon-only marks, alternate lockups. (Optional)', 'file', false, 20,
      '{"maxFiles":10,"allowedExtensions":["ai","eps","svg","pdf","psd","png","jpg","jpeg"]}'::jsonb),
    (s_brand, 'brand-colors',     'Brand colors',              'Hex codes if you have them — or just describe them.', 'textarea', true, 30, '{}'::jsonb),
    (s_brand, 'brand-fonts',      'Brand fonts',               'Only if you have specific brand fonts.', 'text', false, 40, '{}'::jsonb),
    (s_brand, 'image-assets',     'Photo & image assets',      'Drop in any photos, videos, or assets you''d like us to use. Big files welcome.', 'file', false, 50,
      '{"maxFiles":50,"allowedExtensions":["png","jpg","jpeg","pdf","mp4","mov","zip","docx"]}'::jsonb),
    (s_brand, 'image-likes',      'What kinds of images do you love?', 'e.g. "warm lifestyle shots", "black and white", "natural light"', 'textarea', false, 60, '{}'::jsonb),
    (s_brand, 'image-dislikes',   'What kinds of images should we avoid?', 'e.g. "no stock dental tools", "no super-corporate handshake shots"', 'textarea', false, 70, '{}'::jsonb);

  -- ---------------------------------------------------------------
  -- Section 6: Social profiles
  -- ---------------------------------------------------------------
  insert into public.sections (service_id, slug, name, description, sort_order, is_core)
  values (null, 'social-profiles', 'Your social profiles',
    'Just the URLs for now. If you want us to post for you, the logins live in the next section.',
    60, true)
  returning id into s_social;

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order) values
    (s_social, 'facebook',  'Facebook',  null, 'url', false, 10),
    (s_social, 'instagram', 'Instagram', null, 'url', false, 20),
    (s_social, 'linkedin',  'LinkedIn',  null, 'url', false, 30),
    (s_social, 'twitter',   'X / Twitter', null, 'url', false, 40),
    (s_social, 'youtube',   'YouTube',   null, 'url', false, 50),
    (s_social, 'tiktok',    'TikTok',    null, 'url', false, 60),
    (s_social, 'snapchat',  'Snapchat',  null, 'url', false, 70),
    (s_social, 'other-social','Any other platforms?', 'One per line — Threads, Pinterest, etc.', 'textarea', false, 80);

  -- ---------------------------------------------------------------
  -- Section 7: Logins & credentials (encrypted)
  -- ---------------------------------------------------------------
  insert into public.sections (service_id, slug, name, description, sort_order, is_core)
  values (null, 'credentials', 'Logins & credentials',
    'Everything here is encrypted, never appears in any email, and can be permanently deleted once we''ve safely tucked it into our password manager. We only ask for the ones you''ll actually need.',
    70, true)
  returning id into s_credentials;

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, is_sensitive, sort_order) values
    (s_credentials, 'website-login',  'Website login',          'Wherever you log into your website''s admin panel.', 'credential_group', false, true, 10),
    (s_credentials, 'domain-login',   'Domain registrar login', 'GoDaddy, Namecheap, etc.', 'credential_group', false, true, 20),
    (s_credentials, 'hosting-login',  'Hosting login',          'If different from your domain.', 'credential_group', false, true, 30),
    (s_credentials, 'crm-login',      'CRM login',              'e.g. GoHighLevel, HubSpot, Salesforce.', 'credential_group', false, true, 40),
    (s_credentials, 'gbp-login',      'Google Business Profile','Or grant access to digitalresourcesocial3@gmail.com.', 'credential_group', false, true, 50),
    (s_credentials, 'analytics-login','Google Analytics',       'Or grant access via Google Analytics > Admin > Account Access Management.', 'credential_group', false, true, 60);

end $$;
