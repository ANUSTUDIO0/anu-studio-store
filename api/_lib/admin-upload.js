const { json, parseBody } = require('./_supabase');
const { requireOwner } = require('./_auth');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });
  const auth = await requireOwner(event);
  if (auth.error) return auth.error;
  const body = parseBody(event);
  const dataBase64 = String(body.dataBase64 || '');
  const contentType = String(body.contentType || 'image/jpeg');
  if (!dataBase64 || !contentType.startsWith('image/')) return json(400, { error: 'Image file required' });
  const buffer = Buffer.from(dataBase64, 'base64');
  if (buffer.length > 5 * 1024 * 1024) return json(400, { error: 'Image must be under 5 MB' });
  const ext = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg';
  const path = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const supabase = auth.supabase;
  await supabase.storage.createBucket('product-images', { public: true }).catch(() => {});
  const { error } = await supabase.storage.from('product-images').upload(path, buffer, { contentType, upsert: false });
  if (error) return json(500, { error: error.message });
  const { data } = supabase.storage.from('product-images').getPublicUrl(path);
  return json(200, { url: data.publicUrl });
};
