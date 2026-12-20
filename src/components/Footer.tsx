import { Instagram, Mail, MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { sanitizeWhatsAppLink } from '../lib/commerce';

export function Footer() {
  const { navigate, publicSettings } = useStore();
  const waHref = publicSettings.whatsappNumber
    ? sanitizeWhatsAppLink(publicSettings.whatsappNumber, 'Hi ZYVORA, I have a question.')
    : null;

  const shopLinks = [
    { label: 'Home', path: '/' },
    { label: 'Shop All', path: '/shop' },
    { label: 'New Arrivals', path: '/new-arrivals' },
    { label: 'Best Sellers', path: '/best-sellers' },
  ];

  const helpLinks = [
    { label: 'Track My Order', path: '/track-order' },
    { label: 'About ZYVORA', path: '/about' },
    { label: 'Contact Us', path: '/contact' },
    { label: 'Frequently Asked Questions', path: '/faq' },
  ];

  const policyLinks = [
    { label: 'Shipping Policy', path: '/shipping-policy' },
    { label: 'Return and Refund Policy', path: '/return-policy' },
    { label: 'Privacy Policy', path: '/privacy-policy' },
    { label: 'Terms and Conditions', path: '/terms' },
  ];

  return (
    <footer className="bg-[#FAF8FD] border-t border-[#E8E2F0] text-[#231932]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">
          {/* Brand Column */}
          <div>
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="font-display text-2xl font-bold tracking-[0.14em] text-[#2E1A47] inline-block"
            >
              ZYVORA
            </a>
            <p className="mt-3 text-sm font-medium text-[#412668]">
              Discover More. Live Better.
            </p>
            <p className="mt-3 text-sm text-[#5C4F6E] leading-relaxed max-w-xs">
              Affordable, useful, and thoughtfully selected everyday essentials designed for
              modern Indian homes and on-the-go convenience.
            </p>
            <div className="mt-5 flex items-center gap-3">
              {publicSettings.instagramHandle && (
                <a
                  href={`https://instagram.com/${publicSettings.instagramHandle.replace(/^@/, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="ZYVORA on Instagram"
                  className="w-9 h-9 rounded-full border border-[#D9CEE9] flex items-center justify-center text-[#2E1A47] hover:bg-[#2E1A47] hover:text-white transition-colors"
                >
                  <Instagram className="w-4 h-4" />
                </a>
              )}
              {waHref && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="ZYVORA WhatsApp Support"
                  className="w-9 h-9 rounded-full border border-[#D9CEE9] flex items-center justify-center text-[#2E1A47] hover:bg-[#2E1A47] hover:text-white transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
              )}
              <a
                href={`mailto:${publicSettings.supportEmail || 'support@zyvora.in'}`}
                aria-label="Email ZYVORA Support"
                className="w-9 h-9 rounded-full border border-[#D9CEE9] flex items-center justify-center text-[#2E1A47] hover:bg-[#2E1A47] hover:text-white transition-colors"
              >
                <Mail className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Shop */}
          <div>
            <h2 className="font-display text-sm font-semibold text-[#2E1A47] mb-4">Shop</h2>
            <ul className="space-y-2.5 text-sm text-[#5C4F6E]">
              {shopLinks.map((link) => (
                <li key={link.path}>
                  <a
                    href={link.path}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(link.path);
                    }}
                    className="hover:text-[#2E1A47] transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div>
            <h2 className="font-display text-sm font-semibold text-[#2E1A47] mb-4">
              Customer Care
            </h2>
            <ul className="space-y-2.5 text-sm text-[#5C4F6E]">
              {helpLinks.map((link) => (
                <li key={link.path}>
                  <a
                    href={link.path}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(link.path);
                    }}
                    className="hover:text-[#2E1A47] transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Policies & Contact */}
          <div>
            <h2 className="font-display text-sm font-semibold text-[#2E1A47] mb-4">Policies</h2>
            <ul className="space-y-2.5 text-sm text-[#5C4F6E]">
              {policyLinks.map((link) => (
                <li key={link.path}>
                  <a
                    href={link.path}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(link.path);
                    }}
                    className="hover:text-[#2E1A47] transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-xs text-[#6F6282] leading-relaxed">
              Support: {publicSettings.supportEmail || 'support@zyvora.in'}
              <br />
              Instagram: {publicSettings.instagramHandle || '@zyvora.in'}
            </p>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#E8E2F0] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#6F6282]">
          <p>© {new Date().getFullYear()} ZYVORA. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span>Prices shown in Indian Rupees (INR)</span>
            <span aria-hidden="true">·</span>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                navigate('/admin');
              }}
              className="hover:text-[#2E1A47] transition-colors"
            >
              Owner Sign In
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
