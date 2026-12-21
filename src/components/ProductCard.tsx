import { Link } from "react-router-dom";
import { money, primaryImage } from "../lib/format";
import type { Product } from "../lib/types";

export function ProductCard({ product }: { product: Product }) {
  const image = primaryImage(product.product_images);
  return (
    <Link to={`/product/${product.id}`} className="card">
      <div className="card-img">
        {image ? (
          <img src={image} alt={product.name} loading="lazy" referrerPolicy="no-referrer" />
        ) : (
          <div className="img-placeholder">👕</div>
        )}
      </div>
      <div className="card-body">
        <div className="card-name">{product.name}</div>
        <div className="card-price">{money(product.price)}</div>
      </div>
    </Link>
  );
}
