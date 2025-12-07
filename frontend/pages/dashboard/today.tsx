// Next.js page: frontend/pages/dashboard/today.tsx
'use client';
import React, { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';

type Task = {
  id: string;
  application_id: string;
  type: string;
  status: string;
  due_at: string;
};

export default function TodayPage() {
  const supabase = createClientComponentClient();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchTasks();
  }, []);

  async function fetchTasks() {
    setLoading(true);
    setError(null);
    try {
      // get start/end of today in ISO
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const end = new Date(start);
      end.setDate(start.getDate() + 1);

      const { data, error } = await supabase
        .from('tasks')
        .select('id,application_id,type,status,due_at')
        .gte('due_at', start.toISOString())
        .lt('due_at', end.toISOString())
        .neq('status','completed')
        .order('due_at', { ascending: true });
      if (error) throw error;
      setTasks(data || []);
    } catch (err: any) {
      setError(err.message || 'failed to load tasks');
    } finally {
      setLoading(false);
    }
  }

  async function markComplete(taskId: string) {
    try {
      const { error } = await supabase
        .from('tasks')
        .update({ status: 'completed', updated_at: new Date().toISOString() })
        .eq('id', taskId);
      if (error) throw error;
      setTasks((t) => t.filter((x) => x.id !== taskId));
    } catch (err: any) {
      alert('Failed to update task: ' + (err.message || err));
    }
  }

  return (
    <div style={{ padding: 20 }}>
      <h1>Today's Tasks</h1>
      {loading && <div>Loading…</div>}
      {error && <div style={{ color: 'red' }}>{error}</div>}
      {!loading && tasks.length === 0 && <div>No tasks due today 🎉</div>}
      <ul>
        {tasks.map((task) => (
          <li key={task.id} style={{ marginBottom: 12, border: '1px solid #eee', padding: 10 }}>
            <div><strong>Type:</strong> {task.type}</div>
            <div><strong>Application:</strong> {task.application_id}</div>
            <div><strong>Due:</strong> {new Date(task.due_at).toLocaleString()}</div>
            <div><strong>Status:</strong> {task.status}</div>
            <button onClick={() => markComplete(task.id)} style={{ marginTop: 8 }}>
              Mark Complete
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
