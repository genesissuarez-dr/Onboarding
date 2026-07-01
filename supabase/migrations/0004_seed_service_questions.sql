-- =====================================================================
-- Seed: per-service sections + questions, in friendly client-facing language.
-- Anything already collected in CORE is NOT re-asked here — service
-- sections will display the relevant CORE values read-only when the
-- form renders.
-- =====================================================================
do $$
declare
  svc uuid;
  sec uuid;
begin
  -- =================================================================
  -- LSA — Local Service Ads
  -- =================================================================
  select id into svc from public.services where slug = 'lsa';

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'lsa-setup', 'LSA setup', 'A few details Google needs to get your Local Service Ads live.', 10)
  returning id into sec;

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, options) values
    (sec, 'lsa-industry', 'Which LSA category best describes you?',
      'These are the categories Google supports today.', 'select', true, 10,
      '[
        {"value":"appliance-repair","label":"Appliance repair"},
        {"value":"carpenters","label":"Carpenters"},
        {"value":"carpet-cleaning","label":"Carpet cleaning"},
        {"value":"cleaning","label":"Cleaning services"},
        {"value":"countertops","label":"Countertop services"},
        {"value":"electricians","label":"Electricians"},
        {"value":"event-planning","label":"Event planning"},
        {"value":"fencing","label":"Fencing"},
        {"value":"financial-planning","label":"Financial planning"},
        {"value":"flooring","label":"Flooring"},
        {"value":"foundations","label":"Foundations"},
        {"value":"garage-door","label":"Garage door"},
        {"value":"hvac","label":"HVAC"},
        {"value":"interior-designers","label":"Interior designers"},
        {"value":"junk-removal","label":"Junk removal"},
        {"value":"landscaping","label":"Landscaping"},
        {"value":"lawn-care","label":"Lawn care"},
        {"value":"lawyers","label":"Lawyers (general)"},
        {"value":"locksmiths","label":"Locksmiths"},
        {"value":"moving","label":"Moving services"},
        {"value":"pest-control","label":"Pest control"},
        {"value":"photographers","label":"Photographers"},
        {"value":"plumbers","label":"Plumbers"},
        {"value":"real-estate","label":"Real estate"},
        {"value":"roofers","label":"Roofers"},
        {"value":"siding","label":"Siding"},
        {"value":"tax-services","label":"Tax services"},
        {"value":"tree-services","label":"Tree services"},
        {"value":"videographers","label":"Videographers"},
        {"value":"water-damage","label":"Water damage"},
        {"value":"window-cleaning","label":"Window cleaning"},
        {"value":"window-repair","label":"Window repair"},
        {"value":"other","label":"Other / not sure"}
      ]'::jsonb),
    (sec, 'owner-first-name','Owner''s first name', null, 'text', true, 20, '[]'::jsonb),
    (sec, 'owner-last-name', 'Owner''s last name',  null, 'text', true, 30, '[]'::jsonb),
    (sec, 'year-founded',    'Year founded',         null, 'number', true, 40, '[]'::jsonb),
    (sec, 'field-workers',   'How many field workers do you have, excluding the owner?', null, 'number', true, 50, '[]'::jsonb),
    (sec, 'address-type',    'Storefront or home/business address?',
      'Storefront = customers come to you. Home/business = they don''t.', 'radio', true, 60,
      '[{"value":"storefront","label":"Storefront — customers visit us"},{"value":"home","label":"Home or business address — customers do NOT visit"}]'::jsonb),
    (sec, 'service-types', 'List of specific services you offer',
      'e.g. for a roofer: "gutter installation, leak repair, skylight installation, full reroof."', 'textarea', true, 70, '[]'::jsonb);

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'lsa-docs', 'Required documents',
    'Google checks these before approving you. Upload as PDFs or photos — clear shots are perfect.', 20)
  returning id into sec;

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, config) values
    (sec, 'business-license', 'Business license', null, 'file', true, 10,
      '{"maxFiles":3,"allowedExtensions":["pdf","png","jpg","jpeg"]}'::jsonb),
    (sec, 'proof-of-insurance', 'Proof of insurance', null, 'file', true, 20,
      '{"maxFiles":3,"allowedExtensions":["pdf","png","jpg","jpeg"]}'::jsonb);

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, options) values
    (sec, 'background-check', 'Background check status',
      'Google requires one. We can help if you haven''t done it yet.', 'radio', true, 30,
      '[{"value":"done","label":"Already complete"},{"value":"need-to-run","label":"Need to run one"},{"value":"not-sure","label":"Not sure — help me figure this out"}]'::jsonb);

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'lsa-google', 'Google access', 'How we connect your Google Business Profile.', 30)
  returning id into sec;

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, is_sensitive, sort_order) values
    (sec, 'gbp-or-grant', 'Google Business Profile access',
      'Either share login OR grant access to digitalresourcesocial3@gmail.com from your GBP dashboard.', 'credential_group', true, true, 10);

  -- =================================================================
  -- DRLM — Lead Management
  -- =================================================================
  select id into svc from public.services where slug = 'drlm';

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'drlm-setup', 'DRLM account setup', 'How your account should be configured inside DRLM.', 10)
  returning id into sec;

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order) values
    (sec, 'drlm-display-name', 'How should your business appear inside DRLM?',
      'Often matches your business name, but you can customize it.', 'text', true, 10),
    (sec, 'business-owner', 'Business owner''s full name', null, 'text', true, 20),
    (sec, 'lead-forward-phone', 'Phone number to forward leads to',
      'When a lead comes in, this is the number we ring.', 'tel', true, 30);

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'drlm-users', 'Add team members', 'Anyone else who needs DRLM access. We''ll handle passwords on our end.', 20)
  returning id into sec;

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, config) values
    (sec, 'drlm-team', 'Team members', 'Add up to 4 users. We''ll send each one a login.', 'repeat_group', false, 10,
      '{"maxItems":4,"fields":[
        {"slug":"first-name","label":"First name","type":"text","required":true},
        {"slug":"last-name","label":"Last name","type":"text","required":true},
        {"slug":"email","label":"Email","type":"email","required":true},
        {"slug":"phone","label":"Phone","type":"tel","required":false}
      ]}'::jsonb);

  -- =================================================================
  -- Email Marketing
  -- =================================================================
  select id into svc from public.services where slug = 'email';

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'email-goals', 'Email goals & platform', 'What we''re sending and where we''re sending from.', 10)
  returning id into sec;

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, options) values
    (sec, 'email-goals', 'What''s the goal of your email program?', 'Pick all that apply.', 'multi_select', true, 10,
      '[{"value":"promotional","label":"Promotional"},{"value":"newsletter","label":"Newsletter / announcements"},{"value":"event","label":"Event"},{"value":"other","label":"Other"}]'::jsonb),
    (sec, 'has-email-platform', 'Do you have an email platform already?',
      'If not, we''ll recommend one based on your industry.', 'radio', true, 20,
      '[{"value":"yes","label":"Yes — already using one"},{"value":"no","label":"No — please recommend"}]'::jsonb),
    (sec, 'lists-uploaded', 'Are your contact lists already in your email platform?', null, 'radio', false, 30,
      '[{"value":"yes","label":"Yes"},{"value":"upload-for-me","label":"No — please upload them for me"},{"value":"new-account","label":"N/A — brand new account"}]'::jsonb);

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'email-signup', 'Signup forms', null, 20) returning id into sec;
  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order) values
    (sec, 'signup-forms', 'Do you have signup forms on your website or landing pages?',
      'Drop the URLs if so. If not, we''ll build them.', 'textarea', false, 10);

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'email-sending', 'Sending logistics', null, 30) returning id into sec;
  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order) values
    (sec, 'send-cadence', 'Preferred send dates or cadence',
      'e.g. "Last Tuesday of every month" or "ad-hoc when we launch something". (Optional)', 'textarea', false, 10),
    (sec, 'approval-email', 'Approval email — where we send tests for your review',
      'Defaults to your point-of-contact email if blank.', 'email', false, 20),
    (sec, 'from-name', 'Who should the email say it''s "from"?',
      'e.g. "Shay from Digital Resource <shay@yourdigitalresource.com>". Must use a domain you control.', 'text', true, 30),
    (sec, 'send-lists', 'Which list(s) should we send to?',
      'e.g. "Master list", "New buyers", or describe how lists are organized. (Optional)', 'textarea', false, 40);

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'email-design', 'Design direction', null, 40) returning id into sec;
  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, options) values
    (sec, 'design-cadence', 'New design every send, or one template we update?',
      null, 'radio', true, 10,
      '[{"value":"new-each-time","label":"Brand new design every send"},{"value":"single-template","label":"One template we update with new content"}]'::jsonb),
    (sec, 'design-inspo', 'Up to 3 emails or designs you love',
      'Paste links to ones that caught your eye. (Optional)', 'textarea', false, 20, '[]'::jsonb);

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'email-content', 'Content', null, 50) returning id into sec;
  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order) values
    (sec, 'content-specifics', 'Anything specific the next email should cover?',
      'Promos, events, launches — whatever''s on your mind right now. (Optional)', 'textarea', false, 10);

  -- =================================================================
  -- Graphic Design
  -- =================================================================
  select id into svc from public.services where slug = 'graphic';

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'graphic-type', 'What do you need designed?', 'Pick everything you''d like. We''ll show the relevant brief for each.', 10)
  returning id into sec;

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, options) values
    (sec, 'design-types', 'Designs needed', null, 'multi_select', true, 10,
      '[{"value":"logo","label":"Logo"},{"value":"flyer","label":"Flyer / mailer"},{"value":"business-cards","label":"Business cards"},{"value":"brochure","label":"Brochure (bi/tri-fold)"},{"value":"presentation","label":"Presentation deck"},{"value":"other","label":"Other"}]'::jsonb);

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'graphic-logo', 'Logo brief', 'Only if you picked "Logo" above.', 20)
  returning id into sec;

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, options, config) values
    (sec, 'logo-redesign', 'New logo or a redesign of an existing one?', null, 'radio', true, 10,
      '[{"value":"new","label":"Brand new"},{"value":"redesign","label":"Redesign"}]'::jsonb, '{}'::jsonb),
    (sec, 'old-logo', 'Upload your current logo (if redesigning)', null, 'file', false, 20, '[]'::jsonb,
      '{"maxFiles":3,"allowedExtensions":["ai","eps","svg","pdf","psd","png","jpg","jpeg"]}'::jsonb),
    (sec, 'logo-tagline', 'Tagline (if you have one)', null, 'text', false, 30, '[]'::jsonb, '{}'::jsonb),
    (sec, 'logo-style', 'Logo style preference', null, 'radio', true, 40,
      '[{"value":"lettermark","label":"Lettermark (words only)"},{"value":"pictorial","label":"Pictorial mark (just an icon)"},{"value":"combination","label":"Combination (icon + words)"}]'::jsonb, '{}'::jsonb),
    (sec, 'logo-words', 'Pick the words that describe your ideal logo', null, 'multi_select', true, 50,
      '[{"value":"minimal","label":"Minimal"},{"value":"playful","label":"Playful"},{"value":"organic","label":"Organic"},{"value":"corporate","label":"Corporate"},{"value":"luxurious","label":"Luxurious"},{"value":"bold","label":"Bold"}]'::jsonb, '{}'::jsonb),
    (sec, 'logo-likes', 'Logos you love', 'Paste links or upload examples. (Optional)', 'file', false, 60, '[]'::jsonb,
      '{"maxFiles":10,"allowedExtensions":["png","jpg","jpeg","pdf"]}'::jsonb),
    (sec, 'logo-dislikes', 'Logos you hate', 'Just as helpful as what you like. (Optional)', 'file', false, 70, '[]'::jsonb,
      '{"maxFiles":10,"allowedExtensions":["png","jpg","jpeg","pdf"]}'::jsonb);

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'graphic-print', 'Print piece brief', 'Only if you picked flyer / cards / brochure above.', 30)
  returning id into sec;

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, options, config) values
    (sec, 'print-size', 'Final size', 'e.g. 8.5" × 11", 4" × 6", 2.5" × 3" (cards)', 'text', false, 10, '[]'::jsonb, '{}'::jsonb),
    (sec, 'print-sides', 'Single-sided or double-sided?', null, 'radio', false, 20,
      '[{"value":"single","label":"Single-sided"},{"value":"double","label":"Double-sided"}]'::jsonb, '{}'::jsonb),
    (sec, 'print-content', 'Content for the piece',
      'Upload a doc or paste the copy you want included.', 'file', false, 30, '[]'::jsonb,
      '{"maxFiles":3,"allowedExtensions":["pdf","docx","txt"]}'::jsonb),
    (sec, 'print-purpose', 'Purpose of this piece', 'Who''s it for and what should it do?', 'textarea', false, 40, '[]'::jsonb, '{}'::jsonb),
    (sec, 'print-print', 'Is this being printed?', null, 'radio', false, 50,
      '[{"value":"yes","label":"Yes — being printed"},{"value":"no","label":"No — digital only"}]'::jsonb, '{}'::jsonb),
    (sec, 'print-date', 'If printing, when do you need it by?', 'Event date or deadline. (Optional)', 'date', false, 60, '[]'::jsonb, '{}'::jsonb);

  -- =================================================================
  -- IPM — Internal Practice Marketing (dental)
  -- =================================================================
  select id into svc from public.services where slug = 'ipm';

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'ipm-info', 'Practice information', null, 10) returning id into sec;

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, config) values
    (sec, 'staff-list', 'Upload a doc with all doctors and staff (names + titles)',
      'A simple .docx or .pdf works.', 'file', true, 10,
      '{"maxFiles":3,"allowedExtensions":["pdf","docx","txt"]}'::jsonb),
    (sec, 'certs-awards', 'Professional certifications, memberships, awards', '(Optional)', 'textarea', false, 20, '{}'::jsonb),
    (sec, 'appointment-url', 'Your "Request Appointment" page URL', null, 'url', true, 30, '{}'::jsonb),
    (sec, 'send-prefs', 'Preferred send dates or days to avoid',
      'e.g. "Avoid Fridays — office closed."', 'textarea', false, 40, '{}'::jsonb),
    (sec, 'reply-to', 'Reply-to email — where patient replies land', null, 'email', true, 50, '{}'::jsonb);

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'ipm-pms', 'Practice management system', 'For automated patient outreach.', 20)
  returning id into sec;

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, is_sensitive, sort_order) values
    (sec, 'pms-name', 'What PMS do you use?', 'Dentrix, Eaglesoft, Open Dental, etc.', 'text', true, false, 10),
    (sec, 'pms-login','PMS / patient communication login', 'Encrypted and deletable.', 'credential_group', false, true, 20);

  -- =================================================================
  -- LiveChat
  -- =================================================================
  select id into svc from public.services where slug = 'livechat';

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'livechat-setup', 'LiveChat setup', null, 10) returning id into sec;

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order) values
    (sec, 'greeting', 'Greeting message',
      'The first thing visitors see when chat opens. Leave blank for our default.', 'textarea', false, 10),
    (sec, 'escalation', 'Topics chat agents should always escalate',
      'Anything they shouldn''t answer directly. (Optional)', 'textarea', false, 20);

  -- =================================================================
  -- LoyalSnap (Stretch Zone only)
  -- =================================================================
  select id into svc from public.services where slug = 'loyalsnap';

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'loyalsnap-info', 'Club info', null, 10) returning id into sec;

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order) values
    (sec, 'club-name', 'Club name', null, 'text', true, 10),
    (sec, 'club-number', 'Club number', null, 'text', true, 20),
    (sec, 'club-email', 'Club email', null, 'email', true, 30),
    (sec, 'club-phone', 'Club phone', null, 'tel', true, 40),
    (sec, 'franchisee-poc', 'Owner / franchisee point of contact', null, 'text', true, 50);

  -- =================================================================
  -- Multimedia & Shoots
  -- =================================================================
  select id into svc from public.services where slug = 'multimedia';

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'mm-types', 'What kind of shoot?', 'Pick all that apply.', 10) returning id into sec;
  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, options) values
    (sec, 'shoot-types', 'Shoot type(s)', null, 'multi_select', true, 10,
      '[{"value":"headshots","label":"Headshots"},{"value":"office","label":"Office / building"},{"value":"product","label":"Product photos"},{"value":"video","label":"Video"}]'::jsonb);

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'mm-logistics', 'Shoot logistics', null, 20) returning id into sec;
  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order) values
    (sec, 'shoot-date', 'Preferred shoot date and time', null, 'text', true, 10),
    (sec, 'shoot-address', 'Shoot address', 'Defaults to your business address — change if it''s elsewhere.', 'address', false, 20),
    (sec, 'shoot-poc-name', 'On-site point of contact (name)', null, 'text', true, 30),
    (sec, 'shoot-poc-phone', 'On-site point of contact (phone)', null, 'tel', true, 40),
    (sec, 'reschedule-ack', 'I understand rescheduling within 7 days of the shoot incurs a $250 fee',
      'We hate this rule too — but our crews block off time.', 'checkbox', true, 50),
    (sec, 'hipaa-needed', 'Will patients or clients be featured? (dental / medical only)', null, 'radio', false, 60);
  update public.questions set options = '[{"value":"no","label":"No"},{"value":"yes","label":"Yes — HIPAA release attached"}]'::jsonb
    where slug = 'hipaa-needed';

  -- =================================================================
  -- SEO & Blog
  -- =================================================================
  select id into svc from public.services where slug = 'seo';

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'seo-faq', 'AI-overview FAQ', 'A handful of conversational questions — answer them like you''d talk to a curious customer. These power the FAQ content on your site and pages that rank for AI Overviews.', 10)
  returning id into sec;

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order) values
    (sec, 'aio-memorable',  'A memorable case or client situation you''ll never forget — what made it stand out?', null, 'textarea', false, 10),
    (sec, 'aio-favorite',   'Your favorite part of working in your industry?', null, 'textarea', false, 20),
    (sec, 'aio-misconception','A common misconception about your industry?', null, 'textarea', false, 30),
    (sec, 'aio-local',      'What should locals know about you that people elsewhere might not?', null, 'textarea', false, 40),
    (sec, 'aio-advice',     'One piece of advice for someone just starting to look for a provider in your space?', null, 'textarea', false, 50),
    (sec, 'aio-process',    'Walk us through your process when a new client comes to you.', null, 'textarea', false, 60),
    (sec, 'aio-proud',      'Something your team does differently that you''re genuinely proud of?', null, 'textarea', false, 70);

  -- =================================================================
  -- Social Media
  -- =================================================================
  select id into svc from public.services where slug = 'social';

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'social-strategy', 'Strategy', null, 10) returning id into sec;
  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, options) values
    (sec, 'social-goals', 'Primary social goals', null, 'multi_select', true, 10,
      '[{"value":"awareness","label":"Brand awareness"},{"value":"authority","label":"Authority positioning"},{"value":"community","label":"Community building"},{"value":"traffic","label":"Website traffic"},{"value":"sales","label":"Sales / conversions"},{"value":"other","label":"Other"}]'::jsonb),
    (sec, 'social-90day', 'In 90 days, what would tell you social is working?', null, 'textarea', true, 20, '[]'::jsonb),
    (sec, 'social-priority-services', 'Which services should we prioritize first?', null, 'textarea', true, 30, '[]'::jsonb),
    (sec, 'social-customer-objections', 'Common questions, fears, or objections customers have', null, 'textarea', true, 40, '[]'::jsonb);

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'social-brand', 'Brand positioning', null, 20) returning id into sec;
  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, options) values
    (sec, 'social-feel', 'Two words describing how your brand should feel on social', null, 'multi_select', true, 10,
      '[{"value":"modern","label":"Modern"},{"value":"luxury","label":"Luxury"},{"value":"family-friendly","label":"Family-friendly"},{"value":"bold","label":"Bold"},{"value":"educational","label":"Educational"},{"value":"trustworthy","label":"Trustworthy"},{"value":"playful","label":"Playful"},{"value":"professional","label":"Professional"}]'::jsonb),
    (sec, 'social-avoid', 'Any topics, words, or content types to avoid?', null, 'textarea', false, 20, '[]'::jsonb),
    (sec, 'social-trends', 'Comfortable with trends or light humor?', null, 'radio', true, 30,
      '[{"value":"yes","label":"Yes — go for it"},{"value":"no","label":"No — keep it strictly professional"},{"value":"case-by-case","label":"Case-by-case — ask me first"}]'::jsonb),
    (sec, 'social-accounts-likes', '1–3 social accounts you love or hate (and why)', null, 'textarea', false, 40, '[]'::jsonb);

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'social-boosted', 'Boosted ads', 'Only fill out if boosted ads are part of your scope.', 30) returning id into sec;
  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, options) values
    (sec, 'boost-types', 'Which post types should we boost?', null, 'multi_select', false, 10,
      '[{"value":"any","label":"Any post"},{"value":"hiring","label":"Hiring posts"},{"value":"service","label":"Specific service / product posts"}]'::jsonb),
    (sec, 'boost-goal', 'Boosted ads goal', null, 'radio', false, 20,
      '[{"value":"engagement","label":"More post engagement"},{"value":"messages","label":"More DMs / messages"},{"value":"website","label":"More website visits"}]'::jsonb);

  -- =================================================================
  -- Yext / Review Management
  -- =================================================================
  select id into svc from public.services where slug = 'yext';

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'yext-strategy', 'Review strategy', null, 10) returning id into sec;
  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, options) values
    (sec, 'review-platforms', 'Preferred review platforms', null, 'multi_select', true, 10,
      '[{"value":"google","label":"Google"},{"value":"yelp","label":"Yelp"},{"value":"facebook","label":"Facebook"},{"value":"healthgrades","label":"Healthgrades"},{"value":"other","label":"Other"}]'::jsonb),
    (sec, 'review-channel', 'Send review requests via', null, 'radio', true, 20,
      '[{"value":"sms","label":"SMS"},{"value":"email","label":"Email"},{"value":"both","label":"Both"}]'::jsonb),
    (sec, 'already-asking', 'Are you already asking customers for reviews?', null, 'radio', true, 30,
      '[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}]'::jsonb),
    (sec, 'current-software', 'Currently using any review software?', 'Name + login if applicable.', 'text', false, 40, '[]'::jsonb),
    (sec, 'disable-existing', 'Need previous review automations disabled?', null, 'radio', false, 50,
      '[{"value":"yes","label":"Yes"},{"value":"no","label":"No"},{"value":"not-sure","label":"Not sure"}]'::jsonb),
    (sec, 'monthly-volume', 'Roughly how many customers do you see per month?', null, 'text', true, 60, '[]'::jsonb);

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'yext-capture', 'How you capture customer contact info', null, 20) returning id into sec;
  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, options) values
    (sec, 'capture-method', 'Where do customer contacts live?', null, 'multi_select', true, 10,
      '[{"value":"crm","label":"CRM"},{"value":"pms-emr","label":"PMS / EMR"},{"value":"spreadsheet","label":"Spreadsheet"},{"value":"pos","label":"POS"},{"value":"manual","label":"Manually"},{"value":"other","label":"Other"}]'::jsonb);

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'yext-tone', 'Tone & timing', null, 30) returning id into sec;
  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, options) values
    (sec, 'review-tone', 'Preferred tone', null, 'radio', true, 10,
      '[{"value":"friendly","label":"Friendly"},{"value":"professional","label":"Professional"},{"value":"luxury","label":"Luxury"},{"value":"casual","label":"Casual"}]'::jsonb),
    (sec, 'review-avoid', 'Phrases to avoid', '(Optional)', 'textarea', false, 20, '[]'::jsonb),
    (sec, 'compliance', 'Any compliance restrictions?', 'HIPAA, legal disclaimers, etc. (Optional)', 'textarea', false, 30, '[]'::jsonb),
    (sec, 'primary-dest', 'Primary review destination', 'Usually Google Business Profile.', 'text', true, 40, '[]'::jsonb),
    (sec, 'secondary-dest', 'Secondary review destination', '(Optional)', 'text', false, 50, '[]'::jsonb),
    (sec, 'timing', 'When should review requests go out?', null, 'radio', true, 60,
      '[{"value":"immediately","label":"Immediately after service"},{"value":"1hr","label":"1 hour after"},{"value":"same-day","label":"Same day"},{"value":"24hr","label":"24 hours later"},{"value":"3days","label":"3 days later"}]'::jsonb);

  -- =================================================================
  -- Web Build
  -- =================================================================
  select id into svc from public.services where slug = 'web';

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'web-current', 'Current site & basics', null, 10) returning id into sec;
  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order) values
    (sec, 'current-url', 'Current website URL', 'Or write "none" if you don''t have one.', 'text', true, 10),
    (sec, 'publish-contact', 'Should we publish your email and address on the contact page?',
      null, 'radio', true, 20),
    (sec, 'launch-url', 'Launch URL', 'The domain we''ll point the new site to.', 'text', true, 30);
  update public.questions set options = '[{"value":"yes","label":"Yes — publish both"},{"value":"email-only","label":"Email only"},{"value":"address-only","label":"Address only"},{"value":"neither","label":"Neither — use N/A"}]'::jsonb
    where slug = 'publish-contact';

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'web-content', 'Content direction', null, 20) returning id into sec;
  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, options) values
    (sec, 'new-or-refreshed', 'New content from scratch, or refreshed from your current site?', null, 'radio', true, 10,
      '[{"value":"new","label":"New from scratch"},{"value":"refreshed","label":"Refreshed from current"}]'::jsonb),
    (sec, 'seo-with-dr', 'Are you running SEO with Digital Resource?', null, 'radio', true, 20,
      '[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}]'::jsonb),
    (sec, 'homepage-sections', 'What sections should the homepage include?', 'Pick all that apply.', 'multi_select', true, 30,
      '[{"value":"hero","label":"Hero / banner"},{"value":"testimonials","label":"Testimonials"},{"value":"about","label":"About us"},{"value":"services","label":"Services blurbs"},{"value":"team","label":"Doctor / team bio"},{"value":"featured-services","label":"Featured services"},{"value":"accreditations","label":"Accreditations"},{"value":"blog","label":"Blog feed"},{"value":"instagram","label":"Instagram feed"},{"value":"other","label":"Other"}]'::jsonb);

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'web-imagery', 'Imagery', null, 30) returning id into sec;
  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, options, config) values
    (sec, 'image-source', 'Are you providing photos, or should we source stock?', null, 'radio', true, 10,
      '[{"value":"client-provides","label":"I''ll provide photos"},{"value":"dr-stock","label":"Use stock"},{"value":"hybrid","label":"A mix of both"}]'::jsonb, '{}'::jsonb),
    (sec, 'about-images', 'Upload office-specific images for the About page',
      'Required to start development.', 'file', true, 20, '[]'::jsonb,
      '{"maxFiles":50,"allowedExtensions":["png","jpg","jpeg"]}'::jsonb);

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'web-email', 'Domain email', null, 40) returning id into sec;
  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, options) values
    (sec, 'form-emails', 'Email addresses to receive form submissions',
      'One per line.', 'textarea', true, 10, '[]'::jsonb),
    (sec, 'has-domain-email', 'Do you have email addresses on your domain?', null, 'radio', true, 20,
      '[{"value":"yes-migrate","label":"Yes — migrate them"},{"value":"yes-keep","label":"Yes — leave them alone"},{"value":"no-create","label":"No — please create them"},{"value":"no-skip","label":"No — skip for now"}]'::jsonb);

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'web-maintenance', 'Maintenance & analytics', null, 50) returning id into sec;
  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, options) values
    (sec, 'maintenance', 'Did you sign up for website maintenance?', null, 'radio', true, 10,
      '[{"value":"yes","label":"Yes"},{"value":"after-launch","label":"Not yet — I want it after launch"},{"value":"no","label":"No"}]'::jsonb),
    (sec, 'existing-blogs', 'Do you have blogs on your current site that need migrating?', null, 'radio', true, 20,
      '[{"value":"yes","label":"Yes"},{"value":"no","label":"No"},{"value":"not-sure","label":"Not sure"}]'::jsonb);

  insert into public.sections (service_id, slug, name, description, sort_order)
  values (svc, 'web-design', 'Design direction', null, 60) returning id into sec;
  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, options) values
    (sec, 'design-inspo', 'Up to 3 sites you love (with what you like about each)', null, 'textarea', true, 10, '[]'::jsonb),
    (sec, 'required-elements', 'Required elements on the homepage',
      'e.g. "Video hero, doctor bio, accreditations". (Optional)', 'textarea', false, 20, '[]'::jsonb),
    (sec, 'site-feeling', 'What should visitors feel when they land on the site?', null, 'textarea', true, 30, '[]'::jsonb),
    (sec, 'site-words', '3 words that describe the site you want', null, 'text', true, 40, '[]'::jsonb),
    (sec, 'main-nav', 'Top-level navigation', 'One item per line — Home, About, Services, etc.', 'textarea', true, 50, '[]'::jsonb),
    (sec, 'platform', 'Platform', null, 'radio', true, 60,
      '[{"value":"webflow","label":"Webflow (our default)"},{"value":"wordpress","label":"WordPress"},{"value":"shopify","label":"Shopify"}]'::jsonb);

end $$;
