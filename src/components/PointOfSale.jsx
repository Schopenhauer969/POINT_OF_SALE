import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Search,
  Trash2,
  CreditCard,
  X,
  Plus,
  Minus,
  ShoppingBag,
  Utensils,
  ShoppingCart,
  Banknote,
  WalletCards,
  ChevronDown,
} from "lucide-react";
import Sound from "../assets/casino.wav";
import { useAppData } from "../context/AppDataContext";

const playPopSound = () => {
  try {
    const soundClone = new Audio(Sound);
    soundClone.volume = 0.03;
    soundClone.play().catch(() => {});
  } catch {
    // Ignore audio errors
  }
};

const formatName = (name) => {
  if (!name) return "";
  return name.length > 20 ? name.slice(0, 18) + "..." : name;
};

/*
 * Get the order's display/record number.
 *
 * Same hashing rule as Orders.jsx: a stable 5-digit number
 * derived from the order's own id, so the number shown here
 * while editing always matches the number shown in the
 * Orders list for that same record.
 */
const hashToFiveDigits = (value) => {
  const str = String(value);

  let hash = 0;

  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }

  return String(10000 + (hash % 90000));
};

const getOrderReference = (order) => {
  if (order?.orderReference) return String(order.orderReference);
  if (order?.referenceId) return String(order.referenceId);
  if (order?.id) return hashToFiveDigits(order.id);
  return "";
};

/*
 * IMPORTANT:
 *
 * These values intentionally match the Orders page:
 *
 * Dine In    -> "stay"
 * Take Away  -> "take away"
 */
const ORDER_TYPES = {
  DINE_IN: "stay",
  TAKE_AWAY: "take away",
};

