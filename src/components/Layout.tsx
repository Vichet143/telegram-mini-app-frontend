import { useEffect } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { tg } from "../lib/telegram";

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

export function Layout() {
  const { count } = useCart();
  const { pathname } = useLocation();
  useTelegramBackButton();

  // Start every page at the top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="app">
      <main className="page">
        <Outlet />
      </main>
      <nav className="tabbar" aria-label="Main">
        <NavLink to="/" end className="tab">
          <span className="tab-icon">🛍️</span>
          <span>Shop</span>
        </NavLink>
        <NavLink to="/cart" className="tab">
          <span className="tab-icon">
            🛒
            {count > 0 && <span className="badge">{count > 99 ? "99+" : count}</span>}
          </span>
          <span>Cart</span>
        </NavLink>
        <NavLink to="/orders" className="tab">
          <span className="tab-icon">📦</span>
          <span>Orders</span>
        </NavLink>
      </nav>
    </div>
  );
}
