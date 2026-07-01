-- =====================================================================
-- Seed: dental campaigns conditional block.
-- This section only appears when the client answers "yes" to
-- the "is-dental" question in CORE.
-- =====================================================================
do $$
declare
  sec uuid;
begin
  insert into public.sections (service_id, slug, name, description, sort_order, is_core, conditional_on)
  values (null, 'dental-campaigns', 'Dental campaigns',
    'A few extra details so we can promote your services with the right offers and disclaimers.',
    200, false, 'is-dental=yes')
  returning id into sec;

  insert into public.questions (section_id, slug, label, helper_text, question_type, is_required, sort_order, options) values
    (sec, 'dental-types', 'Which of these do you offer?',
      'We''ll only ask you about the ones you pick.', 'multi_select', true, 10,
      '[
        {"value":"general","label":"General dentistry"},
        {"value":"emergency","label":"Emergency dentistry"},
        {"value":"implants","label":"Implants"},
        {"value":"cosmetic","label":"Cosmetic dentistry"},
        {"value":"pediatric","label":"Pediatric dentistry"},
        {"value":"orthodontics","label":"Orthodontics"},
        {"value":"oral-surgery","label":"Oral surgery"}
      ]'::jsonb),
    -- General
    (sec, 'general-offer', 'General dentistry: what''s the offer?',
      'e.g. "$89 exam, x-ray & cleaning"', 'text', false, 20, '[]'::jsonb),
    (sec, 'general-disclaimers', 'General dentistry: any disclaimers?', null, 'textarea', false, 25, '[]'::jsonb),
    (sec, 'general-kids', 'Do you see children? If so, how young?', null, 'text', false, 30, '[]'::jsonb),
    (sec, 'general-sedation', 'Do you offer sedation? Which kinds?', null, 'text', false, 35, '[]'::jsonb),
    (sec, 'general-extractions', 'Do you perform extractions? All teeth or only some?', null, 'text', false, 40, '[]'::jsonb),
    (sec, 'general-whitening', 'Do you offer teeth whitening? Any special offer for it?', null, 'textarea', false, 45, '[]'::jsonb),
    -- Emergency
    (sec, 'emergency-offer', 'Emergency dentistry: what''s the offer?',
      'e.g. "$49 emergency exam + x-ray"', 'text', false, 50, '[]'::jsonb),
    (sec, 'emergency-disclaimers', 'Emergency dentistry: any disclaimers?', null, 'textarea', false, 55, '[]'::jsonb),
    (sec, 'emergency-extractions', 'Do you do same-day extractions?', null, 'text', false, 60, '[]'::jsonb),
    (sec, 'emergency-root-canal', 'Do you perform root canals? Limited to any teeth?', null, 'text', false, 65, '[]'::jsonb),
    (sec, 'emergency-cerec', 'Do you have a CEREC machine for same-day crowns?', null, 'radio', false, 70,
      '[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}]'::jsonb),
    -- Implants
    (sec, 'implants-offer', 'Implants: what''s the offer?',
      'e.g. "Free consult" or "Implants as low as $150/month"', 'text', false, 80, '[]'::jsonb),
    (sec, 'implants-disclaimers', 'Implants: any disclaimers?', null, 'textarea', false, 85, '[]'::jsonb),
    (sec, 'implants-all-on-x', 'Do you offer All-on-4 / All-on-X?', null, 'radio', false, 90,
      '[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}]'::jsonb),
    (sec, 'implants-specialty', 'Is implant dentistry your specialty?', null, 'radio', false, 95,
      '[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}]'::jsonb),
    -- Cosmetic
    (sec, 'cosmetic-veneers-offer', 'Cosmetic: veneers offer', null, 'text', false, 100, '[]'::jsonb),
    (sec, 'cosmetic-whitening-offer', 'Cosmetic: whitening offer', null, 'text', false, 105, '[]'::jsonb),
    (sec, 'cosmetic-smile-offer', 'Cosmetic: smile makeover offer', null, 'text', false, 110, '[]'::jsonb),
    (sec, 'cosmetic-disclaimers', 'Cosmetic: any disclaimers?', null, 'textarea', false, 115, '[]'::jsonb),
    -- Pediatric
    (sec, 'pediatric-offer', 'Pediatric: what''s the offer?', null, 'text', false, 120, '[]'::jsonb),
    (sec, 'pediatric-disclaimers', 'Pediatric: any disclaimers?', null, 'textarea', false, 125, '[]'::jsonb),
    (sec, 'pediatric-specialty', 'Is pediatric your specialty?', null, 'radio', false, 130,
      '[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}]'::jsonb),
    -- Orthodontics
    (sec, 'ortho-offer', 'Orthodontics: what''s the offer?', null, 'text', false, 140, '[]'::jsonb),
    (sec, 'ortho-disclaimers', 'Orthodontics: any disclaimers?', null, 'textarea', false, 145, '[]'::jsonb),
    (sec, 'ortho-types', 'Braces, Invisalign / clear aligners, or both?', null, 'radio', false, 150,
      '[{"value":"braces","label":"Braces only"},{"value":"invisalign","label":"Invisalign / clear aligners only"},{"value":"both","label":"Both"}]'::jsonb),
    (sec, 'ortho-specialty', 'Is orthodontics your specialty?', null, 'radio', false, 155,
      '[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}]'::jsonb),
    -- Oral surgery
    (sec, 'surgery-offer', 'Oral surgery: what''s the offer?', null, 'text', false, 160, '[]'::jsonb),
    (sec, 'surgery-disclaimers', 'Oral surgery: any disclaimers?', null, 'textarea', false, 165, '[]'::jsonb),
    (sec, 'surgery-same-day', 'Same-day extractions available?', null, 'radio', false, 170,
      '[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}]'::jsonb),
    (sec, 'surgery-sedation', 'What sedation options do you offer?', null, 'text', false, 175, '[]'::jsonb),
    (sec, 'surgery-maxillofacial', 'Do you offer maxillofacial services?', null, 'radio', false, 180,
      '[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}]'::jsonb),
    -- Payment / financing (asked once for whole dental block)
    (sec, 'dental-payment', 'Do you accept insurance, payment plans, or financing?',
      'If so — which ones, and are they listed on your website?', 'textarea', false, 200, '[]'::jsonb);

end $$;