export default function PointOfSale() {
  const location = useLocation();
  const navigate = useNavigate();

  const {
    categories: menuCategories = [],
    menuItems = [],
    saveOrder,
    getOrder,
  } = useAppData();

  const categories = [{ id: "all", label: "All" }, ...menuCategories];

  /*
   * Get the order being edited.
   */
  const editOrderOnEntry = location.state?.editOrderId
    ? getOrder(location.state.editOrderId)
    : null;

  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [quantities, setQuantities] = useState({});

  const [cart, setCart] = useState(() => {
    return editOrderOnEntry?.items || [];
  });

  const [discountPercent, setDiscountPercent] = useState(() => {
    return editOrderOnEntry?.discountPercent ?? 0;
  });

  const [editingOrderId, setEditingOrderId] = useState(() => {
    return editOrderOnEntry?.id || null;
  });

  /*
   * Existing order type is kept when editing.
   *
   * Old values such as "dine-in" and "take-away" are
   * also converted to the values expected by Orders.jsx.
   */
  const [orderType, setOrderType] = useState(() => {
    const existingType = editOrderOnEntry?.orderType;

    if (existingType === "dine-in" || existingType === "stay") {
      return ORDER_TYPES.DINE_IN;
    }

    if (existingType === "take-away" || existingType === "take away") {
      return ORDER_TYPES.TAKE_AWAY;
    }

    return "";
  });

  /*
   * Existing payment method is kept when editing.
   */

  /*
   * Payment amount.
   *
   * For an existing order, use the saved payment amount.
   * Otherwise it will be filled with the current total
   * when the payment modal opens.
   */
  const [paymentAmount, setPaymentAmount] = useState(() => {
    return editOrderOnEntry?.paymentAmount ?? "";
  });

  /*
   * Controls the order/payment popup.
   */
  const [showOrderTypeModal, setShowOrderTypeModal] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [modalQuantity, setModalQuantity] = useState(1);

  // ============================================================
  // JUMP TO PAYMENT (mobile / tablet)
  // ============================================================

  /*
   * On phones and tablets the Payment Summary sits far below the
   * menu. The floating "Go to payment" button scrolls straight to it,
   * and hides itself once the Payment Summary is on screen.
   */
  const paymentRef = useRef(null);
  const [isPaymentVisible, setIsPaymentVisible] = useState(false);

  useEffect(() => {
    const target = paymentRef.current;

    if (!target || typeof IntersectionObserver === "undefined") return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsPaymentVisible(entry.isIntersecting);
      },
      { threshold: 0.25 },
    );

    observer.observe(target);

    return () => observer.disconnect();
  }, []);

  const handleJumpToPayment = () => {
    const target = paymentRef.current;

    if (!target) return;

    const prefersReducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    target.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "end",
    });
  };

  // ============================================================
  // PRODUCT MODAL
  // ============================================================

  const handleOpenDetailModal = (item) => {
    if (item.available === false) return;

    setSelectedProduct(item);

    setModalQuantity(quantities[item.id] > 0 ? quantities[item.id] : 1);
  };

  const handleCloseDetailModal = () => {
    setSelectedProduct(null);
    setModalQuantity(1);
  };

  const handleModalAddToCart = () => {
    if (!selectedProduct) return;

    if (selectedProduct.available === false) return;

    if (modalQuantity <= 0) return;

    playPopSound();

    const rawPrice = String(selectedProduct.price).replace(/[^0-9.-]+/g, "");

    const numericPrice = parseFloat(rawPrice) || 0;

    setCart((prevCart) => {
      const existingItem = prevCart.find(
        (cartItem) => cartItem.id === selectedProduct.id,
      );

      if (existingItem) {
        return prevCart.map((cartItem) => {
          if (cartItem.id !== selectedProduct.id) {
            return cartItem;
          }

          return {
            ...cartItem,
            quantity: cartItem.quantity + modalQuantity,
          };
        });
      }

      return [
        ...prevCart,
        {
          id: selectedProduct.id,
          name: selectedProduct.name,
          image: selectedProduct.image,
          price: numericPrice,
          quantity: modalQuantity,
        },
      ];
    });

    handleCloseDetailModal();
  };

  // ============================================================
  // QUANTITY
  // ============================================================

  const handleIncrease = (id, e) => {
    if (e) e.stopPropagation();

    const item = menuItems.find((menuItem) => menuItem.id === id);

    if (!item || item.available === false) return;

    playPopSound();

    setQuantities((prev) => ({
      ...prev,
      [id]: (prev[id] || 0) + 1,
    }));
  };

  const handleDecrease = (id, e) => {
    if (e) e.stopPropagation();

    playPopSound();

    setQuantities((prev) => ({
      ...prev,
      [id]: Math.max(0, (prev[id] || 0) - 1),
    }));
  };

  // ============================================================
  // ADD TO CART
  // ============================================================

  const handleAddToCart = (item, e) => {
    if (e) e.stopPropagation();

    if (item.available === false) return;

    const qtyToAdd = quantities[item.id] || 0;

    if (qtyToAdd <= 0) return;

    playPopSound();

    const rawPrice = String(item.price).replace(/[^0-9.-]+/g, "");

    const numericPrice = parseFloat(rawPrice) || 0;

    setCart((prevCart) => {
      const existingItem = prevCart.find((cartItem) => cartItem.id === item.id);

      if (existingItem) {
        return prevCart.map((cartItem) => {
          if (cartItem.id !== item.id) {
            return cartItem;
          }

          return {
            ...cartItem,
            quantity: cartItem.quantity + qtyToAdd,
          };
        });
      }

      return [
        ...prevCart,
        {
          id: item.id,
          name: item.name,
          image: item.image,
          price: numericPrice,
          quantity: qtyToAdd,
        },
      ];
    });

    setQuantities((prev) => ({
      ...prev,
      [item.id]: 0,
    }));
  };

  // ============================================================
  // CART
  // ============================================================

  const handleRemoveFromCart = (id) => {
    setCart((prevCart) => {
      return prevCart.filter((item) => item.id !== id);
    });
  };

  const handleClearCart = () => {
    setCart([]);
  };

  // ============================================================
  // FILTERING
  // ============================================================

  const query = searchQuery.trim().toLowerCase();

  const filteredItems = menuItems.filter((item) => {
    const itemName = String(item.name || "")
      .trim()
      .toLowerCase();

    const matchesCategory =
      activeCategory === "all" || item.category === activeCategory;

    const matchesSearch = query === "" || itemName.startsWith(query);

    return matchesCategory && matchesSearch;
  });

  const categoriesToRender =
    activeCategory === "all"
      ? menuCategories
      : menuCategories.filter((cat) => {
          return cat.id === activeCategory;
        });

  const groupedItems = categoriesToRender.map((category) => {
    const itemsInCat = filteredItems.filter((item) => {
      return item.category === category.id;
    });

    return {
      category,
      items: itemsInCat,
    };
  });

  // ============================================================
  // TOTALS
  // ============================================================

  const subtotal = cart.reduce((sum, item) => {
    return sum + item.price * item.quantity;
  }, 0);

  const selectedDiscount = Number(discountPercent) || 0;

  const discountAmount = (subtotal * selectedDiscount) / 100;

  const taxableSubtotal = Math.max(0, subtotal - discountAmount);

  const tax = taxableSubtotal * 0.1;

  const total = taxableSubtotal + tax;

  // Total number of pieces in the cart (shown on the "Go to payment" button)
  const cartQuantity = cart.reduce((sum, item) => {
    return sum + item.quantity;
  }, 0);

  // ============================================================
  // SAVE EDITED ORDER (no re-confirmation of order type/payment)
  // ============================================================

  /*
   * When editing an existing order, clicking Save/Update
   * should just persist the current cart/discount changes
   * directly — no need to re-ask for Dine In / Take Away,
   * and no need to re-collect a payment amount since the
   * order was already paid.
   */
  const handleSaveEditedOrder = () => {
    if (!editingOrderId) return;

    if (cart.length === 0) return;

    playPopSound();

    const orderRecord = {
      id: editingOrderId,

      orderReference:
        editOrderOnEntry?.orderReference ||
        editOrderOnEntry?.referenceId ||
        undefined,

      referenceId:
        editOrderOnEntry?.referenceId ||
        editOrderOnEntry?.orderReference ||
        undefined,

      items: cart,

      subtotal,
      discountPercent: selectedDiscount,
      discountAmount,
      tax,
      total,

      /*
       * Order type is kept exactly as it was — never
       * re-prompted when editing.
       */
      orderType,
      type: orderType,
      previousStatus: orderType,

      /*
       * Payment info is left untouched from the original
       * order; editing doesn't re-collect payment.
       */
      paymentStatus: editOrderOnEntry?.paymentStatus || "paid",
      paymentAmount: editOrderOnEntry?.paymentAmount ?? paymentAmount,
      paidAmount: editOrderOnEntry?.paidAmount ?? paymentAmount,
      changeAmount: editOrderOnEntry?.changeAmount ?? 0,

      createdAt: editOrderOnEntry?.createdAt || new Date().toISOString(),

      status: editOrderOnEntry?.status || "paid",

      completedAt: editOrderOnEntry?.completedAt ?? null,
      cancelledAt: editOrderOnEntry?.cancelledAt ?? null,
      completionType: editOrderOnEntry?.completionType ?? null,
    };

    const result = saveOrder(orderRecord);

    if (result?.ok) {
      setCart([]);
      setQuantities({});
      setDiscountPercent(0);
      setEditingOrderId(null);
      setOrderType("");
      setPaymentAmount("");

      // FIX: after Update is saved, go back to the Orders page
      // instead of staying on the POS screen.
      navigate("/orders");
    }
  };

  // ============================================================
  // PAYMENT (new orders only)
  // ============================================================

  /*
   * Clicking Proceed to Payment / Update opens the
   * order type + payment popup — unless we're editing
   * an existing order, in which case it just saves
   * directly via handleSaveEditedOrder.
   */
  const handleProceedToPayment = () => {
    if (cart.length === 0) return;

    if (editingOrderId) {
      handleSaveEditedOrder();
      return;
    }

    playPopSound();

    /*
     * When opening the popup for a new order,
     * automatically show the current total as the
     * suggested payment amount.
     */
    if (!paymentAmount || Number(paymentAmount) <= 0) {
      setPaymentAmount(total.toFixed(2));
    }

    setShowOrderTypeModal(true);
  };

  /*
   * Complete the order after:
   *
   * 1. Order type selected
   * 2. Payment method selected
   * 3. Payment amount entered
   *
   * This path is only reachable for brand-new orders now,
   * since editing goes straight through handleSaveEditedOrder.
   */
  const handleCompletePayment = () => {
    if (cart.length === 0) return;

    if (!orderType) {
      window.alert("Please select Dine In or Take Away.");
      return;
    }

    const enteredPayment = Number(paymentAmount);

    if (!Number.isFinite(enteredPayment) || enteredPayment <= 0) {
      window.alert("Please enter a valid payment amount.");
      return;
    }

    if (enteredPayment < total) {
      window.alert(`Payment amount must be at least $${total.toFixed(2)}.`);
      return;
    }

    playPopSound();

    const changeAmount = Math.max(0, enteredPayment - total);

    /*
     * Preserve the original creation time when editing.
     *
     * This is important because Orders.jsx uses createdAt
     * to calculate how long the order has been waiting.
     */
    const createdAt = editOrderOnEntry?.createdAt || new Date().toISOString();

    /*
     * IMPORTANT:
     *
     * status remains "paid" because this is the POS/payment
     * status.
     *
     * Orders.jsx currently considers only status === "done"
     * as a Done record, so a newly paid order remains active.
     */
    const orderRecord = {
      id: editingOrderId || undefined,

      /*
       * Order identification.
       */
      orderReference:
        editOrderOnEntry?.orderReference ||
        editOrderOnEntry?.referenceId ||
        undefined,

      referenceId:
        editOrderOnEntry?.referenceId ||
        editOrderOnEntry?.orderReference ||
        undefined,

      /*
       * Order items.
       */
      items: cart,

      /*
       * Financial information.
       */
      subtotal,
      discountPercent: selectedDiscount,
      discountAmount,
      tax,
      total,

      /*
       * Order type.
       *
       * These exactly match Orders.jsx:
       *
       * stay
       * take away
       */
      orderType,
      type: orderType,
      previousStatus: orderType,

      /*
       * Payment information.
       */

      paymentStatus: "paid",
      paymentAmount: enteredPayment,
      paidAmount: enteredPayment,
      changeAmount,

      /*
       * Time.
       */
      createdAt,

      /*
       * Active POS order.
       */
      status: "paid",

      /*
       * Completion fields are reset because this is
       * an active order.
       */
      completedAt: null,
      cancelledAt: null,
      completionType: null,
    };

    const result = saveOrder(orderRecord);

    if (result?.ok) {
      setShowOrderTypeModal(false);

      window.alert(
        editingOrderId
          ? "Order updated successfully."
          : "Payment successful. Order saved.",
      );

      setCart([]);
      setQuantities({});
      setDiscountPercent(0);
      setEditingOrderId(null);
      setOrderType("");

      setPaymentAmount("");
    }
  };

  /*
   * Cancel only closes the popup.
   *
   * Nothing is saved or deleted.
   */
  const handleCancelOrderType = () => {
    setShowOrderTypeModal(false);
  };

  // ============================================================
  // JSX
  // ============================================================

  let globalCardIndex = 0;

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* RESPONSIVE: menu + cart stack vertically on sm/md, sit
          side-by-side from lg upward. */}
      <main className="w-full h-full flex flex-col lg:flex-row overflow-x-hidden overflow-y-auto lg:overflow-y-hidden">
        {/* =====================================================
            LEFT SIDE - MENU
        ====================================================== */}

        <section className="flex-1 min-w-0 h-auto lg:h-full bg-yellow-200 p-4 sm:p-5 flex flex-col">
          {/* HEADER */}

          <div className="flex justify-between items-center gap-3 shrink-0">
            <div className="text-2xl font-semibold">Menu</div>

            <div className="flex gap-2 w-60 min-w-0 p-2 bg-white rounded-xl text-sm">
              <Search className="text-black w-5 h-5 shrink-0" />

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                }}
                placeholder="Search Food..."
                className="w-full border-none outline-none text-sm bg-transparent"
              />
            </div>
          </div>

          {/* CATEGORY */}

          <nav className="pt-4 pb-2 flex gap-6 overflow-x-auto scrollbar-none shrink-0">
            {categories.map((cate) => {
              const isActive = activeCategory === cate.id;

              return (
                <button
                  key={cate.id}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cate.id);
                  }}
                  className={
                    isActive
                      ? "pb-1 font-bold whitespace-nowrap shrink-0 text-blue-600 border-b-2 border-rose-500 bg-transparent border-t-0 border-x-0 cursor-pointer"
                      : "pb-1 font-medium whitespace-nowrap shrink-0 text-gray-600 border-b-2 border-transparent hover:text-black bg-transparent border-t-0 border-x-0 cursor-pointer"
                  }
                >
                  {cate.label}
                </button>
              );
            })}
          </nav>

          {/* PRODUCTS */}

          <div className="flex-1 min-h-0 w-full rounded-lg overflow-y-auto scrollbar-none space-y-6 px-1">
            {filteredItems.length > 0 ? (
              groupedItems.map(({ category, items }) => {
                if (items.length === 0) return null;

                return (
                  <div key={category.id} className="flex flex-col gap-3">
                    <div className="pt-4 pb-2 px-1 text-xl font-bold text-gray-800 border-b-2 border-yellow-300/80">
                      {category.label}
                    </div>

                    {/* RESPONSIVE: as many columns as fit (each card
                        needs about 200px for its +/- and Add to cart
                        controls): 1 on small phones, 2 on large phones,
                        3 on tablets. 4 from large upward. */}
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] lg:grid-cols-4 gap-4 pt-1">
                      {items.map((item) => {
                        const itemQty = quantities[item.id] || 0;

                        const isUnavailable = item.available === false;

                        const cardIndex = globalCardIndex++;

                        return (
                          <div
                            key={item.id}
                            style={{
                              animationDelay: cardIndex * 80 + "ms",
                            }}
                            onClick={() => {
                              handleOpenDetailModal(item);
                            }}
                            className={
                              isUnavailable
                                ? "bg-gray-400 h-65 p-3 rounded shadow-sm flex flex-col justify-between opacity-70 cursor-not-allowed grayscale"
                                : "bg-blue-200 h-65 p-3 rounded shadow-sm flex flex-col justify-between animate-fade-in transition-transform hover:-translate-y-1 cursor-pointer"
                            }
                          >
                            {/* IMAGE */}

                            <div className="relative w-full h-36 overflow-hidden rounded-lg">
                              <img
                                src={item.image}
                                alt={item.name}
                                className={
                                  isUnavailable
                                    ? "w-full h-full object-cover grayscale opacity-60"
                                    : "w-full h-full object-cover transition-transform hover:scale-105"
                                }
                              />

                              {isUnavailable && (
                                <div className="absolute inset-0 flex items-center justify-center">
                                  <span className="bg-gray-800 text-white text-xs font-bold px-3 py-1.5 rounded-lg">
                                    UNAVAILABLE
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* NAME */}

                            <h3
                              className={
                                isUnavailable
                                  ? "font-semibold text-sm text-gray-500 mt-2"
                                  : "font-semibold text-sm text-gray-800 mt-2"
                              }
                              title={item.name}
                            >
                              {formatName(item.name)}
                            </h3>

                            {/* PRICE */}

                            <p
                              className={
                                isUnavailable
                                  ? "text-sm text-gray-500"
                                  : "text-sm text-gray-600"
                              }
                            >
                              {item.price}
                            </p>

                            {/* CONTROLS */}

                            <aside
                              className="flex justify-between gap-2"
                              onClick={(e) => {
                                e.stopPropagation();
                              }}
                            >
                              {/* QUANTITY */}

                              <div
                                className={
                                  isUnavailable
                                    ? "flex items-center gap-2 mt-2 bg-gray-300 rounded p-0.5 opacity-60"
                                    : "flex items-center gap-2 mt-2 bg-white rounded p-0.5"
                                }
                              >
                                <button
                                  type="button"
                                  disabled={isUnavailable}
                                  onClick={(e) => {
                                    handleDecrease(item.id, e);
                                  }}
                                  className={
                                    isUnavailable
                                      ? "w-7 h-7 bg-gray-400 rounded font-bold text-white flex items-center justify-center cursor-not-allowed border-none"
                                      : "w-7 h-7 bg-rose-400 hover:bg-rose-500 rounded font-bold text-white flex items-center justify-center cursor-pointer border-none"
                                  }
                                >
                                  -
                                </button>

                                <span className="font-semibold text-gray-800 text-xs px-1">
                                  {itemQty}
                                </span>

                                <button
                                  type="button"
                                  disabled={isUnavailable}
                                  onClick={(e) => {
                                    handleIncrease(item.id, e);
                                  }}
                                  className={
                                    isUnavailable
                                      ? "w-7 h-7 bg-gray-400 text-white rounded font-bold flex items-center justify-center cursor-not-allowed border-none"
                                      : "w-7 h-7 bg-blue-400 hover:bg-blue-500 text-white rounded font-bold flex items-center justify-center cursor-pointer border-none"
                                  }
                                >
                                  +
                                </button>
                              </div>

                              {/* ADD TO CART */}

                              <button
                                type="button"
                                disabled={isUnavailable || itemQty === 0}
                                onClick={(e) => {
                                  handleAddToCart(item, e);
                                }}
                                className={
                                  isUnavailable
                                    ? "text-xs w-20 text-center shrink-0 flex items-center justify-center rounded font-medium border-none bg-gray-400 text-gray-600 cursor-not-allowed"
                                    : itemQty === 0
                                      ? "text-xs w-20 text-center shrink-0 flex items-center justify-center rounded font-medium border-none bg-gray-300 text-gray-500 cursor-not-allowed"
                                      : "text-xs w-20 text-center shrink-0 flex items-center justify-center rounded font-medium border-none bg-yellow-400 hover:bg-yellow-500 text-black cursor-pointer"
                                }
                              >
                                {isUnavailable ? "Unavailable" : "Add to cart"}
                              </button>
                            </aside>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-gray-700 font-medium text-center py-20">
                No items found matching "{searchQuery}"
              </p>
            )}
          </div>
        </section>

        {/* =====================================================
            RIGHT SIDE CART
        ====================================================== */}

        {/* RESPONSIVE: full width under the menu on sm/md, fixed
            side column from lg upward. */}
        <section className="w-full lg:w-95 lg:min-w-95 h-auto lg:h-full p-4 sm:p-5 flex flex-col bg-blue-300 justify-between shrink-0">
          <div className="pb-4 flex justify-between items-center shrink-0">
            <div className="text-xl font-medium text-white">Order Items</div>

            <button
              type="button"
              onClick={handleClearCart}
              className="w-20 py-1 rounded bg-rose-700 hover:bg-rose-800 flex items-center justify-center border-none cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-1 font-medium text-xs text-white">
                Clear
                <Trash2 size={16} color="white" />
              </span>
            </button>
          </div>

          {/* EDITING ORDER */}
          {/* FIX: show the order record's own number here (e.g. #12345)
              so it's clear exactly which order is being edited. */}

          {editingOrderId && (
            <div className="mb-3 flex items-center justify-between gap-2 bg-amber-400 text-amber-950 text-xs font-medium rounded-lg px-3 py-2 shrink-0">
              <span>
                Editing order #{getOrderReference(editOrderOnEntry)}
              </span>
            </div>
          )}

          {/* CART LIST */}

          <main className="w-full flex-1 min-h-[220px] lg:min-h-0 overflow-y-auto scrollbar-none flex flex-col gap-3">
            {cart.length === 0 ? (
              <div className="h-full flex items-center justify-center text-white font-medium">
                Your cart is empty
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.id}
                  className="bg-white p-3 rounded-lg shadow-sm flex justify-between items-center shrink-0"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-12 h-12 rounded-lg object-cover"
                    />

                    <div>
                      <h4
                        className="font-semibold text-gray-800 text-sm"
                        title={item.name}
                      >
                        {formatName(item.name)}
                      </h4>

                      <p className="text-xs text-gray-500">
                        ${Number(item.price).toFixed(2)} x {item.quantity}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-bold text-gray-800 text-sm">
                      ${(item.price * item.quantity).toFixed(2)}
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        handleRemoveFromCart(item.id);
                      }}
                      className="text-rose-500 hover:text-rose-700 cursor-pointer border-none bg-transparent"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </main>

          {/* PAYMENT */}

          <div
            id="payment-summary"
            ref={paymentRef}
            className="p-4 bg-gray-50 rounded-xl flex flex-col gap-3 mt-3 shrink-0 scroll-mb-5"
          >
            <div className="font-semibold text-base text-gray-800 border-b pb-2">
              Payment Summary
            </div>

            {/* DISCOUNT */}

            <aside className="flex flex-wrap justify-between gap-x-3 gap-y-2 text-gray-600">
              <div className="text-sm">Discount Rate</div>

              <div className="flex flex-wrap items-center gap-1">
                {[0, 5, 10, 15, 20].map((rate) => {
                  const isSelected = selectedDiscount === rate;

                  const isCartEmpty = cart.length === 0;

                  return (
                    <button
                      key={rate}
                      type="button"
                      disabled={isCartEmpty}
                      onClick={() => {
                        setDiscountPercent(rate);
                      }}
                      className={
                        isCartEmpty
                          ? "text-xs px-2 py-0.5 rounded border bg-gray-400 text-gray-200 border-gray-200 cursor-not-allowed opacity-60"
                          : isSelected
                            ? "text-xs px-2 py-0.5 rounded border bg-amber-500 text-white border-amber-500 font-bold cursor-pointer"
                            : "text-xs px-2 py-0.5 rounded border bg-white text-gray-700 border-gray-300 hover:bg-gray-100 cursor-pointer"
                      }
                    >
                      {rate}%
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* SUBTOTAL */}

            <div className="flex justify-between text-sm text-gray-600">
              <span>Subtotal</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>

            {/* DISCOUNT */}

            <div className="flex justify-between text-sm text-emerald-600 font-medium">
              <span>Discount ({selectedDiscount}%)</span>

              <span>-${discountAmount.toFixed(2)}</span>
            </div>

            {/* TAX */}

            <div className="flex justify-between text-sm text-gray-600">
              <span>Tax (10%)</span>
              <span>${tax.toFixed(2)}</span>
            </div>

            {/* TOTAL */}

            <div className="flex justify-between font-bold text-base text-gray-900 border-t pt-2">
              <span>Total</span>
              <span>${total.toFixed(2)}</span>
            </div>

            {/* PROCEED */}

            <button
              type="button"
              onClick={handleProceedToPayment}
              disabled={cart.length === 0}
              className={
                cart.length === 0
                  ? "w-full py-3 rounded-lg font-bold text-white bg-gray-400 cursor-not-allowed flex items-center justify-center gap-2 border-none"
                  : "w-full py-3 rounded-lg font-bold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer flex items-center justify-center gap-2 border-none"
              }
            >
              <CreditCard size={18} />

              {editingOrderId ? "Update" : "Proceed to Payment"}
            </button>
          </div>
        </section>
      </main>

      {/* ==========================================================
          MOBILE / TABLET: GO TO PAYMENT
          Floating shortcut that scrolls straight to the Payment
          Summary. Hidden on lg+ (cart sits beside the menu there)
          and while the Payment Summary is already visible.
      =========================================================== */}

      <button
        type="button"
        onClick={handleJumpToPayment}
        aria-label={`Go to payment. ${cartQuantity} ${cartQuantity === 1 ? "item" : "items"}, total $${total.toFixed(2)}`}
        inert={isPaymentVisible}
        className={`lg:hidden fixed left-4 right-4 bottom-4 z-40 flex items-center gap-3 px-4 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white shadow-lg shadow-black/25 border-none cursor-pointer transition-all duration-200 ${
          isPaymentVisible
            ? "translate-y-24 opacity-0 pointer-events-none"
            : "translate-y-0 opacity-100"
        }`}
      >
        <span className="relative shrink-0">
          <ShoppingCart size={22} />

          {cartQuantity > 0 && (
            <span className="absolute -top-2 -right-2.5 min-w-5 h-5 px-1 rounded-full bg-rose-500 text-white text-[11px] font-bold flex items-center justify-center ring-2 ring-emerald-600">
              {cartQuantity}
            </span>
          )}
        </span>

        <span className="flex-1 text-left font-bold text-sm">
          Go to payment
        </span>

        <span className="font-bold text-sm">${total.toFixed(2)}</span>

        <ChevronDown size={18} className="shrink-0" />
      </button>

      {/* ==========================================================
          PRODUCT DETAIL MODAL
      =========================================================== */}

      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md max-h-full overflow-y-auto shadow-2xl border border-gray-100 flex flex-col">
            {/* IMAGE */}

            <div className="relative h-56 w-full bg-gray-100">
              <img
                src={selectedProduct.image}
                alt={selectedProduct.name}
                className="w-full h-full object-cover"
              />

              <button
                type="button"
                onClick={handleCloseDetailModal}
                className="absolute top-3 right-3 bg-white/80 hover:bg-white text-gray-700 p-2 rounded-full cursor-pointer transition-colors shadow"
              >
                <X size={20} />
              </button>
            </div>

            {/* BODY */}

            <div className="p-6 flex flex-col gap-4">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">
                    {selectedProduct.name}
                  </h2>

                  <p className="text-xs uppercase font-semibold tracking-wider text-blue-600 mt-1">
                    Category: {selectedProduct.category}
                  </p>
                </div>

                <div className="text-xl font-bold text-emerald-600">
                  {selectedProduct.price}
                </div>
              </div>

              <p className="text-sm text-gray-600 leading-relaxed">
                {selectedProduct.description ||
                  "Freshly prepared with premium quality ingredients. Perfectly crafted to satisfy your cravings."}
              </p>

              {/* QUANTITY */}

              <div className="flex items-center justify-between border-t border-b border-gray-100 py-4 my-1">
                <span className="text-sm font-semibold text-gray-700">
                  Quantity
                </span>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setModalQuantity((q) => Math.max(1, q - 1));
                    }}
                    className="w-8 h-8 rounded-lg bg-gray-200 hover:bg-gray-300 flex items-center justify-center font-bold cursor-pointer transition-colors"
                  >
                    <Minus size={16} />
                  </button>

                  <span className="font-semibold text-gray-800 text-base w-6 text-center">
                    {modalQuantity}
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      setModalQuantity((q) => q + 1);
                    }}
                    className="w-8 h-8 rounded-lg bg-gray-200 hover:bg-gray-300 flex items-center justify-center font-bold cursor-pointer transition-colors"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>

              {/* ADD */}

              <button
                type="button"
                onClick={handleModalAddToCart}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-600/20 transition-colors"
              >
                <ShoppingBag size={18} />
                Add to Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================================
          ORDER TYPE + PAYMENT MODAL (new orders only)
      =========================================================== */}

      {showOrderTypeModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-[420px] max-w-[92vw] max-h-[92dvh] overflow-y-auto bg-white rounded-2xl shadow-2xl">
            {/* HEADER */}

            <div className="px-6 py-5 border-b flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Order & Payment
                </h2>

                <p className="text-sm text-gray-500 mt-1">
                  Select order type and payment details.
                </p>
              </div>

              <button
                type="button"
                onClick={handleCancelOrderType}
                className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 cursor-pointer border-none"
              >
                <X size={19} />
              </button>
            </div>

            {/* BODY */}

            <div className="p-6">
              {/* ORDER TYPE */}

              <div className="mb-5">
                <div className="text-sm font-bold text-gray-800 mb-3">
                  Order Type
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {/* DINE IN */}

                  <button
                    type="button"
                    onClick={() => {
                      playPopSound();
                      setOrderType(ORDER_TYPES.DINE_IN);
                    }}
                    className={
                      orderType === ORDER_TYPES.DINE_IN
                        ? "relative p-5 rounded-xl border-2 border-blue-600 bg-blue-50 text-blue-700 flex flex-col items-center justify-center gap-3 cursor-pointer transition-all"
                        : "relative p-5 rounded-xl border-2 border-gray-200 bg-white text-gray-700 hover:border-blue-300 hover:bg-blue-50 flex flex-col items-center justify-center gap-3 cursor-pointer transition-all"
                    }
                  >
                    <div
                      className={
                        orderType === ORDER_TYPES.DINE_IN
                          ? "w-14 h-14 rounded-full bg-blue-600 text-white flex items-center justify-center"
                          : "w-14 h-14 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center"
                      }
                    >
                      <Utensils size={26} />
                    </div>

                    <span className="font-bold text-base">Dine In</span>

                    <span className="text-xs text-gray-500">
                      Eat at the restaurant
                    </span>

                    {orderType === ORDER_TYPES.DINE_IN && (
                      <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center">
                        ✓
                      </span>
                    )}
                  </button>

                  {/* TAKE AWAY */}

                  <button
                    type="button"
                    onClick={() => {
                      playPopSound();
                      setOrderType(ORDER_TYPES.TAKE_AWAY);
                    }}
                    className={
                      orderType === ORDER_TYPES.TAKE_AWAY
                        ? "relative p-5 rounded-xl border-2 border-emerald-600 bg-emerald-50 text-emerald-700 flex flex-col items-center justify-center gap-3 cursor-pointer transition-all"
                        : "relative p-5 rounded-xl border-2 border-gray-200 bg-white text-gray-700 hover:border-emerald-300 hover:bg-emerald-50 flex flex-col items-center justify-center gap-3 cursor-pointer transition-all"
                    }
                  >
                    <div
                      className={
                        orderType === ORDER_TYPES.TAKE_AWAY
                          ? "w-14 h-14 rounded-full bg-emerald-600 text-white flex items-center justify-center"
                          : "w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center"
                      }
                    >
                      <ShoppingCart size={26} />
                    </div>

                    <span className="font-bold text-base">Take Away</span>

                    <span className="text-xs text-gray-500">
                      Take the order with you
                    </span>

                    {orderType === ORDER_TYPES.TAKE_AWAY && (
                      <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-emerald-600 text-white text-xs flex items-center justify-center">
                        ✓
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* PAYMENT AMOUNT */}

              <div className="mb-5">
                <div className="flex justify-between text-sm font-semibold text-gray-700 mb-2">
                  <span>Amount to Pay</span>

                  <span className="text-emerald-600">${total.toFixed(2)}</span>
                </div>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={paymentAmount}
                  onChange={(e) => {
                    setPaymentAmount(e.target.value);
                  }}
                  placeholder="Enter payment amount"
                  className="w-full px-3 py-3 rounded-xl border border-gray-300 bg-white text-sm outline-none focus:ring-2 focus:ring-emerald-200"
                />

                {Number(paymentAmount) > total && (
                  <div className="flex justify-between text-xs mt-2 text-emerald-600 font-semibold">
                    <span>Change</span>
                    <span>
                      ${Math.max(0, Number(paymentAmount) - total).toFixed(2)}
                    </span>
                  </div>
                )}
              </div>

              {/* SUMMARY */}

              <div className="bg-gray-50 rounded-xl p-3 mb-5">
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Order Type</span>

                  <span className="font-semibold text-gray-800">
                    {orderType === ORDER_TYPES.TAKE_AWAY
                      ? "Take Away"
                      : orderType === ORDER_TYPES.DINE_IN
                        ? "Dine In"
                        : "Not selected"}
                  </span>
                </div>

                <div className="flex justify-between text-sm font-bold text-gray-900 border-t mt-2 pt-2">
                  <span>Total</span>

                  <span>${total.toFixed(2)}</span>
                </div>
              </div>

              {/* BUTTONS */}

              <div className="flex gap-3 mt-6">
                {/* CANCEL */}

                <button
                  type="button"
                  onClick={handleCancelOrderType}
                  className="flex-1 py-3 rounded-xl border border-gray-300 bg-white text-gray-700 font-semibold hover:bg-gray-100 cursor-pointer"
                >
                  Cancel
                </button>

                {/* DONE */}

                <button
                  type="button"
                  onClick={handleCompletePayment}
                  disabled={!orderType || !paymentAmount}
                  className={
                    !orderType || !paymentAmount
                      ? "flex-1 py-3 rounded-xl bg-gray-300 text-gray-500 font-bold cursor-not-allowed border-none"
                      : "flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer border-none"
                  }
                >
                  Complete Payment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
