const { supabaseAdmin, json, parseBody } = require('./_supabase');

exports.handler = async (event) => {
  try {
    if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });
    const body = parseBody(event);
    const dataBase64 = String(body.dataBase64 || '');
    const contentType = String(body.contentType || 'image/jpeg');
    if (!dataBase64 || !contentType.startsWith('image/')) return json(400, { error: 'Receipt picture required' });
    const buffer = Buffer.from(dataBase64, 'base64');
    if (!buffer.length) return json(400, { error: 'Receipt picture required' });
    if (buffer.length > 5 * 1024 * 1024) return json(400, { error: 'Receipt picture must be under 5 MB' });
    const ext = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg';
    const path = `receipts/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
    const supabase = supabaseAdmin();
    await supabase.storage.createBucket('payment-receipts', { public: false }).catch(() => {});
    const { error } = await supabase.storage.from('payment-receipts').upload(path, buffer, { contentType, upsert: false });
    if (error) return json(500, { error: error.message });
    return json(200, { path });
  } catch (error) {
    return json(500, { error: error.message });
  }
};
