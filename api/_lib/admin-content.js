const { json, parseBody } = require('./_supabase');
const { requireOwner } = require('./_auth');

exports.handler = async (event) => {
  const owner = await requireOwner(event);
  if (owner.error) return owner.error;
  const supabase = owner.supabase;
  try {
    if (event.httpMethod === 'GET') {
      const [content, gallery, social, vouchers] = await Promise.all([
        supabase.from('site_content').select('*'), supabase.from('gallery').select('*').order('sort_order'),
        supabase.from('social_links').select('*').eq('id', 1).maybeSingle(), supabase.from('vouchers').select('*'),
      ]);
      return json(200, { content: content.data || [], gallery: gallery.data || [], social: social.data || {}, vouchers: vouchers.data || [] });
    }
    if (event.httpMethod === 'POST') {
      const body = parseBody(event);
      if (body.site_content) {
        for (const [key, value] of Object.entries(body.site_content)) await supabase.from('site_content').upsert({ key, value });
      }
      if (body.social) await supabase.from('social_links').upsert({ id: 1, ...body.social });
      if (body.voucher?.code) await supabase.from('vouchers').upsert(body.voucher);
      return json(200, { ok: true });
    }
    return json(405, { error: 'Method not allowed' });
  } catch (error) { return json(500, { error: error.message }); }
};
