import { useEffect } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { BackToTop } from "./BackToTop";
import { tg } from "../lib/telegram";
import { useIsAdmin } from "../lib/useIsAdmin";

/** Shows Telegram's native Back button on every page except the home page. */
function useTelegramBackButton() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const back = tg()?.BackButton;
    if (!back) return;
    const goBack = () => navigate(-1);
    if (pathname === "/") {
      back.hide();
    } else {
      back.show();
      back.onClick(goBack);
    }
    return () => back.offClick(goBack);
  }, [pathname, navigate]);
}

const icon = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  viewBox: "0 0 24 24",
} as const;
const HomeIcon = () => (
  <svg {...icon}>
    <path d="M3 11.5 12 4l9 7.5" />
    <path d="M5 10v9a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9" />
  </svg>
);
const BagIcon = () => (
  <svg {...icon}>
    <path d="M5 8h14l-1 12H6L5 8Z" />
    <path d="M9 8V6a3 3 0 0 1 6 0v2" />
  </svg>
);
const OrdersIcon = () => (
  <svg {...icon}>
    <path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z" />
    <path d="m4 7 8 4 8-4M12 11v10" />
  </svg>
);

const AdminIcon = () => (
  <svg {...icon}>
    <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="8" cy="17" r="2" />
  </svg>
);

export function Layout() {
  const isAdmin = useIsAdmin();
  const { count } = useCart();
  const { pathname } = useLocation();
  useTelegramBackButton();

  // Start every page at the top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className={`app ${pathname.startsWith("/product/") ? "full" : ""}`}>
      <main className="page">
        <Outlet />
      </main>
      <BackToTop />
      <nav className="tabbar" aria-label="Main">
        <NavLink to="/" end className="tab" aria-label="Shop">
          <HomeIcon />
        </NavLink>
        <NavLink to="/cart" className="tab" aria-label="Cart">
          <BagIcon />
          {count > 0 && (
            <span className="badge">{count > 99 ? "99+" : count}</span>
          )}
        </NavLink>
        <NavLink to="/orders" className="tab" aria-label="Orders">
          <OrdersIcon />
        </NavLink>
        {isAdmin && (
          <NavLink to="/admin" className="tab" aria-label="Manage shop">
            <AdminIcon />
          </NavLink>
        )}
      </nav>
    </div>
  );
}
