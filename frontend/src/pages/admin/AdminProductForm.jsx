import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  createProduct,
  getProduct,
  updateProduct,
  uploadProductImage,
} from "../../api/product.api.js";

const INITIAL_FORM = {
  name: "",
  price: "",
  category: "",
  description: "",
  rating: "4.9",
  stock: "0",
  featured: false,
};

const INPUT_CLASS =
  "w-full rounded border border-gray-400 bg-white px-3 py-1.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 disabled:bg-gray-100";

const LABEL_CLASS = "mb-1 block text-sm font-medium text-gray-800";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

/* --------------------------------------------------
   Reusable panel
-------------------------------------------------- */

function Panel({ title, description, children }) {
  return (
    <section className="overflow-hidden rounded-md border border-gray-300 bg-white">
      <div className="border-b border-gray-200 bg-gray-50 px-4 py-2.5">
        <h2 className="text-sm font-semibold text-gray-900">{title}</h2>

        {description && (
          <p className="mt-0.5 text-xs text-gray-500">{description}</p>
        )}
      </div>

      <div className="space-y-3 p-4">{children}</div>
    </section>
  );
}

/* --------------------------------------------------
   Route wrapper

   Automatically resets component state when the
   product ID changes.
-------------------------------------------------- */

export default function AdminProductForm() {
  const { id } = useParams();

  return <ProductForm key={id ?? "new"} id={id} />;
}

/* --------------------------------------------------
   Product form
-------------------------------------------------- */

