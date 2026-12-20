import { MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { sanitizeWhatsAppLink } from '../lib/commerce';

export function WhatsAppFloat() {
  const { publicSettings, currentPath } = useStore();
  if (currentPath.startsWith('/admin')) return null;
  if (!publicSettings.whatsappNumber) return null;

  const href = sanitizeWhatsAppLink(
    publicSettings.whatsappNumber,
    'Hi ZYVORA, I would like to know more about your products.',
  );
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with ZYVORA support on WhatsApp"
      className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-30 h-11 px-4 rounded-full bg-[#2E1A47] text-white text-sm font-medium shadow-lg hover:bg-[#412668] transition-colors flex items-center gap-2"
    >
      <MessageCircle className="w-4 h-4" aria-hidden="true" />
      <span className="hidden sm:inline">Support</span>
    </a>
  );
}
