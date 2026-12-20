import { useState, type FormEvent } from 'react';
import { ChevronDown, Instagram, Mail, MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { STORE_FAQS } from '../data/catalog';
import { sanitizeWhatsAppLink } from '../lib/commerce';
import { submitContactMessage } from '../lib/storeService';
import { contactSchema } from '../lib/validation';

export function AboutPage() {
  const { navigate } = useStore();
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      <p className="text-xs font-medium tracking-[0.08em] text-[#553586] mb-2">Our Story</p>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1C112B]">
        About ZYVORA
      </h1>
      <p className="mt-3 text-base font-medium text-[#412668]">Discover More. Live Better.</p>
      <div className="mt-8 space-y-5 text-sm sm:text-base text-[#4D3F61] leading-relaxed">
        <p>
          ZYVORA is an Indian online shopping brand created around a simple idea: everyday life
          feels lighter when small, practical tools work cleanly and stay affordable.
        </p>
        <p>
          We curate useful, innovative, and trending everyday products suited for students, young
          professionals, Gen Z shoppers, and families across India. Instead of crowding our store
          with endless listings, we focus on clear product photography, honest descriptions, and
          transparent order handling.
        </p>
        <p>
          Every order submitted on ZYVORA receives a unique Order ID so customers can check
          real status updates directly from our Track My Order page without guesswork.
        </p>
      </div>
      <div className="mt-10 pt-8 border-t border-[#E8E2F0] flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-6 py-3 rounded-xl bg-[#2E1A47] text-white text-sm font-semibold hover:bg-[#412668]"
        >
          Explore Collection
        </button>
        <button
          type="button"
          onClick={() => navigate('/contact')}
          className="px-6 py-3 rounded-xl border border-[#D9CEE9] text-[#2E1A47] text-sm font-medium hover:bg-[#FAF8FD]"
        >
          Contact Us
        </button>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { publicSettings } = useStore();
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [orderId, setOrderId] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const waHref = publicSettings.whatsappNumber
    ? sanitizeWhatsAppLink(publicSettings.whatsappNumber, 'Hi ZYVORA support, I need help with an order.')
    : null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = contactSchema.safeParse({ name, contact, orderId, message });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please check all fields.');
      return;
    }
    setSubmitting(true);
    try {
      await submitContactMessage(parsed.data);
      setDone(true);
      setName('');
      setContact('');
      setOrderId('');
      setMessage('');
    } catch {
      setError('Could not send your message right now. Please try again later.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        <div className="lg:col-span-5">
          <p className="text-xs font-medium tracking-[0.08em] text-[#553586] mb-2">
            Customer Support
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1C112B]">
            Contact Us
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#5C4F6E] leading-relaxed">
            Have a question about a product, shipping availability, or an existing order? Reach out
            and include your Order ID if applicable.
          </p>

          <div className="mt-8 space-y-4 text-sm text-[#231932]">
            <div className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-[#553586]" aria-hidden="true" />
              <span>{publicSettings.supportEmail || 'support@zyvora.in'}</span>
            </div>
            <div className="flex items-center gap-3">
              <Instagram className="w-4 h-4 text-[#553586]" aria-hidden="true" />
              <span>{publicSettings.instagramHandle || '@zyvora.in'}</span>
            </div>
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 mt-2 px-4 py-2.5 rounded-lg border border-[#D9CEE9] text-sm font-medium text-[#2E1A47] hover:bg-[#F2EDF9]"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                Chat on WhatsApp
              </a>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E8E2F0] p-6 sm:p-8">
          {done ? (
            <div className="py-10 text-center">
              <h2 className="font-display text-xl font-semibold text-[#2E1A47]">
                Message received
              </h2>
              <p className="mt-2 text-sm text-[#5C4F6E]">
                Thank you for contacting ZYVORA. Our support team will review your inquiry and
                respond using the contact details provided.
              </p>
              <button
                type="button"
                onClick={() => setDone(false)}
                className="mt-6 px-5 py-2.5 rounded-lg border border-[#D9CEE9] text-sm font-medium text-[#2E1A47]"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="contact-name"
                  className="block text-xs font-medium text-[#4D3F61] mb-1.5"
                >
                  Your Name *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={100}
                  className="w-full rounded-lg border border-[#D9CEE9] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#553586]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="contact-info"
                    className="block text-xs font-medium text-[#4D3F61] mb-1.5"
                  >
                    Email or Mobile Number *
                  </label>
                  <input
                    id="contact-info"
                    type="text"
                    required
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    maxLength={140}
                    className="w-full rounded-lg border border-[#D9CEE9] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#553586]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="contact-order-id"
                    className="block text-xs font-medium text-[#4D3F61] mb-1.5"
                  >
                    Order ID (optional)
                  </label>
                  <input
                    id="contact-order-id"
                    type="text"
                    value={orderId}
                    onChange={(e) => setOrderId(e.target.value)}
                    maxLength={30}
                    placeholder="ZYV-..."
                    className="w-full rounded-lg border border-[#D9CEE9] px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#553586]"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-medium text-[#4D3F61] mb-1.5"
                >
                  Message *
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={1000}
                  className="w-full rounded-lg border border-[#D9CEE9] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#553586]"
                />
              </div>
              {error && <p className="text-xs text-red-700 font-medium">{error}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 rounded-xl bg-[#2E1A47] text-white text-sm font-semibold hover:bg-[#412668] disabled:opacity-60"
              >
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function FaqPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      <p className="text-xs font-medium tracking-[0.08em] text-[#553586] mb-2">Help Centre</p>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1C112B] mb-8">
        Frequently Asked Questions
      </h1>
      <div className="divide-y divide-[#E8E2F0] border-y border-[#E8E2F0]">
        {STORE_FAQS.map((item, idx) => {
          const open = openIdx === idx;
          return (
            <div key={item.q}>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenIdx(open ? null : idx)}
                className="w-full py-4 flex items-center justify-between gap-4 text-left text-sm sm:text-base font-medium text-[#1C112B] hover:text-[#412668]"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 text-[#5C4F6E] transition-transform ${
                    open ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {open && <p className="pb-5 pr-8 text-sm text-[#5C4F6E] leading-relaxed">{item.a}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PolicyPage({
  title,
  sections,
}: {
  title: string;
  sections: { heading: string; body: string }[];
}) {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      <p className="text-xs font-medium tracking-[0.08em] text-[#553586] mb-2">ZYVORA Policy</p>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1C112B] mb-8">{title}</h1>
      <div className="space-y-8">
        {sections.map((sec) => (
          <section key={sec.heading}>
            <h2 className="font-display text-lg font-semibold text-[#1C112B] mb-2">
              {sec.heading}
            </h2>
            <p className="text-sm sm:text-base text-[#4D3F61] leading-relaxed">{sec.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
