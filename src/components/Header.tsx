import { useEffect, useState, type FormEvent } from 'react';
import { Menu, Search, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

const NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'Shop All', path: '/shop' },
  { label: 'New Arrivals', path: '/new-arrivals' },
  { label: 'Best Sellers', path: '/best-sellers' },
  { label: 'Contact Us', path: '/contact' },
];

export function Header() {
  const {
    currentPath,
    navigate,
    cartCount,
    setCartOpen,
    searchQuery,
    setSearchQuery,
    publicSettings,
  } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [localQuery, setLocalQuery] = useState(searchQuery);

  useEffect(() => {
    setLocalQuery(searchQuery);
  }, [searchQuery]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSearchQuery(localQuery.trim());
    setSearchOpen(false);
    setMobileMenuOpen(false);
    navigate('/shop');
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-[#E8E2F0]">
      {/* Announcement Bar */}
      <div className="bg-[#2E1A47] text-white text-center px-3 py-1.5 text-[11px] sm:text-xs leading-snug tracking-[0.01em] font-medium">
        {publicSettings.announcementText ||
          'Welcome to ZYVORA | Discover products that make everyday life easier!'}
      </div>

      {/* Main 3-Zone Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="font-display text-xl sm:text-2xl font-bold tracking-[0.14em] text-[#2E1A47] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#553586] rounded"
        >
          ZYVORA
        </a>

        {/* Zone 2: Clean Single-Line Nav Links */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
          {NAV_LINKS.map((link) => {
            const isActive = currentPath === link.path;
            return (
              <a
                key={link.path}
                href={link.path}
                onClick={(e) => {
                  e.preventDefault();
                  if (link.path === '/shop') setSearchQuery('');
                  navigate(link.path);
                }}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 relative py-1 ${
                  isActive
                    ? 'text-[#2E1A47] after:content-[""] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[1.5px] after:bg-[#2E1A47]'
                    : 'text-[#5C4F6E] hover:text-[#2E1A47]'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Search & Cart Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label={searchOpen ? 'Close search' : 'Search products'}
            aria-expanded={searchOpen}
            className="w-10 h-10 flex items-center justify-center rounded-full text-[#2E1A47] hover:bg-[#F2EDF9] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#553586]"
          >
            {searchOpen ? <X className="w-[18px] h-[18px]" /> : <Search className="w-[18px] h-[18px]" />}
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Open shopping cart with ${cartCount} item${cartCount === 1 ? '' : 's'}`}
            className="relative h-10 px-3 flex items-center gap-1.5 rounded-full text-[#2E1A47] hover:bg-[#F2EDF9] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#553586]"
          >
            <ShoppingBag className="w-[18px] h-[18px]" aria-hidden="true" />
            <span className="text-xs font-semibold tabular-nums" data-testid="cart-count">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden w-10 h-10 flex items-center justify-center rounded-full text-[#2E1A47] hover:bg-[#F2EDF9] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#553586]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-[#E8E2F0] bg-[#FAF8FD]">
          <form
            onSubmit={handleSearchSubmit}
            className="max-w-3xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-2"
          >
            <label htmlFor="header-search-input" className="sr-only">
              Search ZYVORA products
            </label>
            <input
              id="header-search-input"
              type="search"
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              placeholder="Search everyday essentials..."
              autoFocus
              className="flex-1 bg-white border border-[#D9CEE9] rounded-lg px-4 py-2 text-sm text-[#231932] placeholder:text-[#86789A] focus:outline-none focus:ring-2 focus:ring-[#553586]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#2E1A47] text-white text-sm font-medium hover:bg-[#412668] transition-colors whitespace-nowrap shrink-0"
            >
              Search
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-[#E8E2F0] bg-white px-4 py-4 space-y-1"
        >
          {NAV_LINKS.map((link) => {
            const isActive = currentPath === link.path;
            return (
              <a
                key={link.path}
                href={link.path}
                onClick={(e) => {
                  e.preventDefault();
                  if (link.path === '/shop') setSearchQuery('');
                  setMobileMenuOpen(false);
                  navigate(link.path);
                }}
                className={`block px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#F2EDF9] text-[#2E1A47]'
                    : 'text-[#5C4F6E] hover:bg-[#FAF8FD] hover:text-[#2E1A47]'
                }`}
              >
                {link.label}
              </a>
            );
          })}
          <a
            href="/track-order"
            onClick={(e) => {
              e.preventDefault();
              setMobileMenuOpen(false);
              navigate('/track-order');
            }}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#5C4F6E] hover:bg-[#FAF8FD] hover:text-[#2E1A47]"
          >
            Track My Order
          </a>
        </nav>
      )}
    </header>
  );
}
