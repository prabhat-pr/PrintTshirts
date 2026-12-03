// src/components/ProductCard.jsx

import { Link } from "react-router-dom";
import { toast } from "sonner";

import { useCart } from "../context/useCart.js";

const LOW_STOCK_LIMIT = 5;

function StockBadge({ stock }) {
  const out = !stock;
  const low = !out && stock <= LOW_STOCK_LIMIT;

  const tone = out
    ? "bg-red-50 text-red-700 ring-red-200"
    : low
      ? "bg-amber-50 text-amber-700 ring-amber-200"
      : "bg-emerald-50 text-emerald-700 ring-emerald-200";

  const dot = out ? "bg-red-500" : low ? "bg-amber-500" : "bg-emerald-500";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${tone}`}
    >
      <span className={`size-1.5 rounded-full ${dot}`} aria-hidden="true" />
      {out ? "Out of stock" : `${stock} in stock`}
    </span>
  );
}

export default function ProductCard({ product }) {
  const { items, addToCart, updateQuantity, removeFromCart } = useCart();

  const isOutOfStock = !product.stock;
  const cartItem = items.find((item) => item.id === product.id);
  const isInCart = Boolean(cartItem);

  const handleAddToCart = () => {
    try {
      addToCart(product);

      if (!isInCart) {
        toast.success(`${product.name} added to cart`);
      }
    } catch (err) {
      toast.error(err?.message || "Unable to add product to cart.");
    }
  };

  const handleDecrease = () => {
    if (!cartItem) return;

    if (cartItem.quantity <= 1) {
      removeFromCart(product.id);
      return;
    }

    updateQuantity(product.id, cartItem.quantity - 1);
  };

  const handleIncrease = () => {
    if (!cartItem) return;
    if (cartItem.quantity >= product.stock) return;

    addToCart(product);
  };

  return (
    <article className="flex items-center gap-3 rounded-md border border-slate-200 bg-white p-2.5 shadow-sm transition-colors hover:border-slate-300">
      {/* Thumbnail */}
      <Link
        to={`/products/${product.id}`}
        className="size-16 shrink-0 overflow-hidden rounded border border-slate-200 bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
      >
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="size-full object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-[10px] text-slate-400">
            No image
          </div>
        )}
      </Link>

      {/* Details */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] text-slate-500">
          {product.category || "T-Shirt"}
        </p>

        <h3 className="truncate text-[13px] font-medium leading-5 text-slate-900">
          <Link
            to={`/products/${product.id}`}
            className="hover:text-slate-600 hover:underline"
          >
            {product.name}
          </Link>
        </h3>

        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-sm font-semibold tabular-nums text-slate-900">
            ₹{Number(product.price).toFixed(2)}
          </span>
          <StockBadge stock={product.stock} />
        </div>
      </div>

      {/* Actions */}
      <div className="flex shrink-0 items-center gap-1.5">
        {isOutOfStock ? null : !isInCart ? (
          <button
            type="button"
            onClick={handleAddToCart}
            className="h-8 rounded border border-slate-900 bg-slate-900 px-3 text-xs font-medium text-white transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            Add
          </button>
        ) : (
          <>
            <div className="flex h-8 items-center rounded border border-slate-300 bg-white">
              <button
                type="button"
                onClick={handleDecrease}
                aria-label={`Decrease ${product.name} quantity`}
                className="flex h-full w-7 items-center justify-center text-slate-600 transition-colors hover:bg-slate-100"
              >
                −
              </button>

              <span className="min-w-6 text-center text-xs font-medium tabular-nums text-slate-900">
                {cartItem.quantity}
              </span>

              <button
                type="button"
                onClick={handleIncrease}
                disabled={cartItem.quantity >= product.stock}
                aria-label={`Increase ${product.name} quantity`}
                className="flex h-full w-7 items-center justify-center text-slate-600 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
              >
                +
              </button>
            </div>

            <Link
              to="/cart"
              aria-label="Go to cart"
              title="Go to cart"
              className="flex size-8 items-center justify-center rounded border border-slate-900 bg-slate-900 text-white transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              <svg
                viewBox="0 0 24 24"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="9" cy="20" r="1" />
                <circle cx="18" cy="20" r="1" />
                <path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 7H6" />
              </svg>
            </Link>
          </>
        )}
      </div>
    </article>
  );
}
