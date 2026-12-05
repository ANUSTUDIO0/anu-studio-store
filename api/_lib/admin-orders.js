const { json, parseBody } = require('./_supabase');
const { requireOwner } = require('./_auth');

const PAYMENT_METHODS = { cod: 'Cash on Delivery', js_zindigi: 'JS Bank Zindigi App (Advance Payment)' };
function paymentFromNote(note) { const text = String(note || ''); if (/JS Bank Zindigi/i.test(text)) return 'js_zindigi'; if (/Cash on Delivery/i.test(text)) return 'cod'; return ''; }
function withPayment(order) { const method = paymentFromNote(order.note); return { ...order, payment_method: method, payment_label: PAYMENT_METHODS[method] || 'Not recorded' }; }

exports.handler = async (event) => {
  const owner = await requireOwner(event);
  if (owner.error) return owner.error;
  const supabase = owner.supabase;
  try {
    if (event.httpMethod === 'GET') {
      const { data: orders, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      const { data: items } = await supabase.from('order_items').select('*');
      return json(200, { orders: (orders || []).map(withPayment), items: items || [] });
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
