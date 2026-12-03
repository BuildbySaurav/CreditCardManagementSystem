import { AlertTriangle } from 'lucide-react';
import { isSupabaseConfigured } from '../../services/supabaseClient';

export default function ConfigBanner() {
  if (isSupabaseConfigured) return null;

  return (
    <div
      style={{
        backgroundColor: '#fffbeb',
        borderBottom: '1px solid #fde68a',
        color: '#92400e',
        padding: '10px 20px',
        fontSize: 13,
      }}
    >
      <div
        className="container"
        style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}
      >
        <AlertTriangle size={16} />
        <span>
          <strong>Supabase Configuration Pending:</strong> Copy <code>.env.example</code> to{' '}
          <code>.env</code> and set <code>VITE_SUPABASE_URL</code> and{' '}
          <code>VITE_SUPABASE_ANON_KEY</code>, then apply the SQL migrations in{' '}
          <code>supabase/migrations/</code>.
        </span>
      </div>
    </div>
  );
}
