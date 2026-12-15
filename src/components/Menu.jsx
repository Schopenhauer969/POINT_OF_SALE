import React, { useState } from "react";
import { Plus, Pencil, Trash2, X, Check } from "lucide-react";
import { useAppData } from "../context/AppDataContext";

const EMPTY_ITEM_FORM = {
  name: "",
  image: "",
  category: "",
  price: "",
  available: true,
};

export default function Menu() {
  const {
    categories,
    menuItems,
    addCategory,
    deleteCategory,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    toggleAvailability,
    parsePrice,
  } = useAppData();

  // ---- Item add/edit modal state ----
  const [itemForm, setItemForm] = useState(EMPTY_ITEM_FORM);
  const [editingItemId, setEditingItemId] = useState(null);
  const [showItemForm, setShowItemForm] = useState(false);
  const [itemFormError, setItemFormError] = useState("");

  // ---- New category input state ----
  const [newCategoryLabel, setNewCategoryLabel] = useState("");
  const [categoryError, setCategoryError] = useState("");

  // =========================================================================
  // GROUP BY CATEGORY (NEWEST ITEM PLACED AT THE BOTTOM OF ITS CATEGORY)
  // =========================================================================
  const sortedMenuItems = [...menuItems].sort((a, b) => {
    const catIndexA = categories.findIndex((c) => c.id === a.category);
    const catIndexB = categories.findIndex((c) => c.id === b.category);

    const orderA = catIndexA === -1 ? 999 : catIndexA;
    const orderB = catIndexB === -1 ? 999 : catIndexB;

    // Group items by category order.
    // If they share the same category, preserve insertion order so new items go to the lower position.
    return orderA - orderB;
  });

  // =========================================================================
  // ITEM FORM HANDLERS
  // =========================================================================
  const openAddItemForm = () => {
    setEditingItemId(null);
    setItemForm({
      ...EMPTY_ITEM_FORM,
      category: categories[0]?.id || "",
    });
    setItemFormError("");
    setShowItemForm(true);
  };

  const openEditItemForm = (item) => {
    setEditingItemId(item.id);
    setItemForm({
      name: item.name,
      image: item.image,
      category: item.category,
      price: String(parsePrice(item.price)),
      available: item.available,
    });
    setItemFormError("");
    setShowItemForm(true);
  };

  const closeItemForm = () => {
    setShowItemForm(false);
    setEditingItemId(null);
    setItemForm(EMPTY_ITEM_FORM);
    setItemFormError("");
  };

  const handleItemFormSubmit = (e) => {
    e.preventDefault();

    if (!itemForm.name.trim()) {
      setItemFormError("Item name is required.");
      return;
    }
    if (!itemForm.category) {
      setItemFormError("Please choose a category.");
      return;
    }
    const priceNum = Number(itemForm.price);
    if (Number.isNaN(priceNum) || priceNum < 0) {
      setItemFormError("Price must be a valid non-negative number.");
      return;
    }

    if (editingItemId) {
      updateMenuItem(editingItemId, {
        name: itemForm.name,
        image: itemForm.image,
        category: itemForm.category,
        price: priceNum,
        available: itemForm.available,
      });
    } else {
      addMenuItem({
        name: itemForm.name,
        image: itemForm.image,
        category: itemForm.category,
        price: priceNum,
        available: itemForm.available,
      });
    }

    closeItemForm();
  };

  const handleDeleteItem = (item) => {
    if (window.confirm(`Delete "${item.name}" from the menu?`)) {
      deleteMenuItem(item.id);
    }
  };

  // =========================================================================
  // CATEGORY HANDLERS
  // =========================================================================
  const handleAddCategory = (e) => {
    e.preventDefault();
    const result = addCategory(newCategoryLabel);
    if (!result.ok) {
      setCategoryError(result.error);
      return;
    }
    setNewCategoryLabel("");
    setCategoryError("");
  };

  const handleDeleteCategory = (cat) => {
    const result = deleteCategory(cat.id);
    if (!result.ok) {
      window.alert(result.error);
    }
  };

  const categoryLabel = (id) =>
    categories.find((c) => c.id === id)?.label || id;

  // =========================================================================
  // RENDER
  // =========================================================================
  return (
    <div className="w-full h-full bg-yellow-200 p-4 sm:p-6 overflow-y-auto overflow-x-hidden scrollbar-none">
      {/* Page Title & Description */}
      <h1 className="text-2xl font-semibold text-gray-800 mb-1">Menu Items</h1>
      <p className="text-gray-500 text-sm pt-2 pb-3">
        Add, update, or delete menu items, categories, pricing, and
        availability. Changes here show up immediately on the Point of Sale
        screen.
      </p>

      {/* Category Manager Container */}
      <div className="bg-white rounded-xl p-3 shadow-sm border border-gray-100 mb-6 flex flex-col gap-4">
        {/* Header Section */}
        <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
          <h2 className="font-semibold text-gray-800 text-base">
            Categories ({categories.length})
          </h2>
          <form
            onSubmit={handleAddCategory}
            className="flex items-start gap-2 w-full sm:w-auto"
          >
            <div className="flex-1 max-w-xs flex flex-col gap-1">
              <input
                type="text"
                value={newCategoryLabel}
                onChange={(e) => setNewCategoryLabel(e.target.value)}
                placeholder="Enter category name..."
                className={`w-full bg-gray-50 border ${
                  categoryError
                    ? "border-rose-400 focus:ring-rose-200"
                    : "border-blue-500 focus:border-blue-500 focus:ring-blue-100"
                } rounded-lg px-3.5 py-2 text-xs text-gray-800 outline-none focus:ring-2 focus:bg-white transition-all`}
              />
              {categoryError && (
                <span className="text-xs text-rose-500 pl-0.5">
                  {categoryError}
                </span>
              )}
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-medium px-4 py-2 rounded-lg transition-all shadow-xs cursor-pointer border-none shrink-0"
            >
              <Plus size={14} /> Add Category
            </button>
          </form>
        </div>

        {/* Category List (1-Line Horizontal Scroll) */}
        <div className="flex flex-nowrap gap-2 overflow-x-auto pb-2 items-center scrollbar-none">
          {categories.length === 0 ? (
            <span className="text-xs text-gray-400 italic py-1">
              No categories created yet.
            </span>
          ) : (
            categories.map((cat) => (
              <span
                key={cat.id}
                className="inline-flex items-center gap-1.5 bg-green-300 border-gray-200 rounded-lg px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors shrink-0 whitespace-nowrap"
              >
                {cat.label}
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        `Are you sure you want to delete the "${cat.label}" category?`,
                      )
                    ) {
                      handleDeleteCategory(cat);
                    }
                  }}
                  className="text-gray-400 hover:text-rose-500 transition-colors p-0.5 rounded hover:bg-gray-200/60 cursor-pointer border-none bg-transparent flex items-center justify-center"
                  title="Delete category"
                >
                  <X size={13} className="text-black" />
                </button>
              </span>
            ))
          )}
        </div>
      </div>

      {/* Items */}
      <div className="pt-3">
        {/* Inline Heading + Add Item Button */}
        <div className="flex justify-between items-center pb-3">
          <h2 className="font-semibold text-gray-800 text-lg">
            Items ({sortedMenuItems.length})
          </h2>
          <button
            onClick={openAddItemForm}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium px-3.5 py-1.5 rounded-lg border-none cursor-pointer transition-all shadow-xs"
          >
            <Plus size={16} /> Add Item
          </button>
        </div>

        {sortedMenuItems.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center text-gray-500 shadow-sm">
            No menu items yet. Click "Add Item" to create one.
          </div>
        ) : (
          <>
            {/* MOBILE: one card per item (below md) */}
            <div className="md:hidden flex flex-col gap-2">
              {sortedMenuItems.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-3 bg-white p-3 rounded-xl shadow-sm"
                >
                  <img
                    src={item.image || null}
                    alt={item.name}
                    className="w-16 h-16 rounded-lg object-cover bg-gray-100 shrink-0"
                  />

                  <div className="flex-1 min-w-0 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-medium text-sm text-gray-800 break-words">
                          {item.name}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {categoryLabel(item.category)}
                        </p>
                      </div>

                      <span className="font-semibold text-sm text-gray-800 shrink-0">
                        ${parsePrice(item.price).toFixed(2)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        onClick={() => toggleAvailability(item.id)}
                        className={`flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-full border-none cursor-pointer ${
                          item.available
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-gray-200 text-gray-600"
                        }`}
                      >
                        {item.available ? <Check size={12} /> : <X size={12} />}
                        {item.available ? "Available" : "Unavailable"}
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEditItemForm(item)}
                          className="p-2 rounded-lg text-blue-600 hover:bg-blue-50 bg-transparent border-none cursor-pointer"
                          title="Edit item"
                          aria-label={`Edit ${item.name}`}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => handleDeleteItem(item)}
                          className="p-2 rounded-lg text-rose-500 hover:bg-rose-50 bg-transparent border-none cursor-pointer"
                          title="Delete item"
                          aria-label={`Delete ${item.name}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* DESKTOP / TABLET: table layout (md and up) */}
            <div className="hidden md:block overflow-x-auto">
              <div className="flex flex-col gap-1 min-w-175">
                {/* Grid Header Columns Container */}
                <div className="bg-white rounded-xl p-3 shadow-sm border border-gray-100">
                  <div className="grid grid-cols-[64px_1fr_1fr_100px_120px_80px] gap-4 text-sm font-semibold text-black">
                    <div>Image</div>
                    <div>Name</div>
                    <div>Category</div>
                    <div>Price</div>
                    <div>Available</div>
                    <div className="text-right">Actions</div>
                  </div>
                </div>

                {/* Individual Item Cards */}
                {sortedMenuItems.map((item) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-[64px_1fr_1fr_100px_120px_80px] gap-4 items-center bg-white p-3 pt-1 pb-1 rounded-xl shadow-sm text-sm"
                  >
                    <div>
                      <img
                        src={item.image || null}
                        alt={item.name}
                        className="w-12 h-12 rounded-lg object-cover bg-gray-100"
                      />
                    </div>
                    <div className="font-medium text-gray-800">{item.name}</div>
                    <div className="text-gray-600">
                      {categoryLabel(item.category)}
                    </div>
                    <div className="font-medium text-gray-800">
                      ${parsePrice(item.price).toFixed(2)}
                    </div>
                    <div>
                      <button
                        onClick={() => toggleAvailability(item.id)}
                        className={`flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full border-none cursor-pointer ${
                          item.available
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-gray-200 text-gray-600"
                        }`}
                      >
                        {item.available ? <Check size={12} /> : <X size={12} />}
                        {item.available ? "Available" : "Unavailable"}
                      </button>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => openEditItemForm(item)}
                        className="text-blue-600 hover:text-blue-800 bg-transparent border-none cursor-pointer"
                        title="Edit item"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteItem(item)}
                        className="text-rose-500 hover:text-rose-700 bg-transparent border-none cursor-pointer"
                        title="Delete item"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Add/Edit Item Modal Overlay */}
      {showItemForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleItemFormSubmit}
            className="bg-white rounded-xl p-6 w-full max-w-md max-h-full overflow-y-auto flex flex-col gap-3 shadow-lg"
          >
            <div className="flex justify-between items-center mb-1">
              <h3 className="font-semibold text-lg text-gray-800">
                {editingItemId ? "Edit Item" : "Add Item"}
              </h3>
              <button
                type="button"
                onClick={closeItemForm}
                className="text-gray-400 hover:text-gray-700 bg-transparent border-none cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <label className="text-sm text-gray-600 flex flex-col gap-1">
              Name
              <input
                type="text"
                value={itemForm.name}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, name: e.target.value }))
                }
                className="border border-gray-300 rounded px-3 py-2 text-sm outline-none focus:border-blue-400"
              />
            </label>

            <label className="text-sm text-gray-600 flex flex-col gap-1">
              Image URL
              <input
                type="text"
                value={itemForm.image}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, image: e.target.value }))
                }
                className="border border-gray-300 rounded px-3 py-2 text-sm outline-none focus:border-blue-400"
              />
            </label>

            <label className="text-sm text-gray-600 flex flex-col gap-1">
              Category
              <select
                value={itemForm.category}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, category: e.target.value }))
                }
                className="border border-gray-300 rounded px-3 py-2 text-sm outline-none focus:border-blue-400"
              >
                <option value="" disabled>
                  Select a category
                </option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm text-gray-600 flex flex-col gap-1">
              Price
              <input
                type="number"
                step="0.01"
                min="0"
                value={itemForm.price}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, price: e.target.value }))
                }
                className="border border-gray-300 rounded px-3 py-2 text-sm outline-none focus:border-blue-400"
              />
            </label>

            <label className="flex items-center gap-2 text-sm text-gray-600">
              <input
                type="checkbox"
                checked={itemForm.available}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, available: e.target.checked }))
                }
              />
              Available for sale
            </label>

            {itemFormError && (
              <span className="text-sm text-rose-600">{itemFormError}</span>
            )}

            <div className="flex justify-end gap-2 mt-2">
              <button
                type="button"
                onClick={closeItemForm}
                className="px-4 py-2 rounded text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 border-none cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 border-none cursor-pointer"
              >
                {editingItemId ? "Save Changes" : "Add Item"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
