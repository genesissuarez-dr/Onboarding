-- =====================================================================
-- Seed: the 12 services the portal supports.
-- LoyalSnap is conditional — only shown when client.is_stretch_zone = true.
-- =====================================================================
insert into public.services (slug, name, description, sort_order, is_conditional, condition_field) values
  ('lsa',           'Local Service Ads (LSA)',         'Google''s pay-per-lead local ads',                               10, false, null),
  ('drlm',          'Lead Management (DRLM)',          'Our internal lead-management platform',                          20, false, null),
  ('email',         'Email Marketing',                 'Promotional emails, newsletters, drip campaigns',                30, false, null),
  ('graphic',       'Graphic Design',                  'Logos, flyers, brochures, business cards, presentations',        40, false, null),
  ('ipm',           'Internal Practice Marketing',     'Patient-retention emails for dental practices',                  50, false, null),
  ('livechat',      'LiveChat',                        'Website chat widget',                                            60, false, null),
  ('loyalsnap',     'LoyalSnap',                       'Member retention platform (Stretch Zone clients only)',          70, true,  'is_stretch_zone'),
  ('multimedia',    'Multimedia & Shoots',             'Photo and video production',                                     80, false, null),
  ('seo',           'SEO & Blog',                      'Search engine optimization, blog writing, AI-overview FAQ',      90, false, null),
  ('social',        'Social Media',                    'Organic content plus boosted ads',                              100, false, null),
  ('yext',          'Yext / Review Management',        'Review requests and reputation management',                     110, false, null),
  ('web',           'Web Build',                       'New website or full redesign',                                  120, false, null)
on conflict (slug) do nothing;
