import { Lock } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function OwnerPortalTrigger() {
  const { navigate } = useStore();

  return (
    <a
      href="/admin"
      onClick={(e) => {
        e.preventDefault();
        navigate('/admin');
      }}
      aria-label="Owner Login"
      title="Owner Login"
      className="fixed bottom-4 left-4 z-30 w-8 h-8 rounded-full bg-white/80 backdrop-blur-sm border border-[#E3DAF4] text-[#7D6E92] opacity-65 hover:opacity-100 hover:text-[#2E1A47] hover:border-[#C8B6E8] hover:bg-[#F2EDF9] flex items-center justify-center transition-all shadow-sm focus-visible:outline-none focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-[#553586]"
    >
      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
    </a>
  );
}
