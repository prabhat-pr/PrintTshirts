// frontend/src/components/ProductDetails.jsx

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";

import { getProduct } from "../api/product.api.js";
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

function Breadcrumb({ name }) {
  return (
    <nav aria-label="Breadcrumb" className="text-xs text-slate-500">
      <Link to="/shop" className="hover:text-slate-900 hover:underline">
        Shop
      </Link>
      {name && (
        <>
          <span className="mx-1.5 text-slate-300">/</span>
          <span className="text-slate-900">{name}</span>
        </>
      )}
    </nav>
  );
}

export default function ProductDetails() {
  const { id } = useParams();

  const { items, addToCart, updateQuantity, removeFromCart } = useCart();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadProduct = async () => {
      try {
        const loadedProduct = await getProduct(id);

        if (cancelled) return;

        setError("");
        setProduct(loadedProduct);
        setQuantity(1);
      } catch (err) {
        if (cancelled) return;

        setError(err?.message || "Unable to load product.");
      }
    };

    loadProduct();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const cartItem = items.find((item) => item.id === product?.id);

  const isInCart = Boolean(cartItem);
  const isOutOfStock = !product?.stock;

  const handleQuantityChange = (event) => {
    const value = Number(event.target.value);

    if (!Number.isFinite(value)) {
      setQuantity(1);
      return;
    }

    setQuantity(Math.min(Math.max(1, value), product.stock));
  };

  const handleAddToCart = () => {
    if (!product || isOutOfStock) return;

    try {
      addToCart(product, quantity);

      toast.success(`${product.name} added to cart`);
    } catch (err) {
      toast.error(err?.message || "Unable to add product to cart.");
    }
  };

  const handleDecrease = () => {
    if (!cartItem) return;

    if (cartItem.quantity <= 1) {
      removeFromCart(product.id);

      toast.success(`${product.name} removed from cart`);

      return;
    }

    updateQuantity(product.id, cartItem.quantity - 1);
  };

  const handleIncrease = () => {
    if (!cartItem) return;

    if (cartItem.quantity >= product.stock) {
      toast.error("Maximum available quantity reached.");
      return;
    }

    try {
      addToCart(product);
    } catch (err) {
      toast.error(err?.message || "Unable to update quantity.");
    }
  };

  if (error) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900">
        <div className="mx-auto max-w-4xl space-y-4">
          <Breadcrumb />

          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3">
            <p className="text-sm font-medium text-red-800">
              Couldn’t load this product
            </p>
            <p className="mt-0.5 text-xs text-red-700">{error}</p>
            <Link
              to="/shop"
              className="mt-2 inline-block text-xs font-medium text-red-800 underline underline-offset-2"
            >
              Back to shop
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-6">
        <div className="mx-auto max-w-4xl space-y-4">
          <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />

          <div className="grid animate-pulse overflow-hidden rounded-md border border-slate-200 bg-white md:grid-cols-[18rem_1fr]">
            <div className="aspect-square bg-slate-100" />

            <div className="space-y-3 p-5">
              <div className="h-5 w-2/3 rounded bg-slate-100" />
              <div className="h-4 w-1/4 rounded bg-slate-100" />
              <div className="h-16 rounded bg-slate-100" />
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900">
      <div className="mx-auto max-w-4xl space-y-4">
        <Breadcrumb name={product.name} />

        <article className="overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm">
          <div className="grid md:grid-cols-[18rem_1fr]">
            {/* Image */}
            <div className="border-b border-slate-200 bg-slate-50 md:border-b-0 md:border-r">
              {product.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="aspect-square w-full object-cover"
                />
              ) : (
                <div className="flex aspect-square items-center justify-center text-xs text-slate-400">
                  No image available
                </div>
              )}
            </div>

            {/* Details */}
            <div className="flex min-w-0 flex-col">
              <div className="flex-1 p-5">
                <div className="flex items-start justify-between gap-4">
                  <h1 className="text-lg font-semibold leading-6 text-slate-900">
                    {product.name}
                  </h1>

                  <p className="shrink-0 text-lg font-semibold tabular-nums text-slate-900">
                    ₹{Number(product.price).toFixed(2)}
                  </p>
                </div>

                {/* Meta */}
                <dl className="mt-4 grid grid-cols-[6rem_1fr] gap-y-2 border-t border-slate-100 pt-4 text-xs">
                  <dt className="text-slate-500">Category</dt>
                  <dd className="text-slate-900">
                    {product.category || "T-Shirt"}
                  </dd>

                  <dt className="text-slate-500">Availability</dt>
                  <dd>
                    <StockBadge stock={product.stock} />
                  </dd>

                  {product.rating != null && (
                    <>
                      <dt className="text-slate-500">Rating</dt>
                      <dd className="tabular-nums text-slate-900">
                        ★ {Number(product.rating).toFixed(1)}
                      </dd>
                    </>
                  )}
                </dl>

                {product.description && (
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <h2 className="text-xs font-medium text-slate-500">
                      Description
                    </h2>

                    <p className="mt-1.5 text-[13px] leading-5 text-slate-700">
                      {product.description}
                    </p>
                  </div>
                )}
              </div>

              {/* Cart bar */}
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
                {isOutOfStock ? (
                  <button
                    type="button"
                    disabled
                    className="h-9 rounded border border-slate-200 bg-slate-100 px-4 text-xs font-medium text-slate-400"
                  >
                    Out of stock
                  </button>
                ) : !isInCart ? (
                  <>
                    <label
                      htmlFor="quantity"
                      className="text-xs text-slate-500"
                    >
                      Qty
                    </label>

                    <input
                      id="quantity"
                      type="number"
                      min="1"
                      max={product.stock}
                      value={quantity}
                      onChange={handleQuantityChange}
                      className="h-9 w-16 rounded border border-slate-300 bg-white px-2 text-center text-xs tabular-nums outline-none transition-colors focus:border-slate-900"
                    />

                    <button
                      type="button"
                      onClick={handleAddToCart}
                      className="h-9 rounded border border-slate-900 bg-slate-900 px-4 text-xs font-medium text-white transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                    >
                      Add to cart
                    </button>
                  </>
                ) : (
                  <>
                    <span className="text-xs text-slate-500">In cart</span>

                    <div className="flex h-9 items-center rounded border border-slate-300 bg-white">
                      <button
                        type="button"
                        onClick={handleDecrease}
                        aria-label={`Decrease ${product.name} quantity`}
                        className="flex h-full w-9 items-center justify-center text-slate-600 transition-colors hover:bg-slate-100"
                      >
                        −
                      </button>

                      <span className="min-w-8 text-center text-xs font-medium tabular-nums text-slate-900">
                        {cartItem.quantity}
                      </span>

                      <button
                        type="button"
                        onClick={handleIncrease}
                        disabled={cartItem.quantity >= product.stock}
                        aria-label={`Increase ${product.name} quantity`}
                        className="flex h-full w-9 items-center justify-center text-slate-600 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
                      >
                        +
                      </button>
                    </div>

                    <Link
                      to="/cart"
                      className="flex h-9 items-center rounded border border-slate-900 bg-slate-900 px-4 text-xs font-medium text-white transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                    >
                      Go to cart
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </article>
      </div>
    </main>
  );
}
