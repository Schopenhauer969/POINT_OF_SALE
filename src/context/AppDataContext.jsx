import React, { createContext, useContext, useEffect, useState } from "react";

const STORAGE_KEYS = {
  CATEGORIES: "pos_categories_v1",
  MENU_ITEMS: "pos_menu_items_v1",
  ORDERS: "pos_orders_v1",
};

function loadFromStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch (err) {
    console.warn(`AppDataContext: failed to load "${key}" from storage`, err);
    return fallback;
  }
}

function saveToStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`AppDataContext: failed to save "${key}" to storage`, err);
  }
}

function generateId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function formatPrice(value) {
  const num = Number(value);
  return `$${(Number.isFinite(num) ? num : 0).toFixed(2)}`;
}

function parsePrice(priceString) {
  return parseFloat(String(priceString).replace("$", "")) || 0;
}

const DEFAULT_CATEGORIES = [
  { id: "appetizers", label: "Appertizers" },
  { id: "main course", label: "Main Course" },
  { id: "noodles & rice", label: "Noodle & Rice" },
  { id: "soups", label: "Soups" },
  { id: "vegetarian", label: "Vegetarian" },
  { id: "seafood", label: "SeaFood" },
  { id: "desserts", label: "Desserts" },
  { id: "drinks", label: "Drinks" },
];

const DEFAULT_MENU_ITEMS = [
  {
    id: 1,
    name: "Pigs in a Blanket",
    image:
      "https://cdn.apartmenttherapy.info/image/upload/f_auto,q_auto:low,c_fill,g_auto,w_1460,h_1460/k%2FPhoto%2FRecipes%2F2024-10-pigs-in-a-blanket%2Fpigs-in-a-blanket-173",
    category: "appetizers",
    price: "$5.00",
    available: true,
  },
  {
    id: 2,
    name: "Grape Jelly Meatballs",
    image:
      "https://cdn.apartmenttherapy.info/image/upload/f_auto,q_auto:low,c_fill,g_auto,w_1460,h_1460/k%2FPhoto%2FRecipes%2F2024-10-grape-jelly-meatballs%2Fgrape-jelly-meatballs-071",
    category: "appetizers",
    price: "$12.00",
    available: true,
  },
  {
    id: 3,
    name: "Crab Rangoon",
    image:
      "https://cdn.apartmenttherapy.info/image/upload/f_auto,q_auto:low,c_fill,g_auto,w_1460,h_1460/k%2FPhoto%2FRecipes%2F2024-1-crab-rangoon%2Fcrab-rangoon-084",
    category: "appetizers",
    price: "$4.50",
    available: true,
  },
  {
    id: 4,
    name: "Loaded Potato Skins",
    image:
      "https://cdn.apartmenttherapy.info/image/upload/f_auto,q_auto:low,c_fill,g_auto,w_1460,h_1460/tk%2Fphoto%2F2025%2F05-2025%2F2025-05-potato-skins%2FPotato-Skins-0130",
    category: "appetizers",
    price: "$6.00",
    available: true,
  },
  {
    id: 5,
    name: "Bacon-Wrapped",
    image:
      "https://cdn.apartmenttherapy.info/image/upload/f_auto,q_auto:low,c_fill,g_auto,w_1460,h_1460/k%2FPhoto%2FRecipes%2F2023-09-bacon-wrapped-dates%2Fbacon-wrapped-stuffed-dates-552_1",
    category: "appetizers",
    price: "$5.00",
    available: true,
  },
  {
    id: 6,
    name: "Cocktail Meatballs",
    image:
      "https://cdn.apartmenttherapy.info/image/upload/f_auto,q_auto:low,c_fill,g_auto,w_1460,h_1460/k%2FPhoto%2FRecipes%2F2023-12-sweet-chili-party-meatballs%2Fsweet-chili-party-meatballs-669-horizontal",
    category: "appetizers",
    price: "$12.00",
    available: true,
  },
  {
    id: 7,
    name: "Homemade Chex Mix",
    image:
      "https://cdn.apartmenttherapy.info/image/upload/f_auto,q_auto:low,c_fill,g_auto,w_1460,h_1460/k%2FPhoto%2FRecipes%2F2020-05-Chex-Mix%2FHT-Chex-Mix465_2747e7_landscape",
    category: "appetizers",
    price: "$4.50",
    available: true,
  },
  {
    id: 8,
    name: "Hamcheese Sliders",
    image:
      "https://cdn.apartmenttherapy.info/image/upload/f_auto,q_auto:low,c_fill,g_auto,w_1460,h_1460/k%2FPhoto%2FRecipes%2F2021-11-ham-cheese-sliders%2Fham-cheese-sliders",
    category: "appetizers",
    price: "$6.00",
    available: true,
  },
  {
    id: 9,
    name: "Chicken Fillet ",
    image:
      "https://i.pinimg.com/736x/0c/78/fb/0c78fb73b15f729b73cc19570e3bd94f.jpg",
    category: "main course",
    price: "$5.00",
    available: true,
  },
  {
    id: 10,
    name: "Creamy Steak Pasta",
    image:
      "https://i.pinimg.com/736x/e8/8a/9e/e88a9e5022df7f4cdd58aea47c72873d.jpg",
    category: "main course",
    price: "$12.00",
    available: true,
  },
  {
    id: 11,
    name: "Chicken Supreme",
    image:
      "https://i.pinimg.com/1200x/6d/f2/3e/6df23e9bf7c8b0d395aa29f25141086f.jpg",
    category: "main course",
    price: "$4.50",
    available: true,
  },
  {
    id: 12,
    name: "Strawberry Jalapeño",
    image:
      "https://hips.hearstapps.com/hmg-prod/images/delish-230313-15-strawberry-jalapeno-chicken-1230-eb-secondary-6425c9dbb78c3.jpg?crop=1xw:1xh;center,top",
    category: "main course",
    price: "$6.00",
    available: true,
  },
  {
    id: 13,
    name: "Sheet-Pan Tacos",
    image:
      "https://hips.hearstapps.com/hmg-prod/images/summer-squash-sheet-pan-tacos-lead-66020251a770b.jpg?crop=1xw:1xh;center,top",
    category: "main course",
    price: "$5.00",
    available: true,
  },
  {
    id: 14,
    name: "Japanese Curry",
    image:
      "https://i.pinimg.com/1200x/45/e6/8f/45e68fa960214b06f2aab33a25ba8ca4.jpg",
    category: "main course",
    price: "$12.00",
    available: true,
  },
  {
    id: 15,
    name: "Chicken Green Sauce",
    image:
      "https://hips.hearstapps.com/hmg-prod/images/peruvian-chicken-lead-6579db1da702a.jpg?crop=1xw:1xh;center,top",
    category: "main course",
    price: "$4.50",
    available: true,
  },
  {
    id: 16,
    name: "Creamy Tomato Pasta ",
    image:
      "https://hips.hearstapps.com/hmg-prod/images/creamy-pasta-burrata-1656098629.jpeg?crop=0.600xw:0.885xh;0.197xw,0.0526xh",
    category: "main course",
    price: "$6.00",
    available: true,
  },
];

