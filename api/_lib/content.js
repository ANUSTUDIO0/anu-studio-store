const { supabaseAdmin, json } = require('./_supabase');

exports.handler = async () => {
  try {
    const supabase = supabaseAdmin();
    const [content, gallery, social] = await Promise.all([
      supabase.from('site_content').select('*'),
      supabase.from('gallery').select('*').eq('active', true).order('sort_order', { ascending: true }),
      supabase.from('social_links').select('*').eq('id', 1).maybeSingle(),
    ]);
    if (content.error) throw content.error;
    if (gallery.error) throw gallery.error;
    if (social.error) throw social.error;
    const site = {};
    for (const row of content.data || []) site[row.key] = row.value;
    return json(200, { site, gallery: gallery.data || [], social: social.data || {} });
  } catch (error) {
    return json(500, { error: error.message });
  }
};
