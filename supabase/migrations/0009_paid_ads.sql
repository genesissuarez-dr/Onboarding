-- =====================================================================
-- Adds Facebook Ads + Google Ads as two services, plus one shared
-- "paid ads targeting" section that fires when either is selected so
-- the client answers the targeting questions once even if they pick both.
-- =====================================================================

insert into public.services (slug, name, description, sort_order) values
  ('facebook-ads', 'Facebook Ads', 'Paid ads on Facebook and Instagram', 12),
  ('google-ads',   'Google Ads',   'Paid search and display ads on Google', 14)
on conflict (slug) do nothing;

do $$
declare sec uuid;
begin
  insert into public.sections (service_id, slug, name, description, sort_order, is_core, conditional_on)
  values (null, 'paid-ads-targeting', 'Paid ads targeting',
    'Audience, offers, and goals for your paid campaigns. Asked once and used for both Facebook Ads and Google Ads if you signed up for both.',
    100, false, 'service:facebook-ads,google-ads')
  returning id into sec;

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order) values
    (sec, 'ads-goals',             'Main goal(s) of your campaigns',                   'Think bigger than "get leads" — brand awareness, fill the schedule for a specific service, etc.', 'textarea', true,  10),
    (sec, 'ads-targeted-services', 'Which of your services should the ads promote?',   'List the specific services you want these ads to drive.',                                          'textarea', true,  20),
    (sec, 'ads-offers',            'Main offer(s) you want to advertise',              'e.g. "$50 off first service", "Free consultation". List multiple if you have them.',                'textarea', true,  30),
    (sec, 'ads-schedule',          'Ad schedule',                                      'When should the ads run? May differ from normal business hours — phone must be answered live during these times.', 'textarea', true,  40),
    (sec, 'ads-geo',               'Geographic targeting',                             'Defaults to your service area. Only fill this in if you want a different region for ads.',          'textarea', false, 50),
    (sec, 'ads-age',               'Target age range',                                 null,                                                                                                'text',     true,  60),
    (sec, 'ads-gender',            'Target gender(s)',                                 'Men, Women, All, or specify.',                                                                      'text',     true,  70),
    (sec, 'ads-interests',         'Target interests',                                 'Hobbies, lifestyle traits, brands they follow.',                                                    'textarea', false, 80),
    (sec, 'ads-behaviors',         'Target behaviors',                                 'e.g. recent home buyers, recently moved, online shoppers.',                                         'textarea', false, 90),
    (sec, 'ads-keywords',          'Potential keywords',                               'Words and phrases you''d expect customers to search. (Optional)',                                   'textarea', false, 100),
    (sec, 'ads-negative-keywords', 'Negative keywords',                                'Words to exclude. e.g. "Medicare/Medicaid" if you don''t take it.',                                 'textarea', false, 110),
    (sec, 'ads-payment-options',   'Payment plans, financing, or insurance accepted?', 'List which ones, and whether they''re mentioned on your website.',                                  'textarea', false, 120);
end $$;
