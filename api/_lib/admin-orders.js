const { json, parseBody } = require('./_supabase');
const { requireOwner } = require('./_auth');

exports.handler = async (event) => {
  const owner = await requireOwner(event);
  if (owner.error) return owner.error;
  const supabase = owner.supabase;
  try {
    if (event.httpMethod === 'GET') {
      const { data: orders, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      const { data: items } = await supabase.from('order_items').select('*');
      return json(200, { orders: orders || [], items: items || [] });
    }
    if (event.httpMethod === 'POST') {
      const body = parseBody(event);
      const allowed = ['New', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];
      if (!allowed.includes(body.status)) return json(400, { error: 'Invalid status' });
      const { data, error } = await supabase.from('orders').update({ status: body.status }).eq('id', body.order_id).select().single();
      if (error) throw error;
      return json(200, { order: data });
    }
    return json(405, { error: 'Method not allowed' });
  } catch (error) { return json(500, { error: error.message }); }
};
