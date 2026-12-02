import Shell from '@/components/Shell';
import AdminPanel from '@/components/AdminPanel';

export const metadata = { title: 'অ্যাডমিন' };

export default function AdminPage() {
  return (
    <Shell entries={[]}>
      <AdminPanel />
    </Shell>
  );
}
