// Edge function to create a task
// Uses @supabase/supabase-js (v2) server-side with a service role key
import { serve } from 'std/server';
import { createClient } from '@supabase/supabase-js';

const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_SERVICE_KEY');
const SUPABASE_URL = Deno.env.get('SUPABASE_URL');

if (!SERVICE_KEY || !SUPABASE_URL) {
  console.error('Missing SUPABASE env variables');
}

const supabase = createClient(SUPABASE_URL || '', SERVICE_KEY || '');

serve(async (req) => {
  try {
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Only POST allowed' }), { status: 405 });
    }
    const body = await req.json();
    const { application_id, task_type, due_at, tenant_id, owner_id } = body;
    const allowed = ['call','email','review'];
    if (!application_id || !task_type || !due_at || !tenant_id) {
      return new Response(JSON.stringify({ error: 'application_id, task_type, due_at, tenant_id required' }), { status: 400 });
    }
    if (!allowed.includes(task_type)) {
      return new Response(JSON.stringify({ error: 'invalid task_type' }), { status: 400 });
    }
    const dueDate = new Date(due_at);
    if (isNaN(dueDate.getTime())) {
      return new Response(JSON.stringify({ error: 'invalid due_at timestamp' }), { status: 400 });
    }
    const now = new Date();
    if (dueDate < now) {
      return new Response(JSON.stringify({ error: 'due_at must be now or future' }), { status: 400 });
    }

    const insertPayload = {
      tenant_id,
      application_id,
      type: task_type,
      due_at: dueDate.toISOString(),
      owner_id: owner_id || null
    };

    const { data, error } = await supabase.from('tasks').insert([insertPayload]).select('id').limit(1);
    if (error) {
      console.error('insert error', error);
      return new Response(JSON.stringify({ error: error.message || 'insert failed' }), { status: 500 });
    }
    const taskId = (data && data[0] && data[0].id) || null;
    return new Response(JSON.stringify({ success: true, task_id: taskId }), { status: 200 });
  } catch (err) {
    console.error(err);
    return new Response(JSON.stringify({ error: 'internal_error' }), { status: 500 });
  }
});
