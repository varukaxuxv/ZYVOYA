/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { OwnerPortalTrigger } from './components/OwnerPortalTrigger';
import { WhatsAppFloat } from './components/WhatsAppFloat';
import { StoreProvider, useStore } from './context/StoreContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CatalogPage } from './pages/CatalogPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import { AboutPage, ContactPage, FaqPage, PolicyPage } from './pages/InfoPages';
import { OrderConfirmedPage } from './pages/OrderConfirmedPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { TrackOrderPage } from './pages/TrackOrderPage';

function RouterView() {
  const { currentPath } = useStore();
  const path = currentPath.split('?')[0].replace(/\/+$/, '') || '/';

  if (path === '/') return <HomePage />;
  if (path === '/shop') return <CatalogPage mode="all" />;
  if (path === '/new-arrivals') return <CatalogPage mode="new" />;
  if (path === '/best-sellers') return <CatalogPage mode="best" />;
  if (path.startsWith('/product/')) {
    return <ProductDetailPage slug={path.slice('/product/'.length)} />;
  }
  if (path === '/checkout') return <CheckoutPage />;
  if (path.startsWith('/order-confirmed/')) {
    return <OrderConfirmedPage orderId={path.slice('/order-confirmed/'.length)} />;
  }
  if (path === '/track-order') return <TrackOrderPage />;
  if (path === '/about') return <AboutPage />;
  if (path === '/contact') return <ContactPage />;
  if (path === '/faq') return <FaqPage />;
  if (path === '/shipping-policy') {
    return (
      <PolicyPage
        title="Shipping Policy"
        sections={[
          {
            heading: 'Order Verification & Processing',
            body: 'After an order request is submitted, it is marked Pending Confirmation while our team verifies the product stock and delivery PIN code. Dispatch updates are added to your Track My Order record once processed.',
          },
          {
            heading: 'Shipping Charges',
            body: 'No shipping charges are added at checkout — shipping is free (₹0) on every product and order.',
          },
          {
            heading: 'Tracking Information',
            body: 'Once a courier tracking ID is assigned by our team or shipping partner, it becomes visible on the Track My Order page using your unique Order ID and registered mobile number.',
          },
          {
            heading: 'Cash on Delivery Availability',
            body: 'COD is only enabled when a compatible COD shipping and collection arrangement is active. We do not make unsupported claims regarding delivery timelines.',
          },
        ]}
      />
    );
  }
  if (path === '/return-policy') {
    return (
      <PolicyPage
        title="Return and Refund Policy"
        sections={[
          {
            heading: 'Eligibility for Support',
            body: 'If you receive a damaged, defective, or incorrect item, contact ZYVORA support via the Contact Us page with your Order ID and clear photos of the issue so our team can assist.',
          },
          {
            heading: 'Order Cancellations',
            body: 'Orders that have not yet been dispatched may be cancelled upon verification by contacting support with your Order ID and registered mobile number.',
          },
          {
            heading: 'Refund Handling',
            body: 'Approved refunds are processed back to the original payment arrangement confirmed for the order after verification.',
          },
        ]}
      />
    );
  }
  if (path === '/privacy-policy') {
    return (
      <PolicyPage
        title="Privacy Policy"
        sections={[
          {
            heading: 'Information We Collect',
            body: 'During checkout we collect your full name, mobile number, optional email address, complete delivery address, and optional delivery instructions solely to verify and fulfil your order.',
          },
          {
            heading: 'How Customer Information Is Protected',
            body: 'Complete customer delivery addresses and mobile numbers are stored in restricted database records accessible only to authorized store administrators. Public order tracking requires both your unique Order ID and registered mobile number and hides your full street address and email.',
          },
          {
            heading: 'Third-Party Sharing',
            body: 'We do not automatically transmit your personal information to external marketplaces or suppliers without an authorized fulfilment workflow.',
          },
        ]}
      />
    );
  }
  if (path === '/terms') {
    return (
      <PolicyPage
        title="Terms and Conditions"
        sections={[
          {
            heading: 'Product Information',
            body: 'We strive to display accurate photographs, pricing in Indian Rupees (INR), and verified features for all ZYVORA products. We avoid listing unverified technical specifications.',
          },
          {
            heading: 'Order Acceptance',
            body: 'Submitting an order creates a Pending Confirmation request. An order is accepted for fulfilment once confirmed by the ZYVORA team based on inventory and serviceability.',
          },
          {
            heading: 'Pricing & Payments',
            body: 'All prices are listed in INR. Only payment options actively configured and available at checkout may be selected.',
          },
        ]}
      />
    );
  }
  if (path === '/admin') return <AdminDashboardPage />;
  return <HomePage />;
}

function ToastBanner() {
  const { toast } = useStore();
  if (!toast) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#1C112B] text-white text-sm font-medium shadow-xl whitespace-nowrap"
    >
      {toast}
    </div>
  );
}

function AppShell() {
  const { currentPath } = useStore();
  const isAdminRoute = currentPath.startsWith('/admin');

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#231932]">
      {!isAdminRoute && <Header />}
      <main className="flex-1">
        <RouterView />
      </main>
      {!isAdminRoute && <Footer />}
      {!isAdminRoute && <CartDrawer />}
      {!isAdminRoute && <OwnerPortalTrigger />}
      <WhatsAppFloat />
      <ToastBanner />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}
