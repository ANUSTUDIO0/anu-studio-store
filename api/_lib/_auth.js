const { supabaseAdmin, json } = require('./_supabase');

function ownerEmails() {
  return String(process.env.OWNER_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
}

async function requireOwner(event) {
  const auth = event.headers.authorization || event.headers.Authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) return { error: json(401, { error: 'Owner sign-in required' }) };
  const supabase = supabaseAdmin();
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user?.email) return { error: json(401, { error: 'Invalid owner session' }) };
  const email = data.user.email.toLowerCase();
  if (!ownerEmails().includes(email)) return { error: json(403, { error: 'This account is not an owner' }) };
  return { user: data.user, supabase };
}

module.exports = { requireOwner };
