const { supabaseAdmin, json, parseBody } = require('./_supabase');

const PAYMENT_METHODS = { cod: 'Cash on Delivery', js_zindigi: 'JS Bank Zindigi App (Advance Payment)' };
function paymentFromNote(note) { const text = String(note || ''); if (/JS Bank Zindigi/i.test(text)) return 'js_zindigi'; if (/Cash on Delivery/i.test(text)) return 'cod'; return ''; }
function receiptPathFromNote(note) { const match = String(note || '').match(/Transaction receipt picture:\s*(\S+)/i); return match ? match[1] : ''; }
function withPayment(order) { if (!order) return order; const method = paymentFromNote(order.note); return { ...order, payment_method: method, payment_label: PAYMENT_METHODS[method] || 'Not recorded', payment_receipt_path: receiptPathFromNote(order.note) }; }

exports.handler = async (event) => {
  try {
    const supabase = supabaseAdmin();
    if (event.httpMethod === 'POST') {
      const body = parseBody(event);
      if (body.action === 'cancel') {
        const { data: order, error } = await supabase.from('orders').select('id,status,phone').eq('id', body.order_id).eq('phone', body.phone).maybeSingle();
        if (error) throw error;
        if (!order) return json(404, { error: 'Order not found' });
        if (!['New', 'Confirmed'].includes(order.status)) return json(409, { error: 'This order can no longer be cancelled online' });
        const { data: items } = await supabase.from('order_items').select('*').eq('order_id', order.id);
        for (const item of items || []) {
          const { data: product } = await supabase.from('products').select('quantity').eq('id', item.product_id).maybeSingle();
          if (product && product.quantity !== null) await supabase.from('products').update({ quantity: product.quantity + item.quantity }).eq('id', item.product_id);
        }
        const { error: updateError } = await supabase.from('orders').update({ status: 'Cancelled' }).eq('id', order.id);
        if (updateError) throw updateError;
        return json(200, { ok: true, status: 'Cancelled' });
      }
      const paymentMethod = PAYMENT_METHODS[body.payment_method] ? body.payment_method : 'cod';
      const customer = { ...(body.customer || {}) };
      const note = String(customer.note || '').trim();
      const receiptPath = String(body.payment_receipt_path || '').trim();
      if (paymentMethod === 'js_zindigi' && !receiptPath) return json(400, { error: 'Transaction receipt picture is required for JS Bank Zindigi advance payment' });
      customer.note = `Payment method: ${PAYMENT_METHODS[paymentMethod]}${receiptPath ? `\nTransaction receipt picture: ${receiptPath}` : ''}${note ? `\nCustomer note: ${note}` : ''}`;
      const { data, error } = await supabase.rpc('place_order', { p_customer: customer, p_items: body.items || [], p_voucher: body.voucher || '' });
      if (error) throw error;
      return json(201, { ...data, payment_method: paymentMethod, payment_label: PAYMENT_METHODS[paymentMethod], payment_receipt_path: receiptPath });
    }
    if (event.httpMethod === 'GET') {
      const q = event.queryStringParameters || {};
      if (!q.order_id || !q.phone) return json(400, { error: 'Order ID and phone are required' });
      const { data: order, error } = await supabase.from('orders').select('*').eq('id', q.order_id).eq('phone', q.phone).maybeSingle();
      if (error) throw error;
      if (!order) return json(404, { error: 'Order not found' });
      const { data: items } = await supabase.from('order_items').select('*').eq('order_id', order.id);
      return json(200, { order: withPayment(order), items: items || [] });
    }
    return json(405, { error: 'Method not allowed' });
  } catch (error) {
    return json(500, { error: error.message });
  }
};
