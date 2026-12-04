const { json, parseBody } = require('./_supabase');
const { requireOwner } = require('./_auth');

exports.handler = async (event) => {
  const owner = await requireOwner(event);
  if (owner.error) return owner.error;
  const supabase = owner.supabase;
  try {
    if (event.httpMethod === 'GET') {
      const { data, error } = await supabase.from('products').select('*').order('created_at', { ascending: true });
      if (error) throw error;
      return json(200, { products: data || [] });
    }
    if (event.httpMethod === 'POST') {
      const body = parseBody(event);
      const row = {
        id: String(body.id || '').trim(), name: String(body.name || '').trim(), category: body.category,
        description: body.description || '', details: body.details || [], colors: body.colors || [], sizes: body.sizes || [],
        price_pkr: Number(body.price_pkr || 0), compare_at_pkr: body.compare_at_pkr === '' || body.compare_at_pkr == null ? null : Number(body.compare_at_pkr),
        image_url: body.image_url || '', image_key: body.image_key || '', image_alt: body.image_alt || '',
        quantity: body.quantity === '' || body.quantity == null ? null : Number(body.quantity),
        active: body.active !== false, is_new: !!body.is_new, is_best_seller: !!body.is_best_seller,
      };
      if (!row.id || !row.name) return json(400, { error: 'Product id and name are required' });
      const { data, error } = await supabase.from('products').upsert(row).select().single();
      if (error) throw error;
      return json(200, { product: data });
    }
    if (event.httpMethod === 'DELETE') {
      const id = (event.queryStringParameters || {}).id;
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw error;
      return json(200, { ok: true });
    }
    return json(405, { error: 'Method not allowed' });
  } catch (error) { return json(500, { error: error.message }); }
};
