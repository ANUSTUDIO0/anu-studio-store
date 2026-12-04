const { supabaseAdmin, json } = require('./_supabase');

exports.handler = async () => {
  try {
    const supabase = supabaseAdmin();
    const { data, error } = await supabase.from('products').select('*').eq('active', true).order('created_at', { ascending: true });
    if (error) throw error;
    return json(200, { products: data || [] });
  } catch (error) {
    return json(500, { error: error.message });
  }
};