function ProductForm({ id }) {
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [form, setForm] = useState(INITIAL_FORM);

  const [image, setImage] = useState(null);
  const [existingImage, setExistingImage] = useState("");
  const [preview, setPreview] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(isEditing);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  const imageSource = preview || existingImage;
  const inStock = Number(form.stock) > 0;

  /* --------------------------------------------------
     Load existing product
  -------------------------------------------------- */

  useEffect(() => {
    if (!id) return;

    let cancelled = false;

    getProduct(id)
      .then((product) => {
        if (cancelled) return;

        setForm({
          name: product.name || "",
          price: product.price ?? "",
          category: product.category || "",
          description: product.description || "",
          rating: product.rating ?? "4.9",
          stock: product.stock ?? "0",
          featured: Boolean(product.featured),
        });

        setExistingImage(product.imageUrl || "");
      })
      .catch((err) => {
        if (cancelled) return;

        setLoadFailed(true);
        setError(err?.message || "Unable to load product.");
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  /* --------------------------------------------------
     Image URL cleanup

     No synchronous state updates inside the effect.
  -------------------------------------------------- */

  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  /* --------------------------------------------------
     Form input handler
  -------------------------------------------------- */

  function handleChange(event) {
    const { name, value, type, checked } = event.target;

    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));

    setError("");
  }

  /* --------------------------------------------------
     Image upload handler
  -------------------------------------------------- */

  function handleImageChange(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Please select a JPEG, PNG or WebP image.");
      event.target.value = "";
      return;
    }

    setImage(file);
    setPreview(URL.createObjectURL(file));
    setError("");

    event.target.value = "";
  }

  function handleRemoveImage() {
    setImage(null);
    setPreview("");
    setError("");
  }

  /* --------------------------------------------------
     Submit product
  -------------------------------------------------- */

  async function submit(event) {
    event.preventDefault();

    if (saving || loading || loadFailed) return;

    setError("");

    const name = form.name.trim();
    const price = Number(form.price);
    const stock = Number(form.stock);
    const rating = Number(form.rating);

    if (!name) {
      setError("Product name is required.");
      return;
    }

    if (form.price === "" || !Number.isFinite(price) || price < 0) {
      setError("Enter a valid product price.");
      return;
    }

    if (form.stock === "" || !Number.isInteger(stock) || stock < 0) {
      setError("Stock must be a non-negative integer.");
      return;
    }

    if (
      form.rating === "" ||
      !Number.isFinite(rating) ||
      rating < 0 ||
      rating > 5
    ) {
      setError("Rating must be between 0 and 5.");
      return;
    }

    const payload = {
      name,
      price,
      category: form.category.trim(),
      description: form.description.trim(),
      rating,
      stock,
      featured: form.featured,
    };

    try {
      setSaving(true);

      if (isEditing) {
        await updateProduct(id, payload);

        if (image) {
          await uploadProductImage(id, image);
        }
      } else {
        const data = new FormData();

        Object.entries(payload).forEach(([key, value]) => {
          data.append(key, String(value));
        });

        if (image) {
          data.append("image", image);
        }

        await createProduct(data);
      }

      navigate("/admin/products");
    } catch (err) {
      setError(err?.message || "Unable to save product.");
    } finally {
      setSaving(false);
    }
  }

  /* --------------------------------------------------
     Page UI
  -------------------------------------------------- */

  return (
    <main className="min-h-screen bg-[#f2f3f3] text-gray-900">
      <div className="mx-auto max-w-full px-4 py-4 sm:px-6">
        {/* Breadcrumb */}

        <nav
          aria-label="Breadcrumb"
          className="mb-3 flex flex-wrap items-center gap-2 text-xs"
        >
          <Link
            to="/admin"
            className="font-medium text-[#0073bb] hover:underline"
          >
            Admin
          </Link>

          <span className="text-gray-400">/</span>

          <Link
            to="/admin/products"
            className="font-medium text-[#0073bb] hover:underline"
          >
            Products
          </Link>

          <span className="text-gray-400">/</span>

          <span className="text-gray-600">
            {isEditing ? "Edit product" : "Create product"}
          </span>
        </nav>

        {/* Page header */}

        <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-gray-950">
              {isEditing ? "Edit product" : "Create product"}
            </h1>

            <p className="mt-1 text-xs text-gray-500">
              Configure product information, pricing and inventory.
            </p>
          </div>

          {isEditing && (
            <span className="rounded border border-gray-300 bg-white px-2.5 py-1 font-mono text-xs text-gray-600">
              ID: {id}
            </span>
          )}
        </header>

        {/* Error alert */}

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded border border-red-300 bg-red-50 px-3 py-2.5 text-sm text-red-700"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v6m0 3h.01" />
            </svg>

            <div>
              <span className="font-semibold">Error: </span>
              {error}
            </div>
          </div>
        )}

        {/* Loading skeleton */}

        {loading ? (
          <div
            role="status"
            aria-label="Loading product"
            className="grid animate-pulse gap-4 lg:grid-cols-3"
          >
            <div className="space-y-4 lg:col-span-2">
              <div className="rounded-md border border-gray-300 bg-white p-4">
                <div className="mb-5 h-4 w-32 rounded bg-gray-200" />

                <div className="space-y-4">
                  <div className="h-8 rounded bg-gray-100" />

                  <div className="grid grid-cols-2 gap-3">
                    <div className="h-8 rounded bg-gray-100" />
                    <div className="h-8 rounded bg-gray-100" />
                  </div>

                  <div className="h-24 rounded bg-gray-100" />
                </div>
              </div>

              <div className="h-32 rounded-md border border-gray-300 bg-white" />
            </div>

            <div className="space-y-4">
              <div className="h-64 rounded-md border border-gray-300 bg-white" />
              <div className="h-24 rounded-md border border-gray-300 bg-white" />
            </div>
          </div>
        ) : (
          <form onSubmit={submit}>
            <fieldset disabled={saving || loadFailed} className="min-w-0">
              <div className="grid items-start gap-4 lg:grid-cols-3">
                {/* ======================================
                    LEFT COLUMN
                ====================================== */}

                <div className="space-y-4 lg:col-span-2">
                  {/* Product details */}

                  <Panel
                    title="Product details"
                    description="Basic information displayed in your store."
                  >
                    {/* Product name */}

                    <div>
                      <label htmlFor="name" className={LABEL_CLASS}>
                        Product name
                        <span className="ml-1 text-red-600">*</span>
                      </label>

                      <input
                        id="name"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        placeholder="Classic Black T-Shirt"
                        required
                        className={INPUT_CLASS}
                      />
                    </div>

                    {/* Category and rating */}

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="category" className={LABEL_CLASS}>
                          Category
                        </label>

                        <input
                          id="category"
                          name="category"
                          value={form.category}
                          onChange={handleChange}
                          placeholder="Graphic T-Shirt"
                          className={INPUT_CLASS}
                        />
                      </div>

                      <div>
                        <label htmlFor="rating" className={LABEL_CLASS}>
                          Rating
                        </label>

                        <input
                          id="rating"
                          name="rating"
                          type="number"
                          min="0"
                          max="5"
                          step="0.1"
                          value={form.rating}
                          onChange={handleChange}
                          required
                          className={INPUT_CLASS}
                        />

                        <p className="mt-1 text-[11px] text-gray-500">
                          Value between 0 and 5.
                        </p>
                      </div>
                    </div>

                    {/* Description */}

                    <div>
                      <label htmlFor="description" className={LABEL_CLASS}>
                        Description
                        <span className="ml-2 text-xs font-normal text-gray-400">
                          Optional
                        </span>
                      </label>

                      <textarea
                        id="description"
                        name="description"
                        rows={4}
                        value={form.description}
                        onChange={handleChange}
                        placeholder="Enter product description..."
                        className={`${INPUT_CLASS} resize-y`}
                      />
                    </div>
                  </Panel>

                  {/* Pricing and inventory */}

                  <Panel
                    title="Pricing and inventory"
                    description="Manage product pricing and available quantity."
                  >
                    <div className="grid gap-3 sm:grid-cols-2">
                      {/* Price */}

                      <div>
                        <label htmlFor="price" className={LABEL_CLASS}>
                          Price (INR)
                          <span className="ml-1 text-red-600">*</span>
                        </label>

                        <div className="flex overflow-hidden rounded border border-gray-400 bg-white focus-within:border-blue-600 focus-within:ring-1 focus-within:ring-blue-600">
                          <span className="flex items-center border-r border-gray-300 bg-gray-50 px-3 text-sm text-gray-600">
                            ₹
                          </span>

                          <input
                            id="price"
                            name="price"
                            type="number"
                            min="0"
                            step="0.01"
                            value={form.price}
                            onChange={handleChange}
                            placeholder="499.00"
                            required
                            className="min-w-0 flex-1 bg-white px-3 py-1.5 text-sm outline-none disabled:bg-gray-100"
                          />
                        </div>
                      </div>

                      {/* Stock */}

                      <div>
                        <label htmlFor="stock" className={LABEL_CLASS}>
                          Available stock
                        </label>

                        <input
                          id="stock"
                          name="stock"
                          type="number"
                          min="0"
                          step="1"
                          value={form.stock}
                          onChange={handleChange}
                          required
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>

                    {/* Inventory information */}

                    <div className="flex items-center gap-2 rounded border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      >
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 11v6m0-10h.01" />
                      </svg>
                      Products with zero stock are marked as out of stock.
                    </div>
                  </Panel>
                </div>

                {/* ======================================
                    RIGHT COLUMN
                ====================================== */}

                <aside className="space-y-4">
                  {/* Product image */}

                  <Panel title="Product image">
                    <div className="flex h-44 items-center justify-center overflow-hidden rounded border border-dashed border-gray-300 bg-gray-50">
                      {imageSource ? (
                        <img
                          src={imageSource}
                          alt="Product preview"
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <div className="text-center text-gray-400">
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.3"
                            className="mx-auto mb-2 h-9 w-9"
                            aria-hidden="true"
                          >
                            <rect x="3" y="3" width="18" height="18" rx="2" />

                            <circle cx="8.5" cy="8.5" r="1.5" />

                            <path d="m21 15-5-5L5 21" />
                          </svg>

                          <p className="text-xs">No image selected</p>
                        </div>
                      )}
                    </div>

                    {/* Hidden file input */}

                    <input
                      id="image"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageChange}
                      className="peer sr-only"
                    />

                    {/* Upload button */}

                    <label
                      htmlFor="image"
                      className={`flex items-center justify-center gap-2 rounded border border-[#0073bb] px-3 py-1.5 text-sm font-semibold text-[#0073bb] transition peer-focus-visible:ring-2 peer-focus-visible:ring-blue-600 ${
                        saving || loadFailed
                          ? "cursor-not-allowed opacity-50"
                          : "cursor-pointer hover:bg-blue-50"
                      }`}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        className="h-4 w-4"
                        aria-hidden="true"
                      >
                        <path d="M12 16V3m-5 5 5-5 5 5M4 16v4h16v-4" />
                      </svg>

                      {imageSource ? "Change image" : "Choose image"}
                    </label>

                    {/* Selected image */}

                    {image && (
                      <div className="flex items-center justify-between gap-2 rounded bg-gray-50 px-2 py-1.5">
                        <p
                          title={image.name}
                          className="min-w-0 truncate text-xs text-gray-600"
                        >
                          {image.name}
                        </p>

                        <button
                          type="button"
                          onClick={handleRemoveImage}
                          className="shrink-0 text-xs font-medium text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    )}

                    <p className="text-[11px] text-gray-500">
                      Supported formats: JPEG, PNG, WebP.
                    </p>
                  </Panel>

                  {/* Visibility */}

                  <Panel title="Visibility">
                    <label className="flex cursor-pointer items-start gap-2.5">
                      <input
                        type="checkbox"
                        name="featured"
                        checked={form.featured}
                        onChange={handleChange}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#0073bb]"
                      />

                      <span>
                        <span className="block text-sm font-medium text-gray-900">
                          Featured product
                        </span>

                        <span className="mt-0.5 block text-xs leading-relaxed text-gray-500">
                          Highlight this product in featured sections of your
                          store.
                        </span>
                      </span>
                    </label>
                  </Panel>

                  {/* Inventory status */}

                  <Panel title="Inventory status">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-gray-600">
                        Availability
                      </span>

                      <span
                        className={`flex items-center gap-1.5 text-xs font-semibold ${
                          inStock ? "text-green-700" : "text-red-600"
                        }`}
                      >
                        <span className="h-2 w-2 rounded-full bg-current" />

                        {inStock ? "In stock" : "Out of stock"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-t border-gray-100 pt-2">
                      <span className="text-xs text-gray-600">
                        Available units
                      </span>

                      <span className="text-xs font-semibold tabular-nums">
                        {form.stock || "0"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-t border-gray-100 pt-2">
                      <span className="text-xs text-gray-600">Featured</span>

                      <span className="text-xs font-medium text-gray-700">
                        {form.featured ? "Enabled" : "Disabled"}
                      </span>
                    </div>
                  </Panel>
                </aside>
              </div>
            </fieldset>

            {/* ======================================
                FOOTER ACTIONS
            ====================================== */}

            <footer className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-300 py-3">
              <p className="text-xs text-gray-500">
                <span className="text-red-600">*</span> Required fields
              </p>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => navigate("/admin/products")}
                  className="rounded px-4 py-1.5 text-sm font-semibold text-[#0073bb] transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || loadFailed}
                  className="flex items-center justify-center gap-2 rounded border border-[#ec8b00] bg-[#ff9900] px-5 py-1.5 text-sm font-semibold text-gray-950 transition hover:bg-[#ec8b00] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving && (
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-gray-900/30 border-t-gray-900" />
                  )}

                  {saving
                    ? "Saving..."
                    : isEditing
                      ? "Save changes"
                      : "Create product"}
                </button>
              </div>
            </footer>
          </form>
        )}
      </div>
    </main>
  );
}
