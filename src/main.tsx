import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { CartProvider } from "./context/CartContext";
import { ToastProvider } from "./context/ToastContext";
import { initTelegram } from "./lib/telegram";
import { AdminPage } from "./pages/Admin";
import { AdminBannerPage } from "./pages/AdminBanner";
import { AdminCategoryPage } from "./pages/AdminCategory";
import { AdminOrderPage } from "./pages/AdminOrder";
import { AdminProductPage } from "./pages/AdminProduct";
import { CartPage } from "./pages/Cart";
import { Home } from "./pages/Home";
import { OrderDetailPage } from "./pages/OrderDetail";
import { OrdersPage } from "./pages/Orders";
import { ProductPage } from "./pages/Product";
import "./styles.css";

initTelegram();

// HashRouter: works on any static host and inside Telegram without server rewrites.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ToastProvider>
      <CartProvider>
        <HashRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/product/:id" element={<ProductPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/orders/:id" element={<OrderDetailPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/admin/order/:id" element={<AdminOrderPage />} />
              <Route path="/admin/banner/:id" element={<AdminBannerPage />} />
              <Route path="/admin/product/:id" element={<AdminProductPage />} />
              <Route path="/admin/category/:id" element={<AdminCategoryPage />} />
              <Route path="*" element={<Home />} />
            </Route>
          </Routes>
        </HashRouter>
      </CartProvider>
    </ToastProvider>
  </StrictMode>,
);
