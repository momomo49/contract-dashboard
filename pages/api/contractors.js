import { supabase } from '../../lib/supabase';

export default async function handler(req, res) {
  const { method } = req;

  try {
    switch (method) {
      case 'GET': {
        // 全契約者取得
        const { data, error } = await supabase
          .from('contractors')
          .select('*')
          .order('days_left', { ascending: true });

        if (error) throw error;
        return res.status(200).json(data);
      }

      case 'POST': {
        // 新規契約者追加
        const { name, skill, rate, start_date, expiry_date, auto_renew } = req.body;
        
        const { data, error } = await supabase
          .from('contractors')
          .insert([{ name, skill, rate, start_date, expiry_date, auto_renew }])
          .select();

        if (error) throw error;
        return res.status(201).json(data[0]);
      }

      case 'PUT': {
        // 契約者更新
        const { id, ...updates } = req.body;
        
        const { data, error } = await supabase
          .from('contractors')
          .update(updates)
          .eq('id', id)
          .select();

        if (error) throw error;
        return res.status(200).json(data[0]);
      }

      case 'DELETE': {
        // 契約者削除
        const { id } = req.query;
        
        const { error } = await supabase
          .from('contractors')
          .delete()
          .eq('id', id);

        if (error) throw error;
        return res.status(204).end();
      }

      default:
        res.setHeader('Allow', ['GET', 'POST', 'PUT', 'DELETE']);
        return res.status(405).end(`Method ${method} Not Allowed`);
    }
  } catch (error) {
    console.error('API Error:', error);
    return res.status(500).json({ error: error.message });
  }
}