const AppDataContext = createContext(null);

export function AppDataProvider({ children }) {
  const [categories, setCategories] = useState(() =>
    loadFromStorage(STORAGE_KEYS.CATEGORIES, DEFAULT_CATEGORIES),
  );
  const [menuItems, setMenuItems] = useState(() =>
    loadFromStorage(STORAGE_KEYS.MENU_ITEMS, DEFAULT_MENU_ITEMS),
  );
  const [orders, setOrders] = useState(() =>
    loadFromStorage(STORAGE_KEYS.ORDERS, []),
  );

  useEffect(
    () => saveToStorage(STORAGE_KEYS.CATEGORIES, categories),
    [categories],
  );
  useEffect(
    () => saveToStorage(STORAGE_KEYS.MENU_ITEMS, menuItems),
    [menuItems],
  );
  useEffect(() => saveToStorage(STORAGE_KEYS.ORDERS, orders), [orders]);

  const addCategory = (label) => {
    const trimmed = label.trim();
    if (!trimmed) return { ok: false, error: "Category name is required." };
    const id = trimmed.toLowerCase();
    if (categories.some((c) => c.id === id)) {
      return { ok: false, error: "That category already exists." };
    }
    setCategories((prev) => [...prev, { id, label: trimmed }]);
    return { ok: true };
  };

  const deleteCategory = (id) => {
    const inUse = menuItems.some((item) => item.category === id);
    if (inUse) {
      return {
        ok: false,
        error: "Can't delete a category that still has menu items in it.",
      };
    }
    setCategories((prev) => prev.filter((c) => c.id !== id));
    return { ok: true };
  };

  const addMenuItem = (item) => {
    const newItem = {
      id: generateId("item"),
      name: item.name.trim(),
      image: item.image.trim(),
      category: item.category,
      price: formatPrice(item.price),
      available: item.available ?? true,
    };
    setMenuItems((prev) => [...prev, newItem]);
    return { ok: true, item: newItem };
  };

  const updateMenuItem = (id, updates) => {
    setMenuItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              ...updates,
              price:
                updates.price !== undefined
                  ? formatPrice(updates.price)
                  : item.price,
            }
          : item,
      ),
    );
    return { ok: true };
  };

  const deleteMenuItem = (id) => {
    setMenuItems((prev) => prev.filter((item) => item.id !== id));
  };

  const toggleAvailability = (id) => {
    setMenuItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, available: !item.available } : item,
      ),
    );
  };

  // Dedicated update helper for direct order mutation (e.g. status changes)
  const updateOrder = (updatedOrder) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === updatedOrder.id
          ? { ...order, ...updatedOrder, updatedAt: new Date().toISOString() }
          : order,
      ),
    );
  };

  const saveOrder = (orderData) => {
    const nowIso = new Date().toISOString();

    if (orderData.id) {
      let didUpdate = false;
      setOrders((prev) => {
        const idx = prev.findIndex((o) => o.id === orderData.id);
        if (idx === -1) return prev;
        didUpdate = true;
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          ...orderData,
          updatedAt: nowIso,
        };
        return updated;
      });
      if (didUpdate) return { ok: true, id: orderData.id, isNew: false };
    }

    const newId = generateId("order");
    const newOrder = {
      ...orderData,
      id: newId,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setOrders((prev) => [...prev, newOrder]);
    return { ok: true, id: newId, isNew: true };
  };

  const deleteOrder = (id) => {
    setOrders((prev) => prev.filter((o) => o.id !== id));
  };

  const getOrder = (id) => orders.find((o) => o.id === id) || null;

  const value = {
    categories,
    menuItems,
    orders,
    addCategory,
    deleteCategory,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    toggleAvailability,
    saveOrder,
    updateOrder, // <--- Added here
    deleteOrder,
    getOrder,
    parsePrice,
  };

  return (
    <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
  );
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error("useAppData must be used inside an <AppDataProvider>.");
  }
  return ctx;
}
