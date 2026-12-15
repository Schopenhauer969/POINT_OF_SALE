import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Pencil,
  FileText,
  Search,
  Printer,
  AlertTriangle,
  CheckCircle2,
  X,
  Image as ImageIcon,
  MoreHorizontal,
  Ban,
  Trash2,
} from "lucide-react";
import { useAppData } from "../context/AppDataContext";

const POS_ROUTE = "/pos";
const URGENT_AFTER_MINUTES = 15;

const ORDER_TYPES = [
  {
    value: "stay",
    label: "Stay",
    color: "bg-blue-100 text-blue-700",
  },
  {
    value: "take away",
    label: "Take Away",
    color: "bg-amber-100 text-amber-800",
  },
];

const getElapsedMinutes = (createdAt) => {
  if (!createdAt) return 0;

  const createdTime = new Date(createdAt).getTime();

  if (Number.isNaN(createdTime)) return 0;

  return Math.max(0, Math.floor((Date.now() - createdTime) / 60000));
};

const formatElapsed = (createdAt) => {
  const minutes = getElapsedMinutes(createdAt);

  if (minutes < 1) return "just now";

  if (minutes === 1) return "1 min ago";

  if (minutes < 60) {
    return `${minutes} mins ago`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (remainingMinutes === 0) {
    return hours === 1 ? "1 hr ago" : `${hours} hrs ago`;
  }

  return hours === 1
    ? `1 hr ${remainingMinutes} mins ago`
    : `${hours} hrs ${remainingMinutes} mins ago`;
};

/*
 * FIX: the old generateFiveDigitId() used Math.random(), so any order
 * that didn't already have a stored orderReference/referenceId got a
 * BRAND NEW random id every single render (including on refresh, since
 * nothing was ever written back to the order). That's why ids kept
 * changing.
 *
 * This hashes the order's own stable `id` field into a 5-digit number.
 * Same order.id -> same 5-digit number, every time, forever - no
 * randomness, no need to persist anything back to storage.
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
  if (order?.orderReference) {
    return String(order.orderReference);
  }

  if (order?.referenceId) {
    return String(order.referenceId);
  }

  // Stable fallback derived from the order's own id, not random.
  if (order?.id) {
    return hashToFiveDigits(order.id);
  }

  // Only reached if the order has no id at all (shouldn't normally happen).
  return hashToFiveDigits(order?.createdAt || Math.random());
};

const getOrderType = (order) => {
  if (
    order?.orderType === "take away" ||
    order?.type === "take away" ||
    order?.orderStatus === "take away"
  ) {
    return "take away";
  }

  if (order?.status === "take away") {
    return "take away";
  }

  if (order?.previousStatus === "take away") {
    return "take away";
  }

  return "stay";
};

const getItemImage = (item) => {
  return (
    item?.image || item?.imageUrl || item?.photo || item?.thumbnail || null
  );
};

/*
 * Get discount from the order.
 */
const getOrderDiscount = (order) => {
  const discount = order?.discount;

  if (typeof discount === "number") {
    return discount;
  }

  if (typeof discount === "string") {
    const parsed = Number(discount);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  if (discount && typeof discount === "object") {
    return (
      Number(
        discount.amount ?? discount.value ?? discount.discountAmount ?? 0,
      ) || 0
    );
  }

  return Number(order?.discountAmount ?? order?.discountValue ?? 0) || 0;
};

// Shared grid template so the header row and every data row line up exactly.
// FIX: Time column was 155px, way wider than the "06:25 PM / 39 mins ago"
// text needs, which left a big empty gap before the Items column. Narrowed
// it to 100px so Time and Items sit closer together.
const GRID_COLUMNS =
  "lg:grid-cols-[55px_85px_55px_100px_1fr_100px_90px_135px_250px]";

// RESPONSIVE: below lg each order row turns into a compact card:
//
//   [img] [Order] [ID ]            [Total   ]
//   [img] [Time ...... ]           [Discount]
//   [Items ....................................]
//   [Status ...................................]
//   [Actions ..................................]
//
// Only the layout changes - the same row markup (and handlers) is used.
const MOBILE_ROW_GRID =
  "max-lg:grid-cols-[48px_auto_1fr_auto] max-lg:gap-x-3 max-lg:gap-y-2";

// FIX: a fixed row height so every row is the same size regardless of
// content (long item names, missing images, wrapping text, etc.)
const ROW_HEIGHT = "h-[68px]";

export default function Orders() {
  const { orders = [], deleteOrder, updateOrder } = useAppData();

  const navigate = useNavigate();

  const [selectedDetailOrder, setSelectedDetailOrder] = useState(null);

  const [editingOrderId, setEditingOrderId] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");

  const [statusFilter, setStatusFilter] = useState("all");

  const [, setTick] = useState(0);

  /*
   * Refresh elapsed time every 30 seconds.
   */
  useEffect(() => {
    const timer = setInterval(() => {
      setTick((value) => value + 1);
    }, 30000);

    return () => clearInterval(timer);
  }, []);

  /*
   * Sort orders by creation time.
   */
  const sortedOrders = useMemo(() => {
    return [...orders].sort((a, b) => {
      const timeA = new Date(a.createdAt || 0).getTime();

      const timeB = new Date(b.createdAt || 0).getTime();

      if (timeA !== timeB) {
        return timeA - timeB;
      }

      return String(a.id || "").localeCompare(String(b.id || ""));
    });
  }, [orders]);

  /*
   * Add visible reference ID.
   */
  const ordersWithReference = useMemo(() => {
    return sortedOrders.map((order) => ({
      ...order,
      _referenceId: getOrderReference(order),
    }));
  }, [sortedOrders]);

  /*
   * Active orders.
   *
   * Only orders that are not done/cancelled.
   */
  const activeOrders = useMemo(() => {
    return ordersWithReference.filter((order) => order.status !== "done");
  }, [ordersWithReference]);

  /*
   * Done records.
   *
   * This contains both:
   * - completed orders
   * - cancelled orders
   */
  const doneOrders = useMemo(() => {
    return ordersWithReference.filter((order) => order.status === "done");
  }, [ordersWithReference]);

  /*
   * Filter orders.
   */
  const filteredOrders = useMemo(() => {
    let result = [];

    if (statusFilter === "all") {
      result = activeOrders;
    }

    if (statusFilter === "stay") {
      result = activeOrders.filter((order) => getOrderType(order) === "stay");
    }

    if (statusFilter === "take away") {
      result = activeOrders.filter(
        (order) => getOrderType(order) === "take away",
      );
    }

    if (statusFilter === "done") {
      result = doneOrders;
    }

    const query = searchQuery.trim().toLowerCase();

    if (query) {
      const normalizedQuery = query.replace(/^#/, "");

      // Filter to match only IDs that START with the typed numbers
      result = result.filter((order) => {
        const referenceId = String(order._referenceId || "").toLowerCase();
        return referenceId.startsWith(normalizedQuery);
      });
    }

    return result.map((order, index) => ({
      order,
      displayNumber: index + 1,
    }));
  }, [activeOrders, doneOrders, statusFilter, searchQuery]);

  const stayCount = activeOrders.filter(
    (order) => getOrderType(order) === "stay",
  ).length;

  const takeAwayCount = activeOrders.filter(
    (order) => getOrderType(order) === "take away",
  ).length;

  /*
   * Change Stay / Take Away.
   */
  const handleOrderTypeChange = (order, newType) => {
    if (typeof updateOrder !== "function") {
      return;
    }

    if (newType !== "stay" && newType !== "take away") {
      return;
    }

    updateOrder({
      ...order,

      status: newType,

      orderType: newType,

      previousStatus: newType,

      orderReference: order._referenceId || getOrderReference(order),

      completedAt: null,

      completionType: null,

      cancelledAt: null,
    });
  };

  /*
   * DONE
   *
   * Active order -> Done records.
   */
  const handleDone = (order) => {
    if (typeof updateOrder !== "function") {
      return;
    }

    const currentType = getOrderType(order);

    const completedOrder = {
      ...order,

      status: "done",

      orderType: currentType,

      previousStatus: currentType,

      completionType: "completed",

      completedAt: new Date().toISOString(),

      cancelledAt: null,

      orderReference: order._referenceId || getOrderReference(order),
    };

    updateOrder(completedOrder);

    if (selectedDetailOrder?.id === order.id) {
      setSelectedDetailOrder(null);
    }
  };

  /*
   * CANCEL
   *
   * Cancelled order also goes to Done records.
   *
   * IMPORTANT:
   * We do NOT delete the order.
   *
   * This allows charts/reports to read:
   * completionType === "cancelled"
   */
  const handleCancel = (order) => {
    if (typeof updateOrder !== "function") {
      return;
    }

    const currentType = getOrderType(order);

    const cancelledOrder = {
      ...order,

      status: "done",

      orderType: currentType,

      previousStatus: currentType,

      completionType: "cancelled",

      completedAt: new Date().toISOString(),

      cancelledAt: new Date().toISOString(),

      orderReference: order._referenceId || getOrderReference(order),
    };

    updateOrder(cancelledOrder);

    if (selectedDetailOrder?.id === order.id) {
      setSelectedDetailOrder(null);
    }
  };

  /*
   * Restore a completed/cancelled order.
   */
  const handleRestore = (order) => {
    if (typeof updateOrder !== "function") {
      return;
    }

    const returnStatus =
      order.previousStatus === "take away" ? "take away" : "stay";

    updateOrder({
      ...order,

      status: returnStatus,

      orderType: returnStatus,

      previousStatus: returnStatus,

      completedAt: null,

      cancelledAt: null,

      completionType: null,
    });
  };

  /*
   * Edit order.
   */
  const handleEditOrder = (order) => {
    setEditingOrderId(order.id);

    navigate(POS_ROUTE, {
      state: {
        editOrderId: order.id,
        orderData: order,
      },
    });
  };

  /*
   * Cancel editing.
   *
   * This only cancels the edit operation.
   * It does NOT move an order to Done.
   */
  const handleCancelEdit = () => {
    setEditingOrderId(null);
  };

  /*
   * Print receipt.
   */
  const handlePrintReceipt = (order) => {
    const printWindow = window.open("", "_blank", "width=380,height=600");

    if (!printWindow) return;

    const displayNumber =
      filteredOrders.find(({ order: item }) => item.id === order.id)
        ?.displayNumber || 1;

    const referenceId = order._referenceId || getOrderReference(order);

    const discount = getOrderDiscount(order);

    const itemsHtml = (order.items || [])
      .map(
        (item) => `
          <div
            style="
              display:flex;
              justify-content:space-between;
              margin:5px 0;
              font-size:13px;
            "
          >
            <span>
              ${item.quantity}× ${item.name}
            </span>

            <span>
              $${(Number(item.price || 0) * Number(item.quantity || 0)).toFixed(
                2,
              )}
            </span>
          </div>
        `,
      )
      .join("");

    const completionLabel =
      order.completionType === "cancelled" ? "CANCELLED" : "COMPLETED";

    printWindow.document.write(`
      <html>
        <head>
          <title>Order #${referenceId}</title>
        </head>

        <body
          style="
            font-family:monospace;
            padding:16px;
            width:280px;
          "
        >
          <h2
            style="
              text-align:center;
              margin:0 0 4px;
            "
          >
            Order ${displayNumber}
          </h2>

          <p
            style="
              text-align:center;
              margin:0 0 6px;
              font-size:13px;
            "
          >
            #${referenceId}
          </p>

          <p
            style="
              text-align:center;
              margin:0 0 12px;
              font-weight:bold;
            "
          >
            ${completionLabel}
          </p>

          <hr />

          ${itemsHtml}

          <hr />

          <div
            style="
              display:flex;
              justify-content:space-between;
              font-weight:bold;
              margin-bottom:6px;
            "
          >
            <span>Total</span>

            <span>
              $${Number(order.total || 0).toFixed(2)}
            </span>
          </div>

          <div
            style="
              display:flex;
              justify-content:space-between;
              color:#e11d48;
            "
          >
            <span>Discount</span>

            <span>
              -$${Number(discount).toFixed(2)}
            </span>
          </div>
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  const tabs = [
    {
      key: "all",
      label: "All",
      count: activeOrders.length,
    },
    {
      key: "stay",
      label: "Stay",
      count: stayCount,
    },
    {
      key: "take away",
      label: "Take Away",
      count: takeAwayCount,
    },
    {
      key: "done",
      label: "Done",
      count: doneOrders.length,
    },
  ];

  return (
    <div
      className="
        w-full
        h-full
        bg-[#fff38a]
        p-4
        sm:p-6
        overflow-y-auto
        overflow-x-hidden
        box-border
      "
    >
      {/* HEADER */}

      <div className="mb-5">
        <h1
          className="
            text-2xl
            font-semibold
            pb-2
            text-[#12213f]
          "
        >
          Orders
        </h1>

        <p
          className="
            text-sm
            text-[#596681]
            pb-3
          "
        >
          Manage active orders and move completed or cancelled orders to Done
          records.
        </p>
      </div>

      {/* FILTER + SEARCH */}

      <div
        className="
          flex
          items-center
          justify-between
          gap-4
          pb-3
          flex-wrap
        "
      >
        <div className="flex gap-2 flex-wrap  shrink-0">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`
                px-4
                py-2
               
                rounded-xl
                text-xs
                font-semibold
                border-none
                cursor-pointer
                transition
                ${
                  statusFilter === tab.key
                    ? "bg-[#12213f] text-white"
                    : "bg-white text-[#596681] hover:bg-gray-50"
                }
              `}
            >
              {tab.label} ({tab.count})
            </button>
          ))}{" "}
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button className="text-xs font-bold text-white h-8 bg-green-600 px-5 rounded-xl shrink-0">
            Completed (
            {
              doneOrders.filter((order) => order.completionType !== "cancelled")
                .length
            }
            )
          </button>
          <button className="text-xs font-bold text-white h-8 bg-red-400 px-5 rounded-xl shrink-0">
            Cancelled (
            {
              doneOrders.filter((order) => order.completionType === "cancelled")
                .length
            }
            )
          </button>
          {/* SEARCH */}

          <div className="relative w-full sm:w-auto">
            <Search
              size={15}
              className="
                absolute
                left-3
                top-1/2
                -translate-y-1/2
                text-gray-800
              "
            />

            <input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search by order ID"
              className="
                w-full
                sm:w-64
                pl-9
                pr-3
                placeholder:text-gray-500
                placeholder:font-bold
                py-2.5
                rounded-xl
                border
                border-gray-200
                bg-white
                text-xs
                focus:outline-none
                focus:ring-2
                focus:ring-blue-200
              "
            />
          </div>
        </div>
      </div>

      {/* LIST */}
      {/* RESPONSIVE: below lg every order is shown as a card (no sideways
          scrolling). From lg the table layout is used; it scrolls
          horizontally inside this box instead of squashing the columns
          until there is enough room (about 1400px wide). */}
      <div className="w-full bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <div className="lg:min-w-[1100px] min-[1400px]:min-w-0">
            {/* LIST HEADER */}
            <div
              className={`
      hidden
      lg:grid
      ${GRID_COLUMNS}
      gap-4
      items-center
      text-sm
      font-semibold
      text-black
      px-4
      py-3
      border-b
      border-gray-100
    `}
            >
              <div>Order</div>
              <div>ID</div>
              <div>Image</div>
              <div>Time</div>
              <div>Items</div>
              <div>Total</div>
              <div>Discount</div>
              <div>Status</div>
              <div className="text-right">Actions</div>
            </div>

            {/* EMPTY STATE */}
            {orders.length === 0 ? (
              <div className="p-10 text-center text-gray-500 text-sm">
                No orders recorded yet.
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="p-10 text-center text-gray-500 text-sm">
                No orders match your search or filter.
              </div>
            ) : (
              filteredOrders.map(({ order, displayNumber }) => {
                const firstItem = order.items?.[0];
                const extraItems = Math.max(0, (order.items?.length || 0) - 1);
                const isDone = order.status === "done";
                const isCancelled = order.completionType === "cancelled";
                const orderType = getOrderType(order);
                const isEditing = editingOrderId === order.id;
                const minutesWaiting = getElapsedMinutes(order.createdAt);
                const isUrgent =
                  !isDone && minutesWaiting >= URGENT_AFTER_MINUTES;
                const discount = getOrderDiscount(order);

                return (
                  <div
                    key={order.id}
                    className={`
            grid
            ${GRID_COLUMNS}
            ${MOBILE_ROW_GRID}
            gap-4
            items-center
            px-4
            py-3
            border-b
            border-gray-100
            last:border-b-0
            ${isUrgent ? "bg-rose-50" : ""}
          `}
                  >
                    {/* ORDER NUMBER */}

                    <div
                      className="
                      max-lg:col-start-2
                      max-lg:row-start-1
                      text-sm
                      font-bold
                      text-[#12213f]
                    "
                    >
                      {displayNumber}
                    </div>

                    {/* ID */}

                    <div
                      className="
                      max-lg:col-start-3
                      max-lg:row-start-1
                      text-xs
                      font-semibold
                      text-[#596681]
                    "
                    >
                      #{order._referenceId}
                    </div>

                    {/* IMAGE */}

                    <div className="shrink-0 max-lg:col-start-1 max-lg:row-start-1 max-lg:row-span-2 max-lg:self-start">
                      {firstItem && getItemImage(firstItem) ? (
                        <img
                          src={getItemImage(firstItem)}
                          alt={firstItem.name || "Item"}
                          className="
                          w-10
                          h-10
                          rounded-lg
                          object-cover
                        "
                        />
                      ) : (
                        <div
                          className="
                          w-10
                          h-10
                          rounded-lg
                          bg-gray-100
                          flex
                          items-center
                          justify-center
                          text-gray-400
                        "
                        >
                          <ImageIcon size={16} />
                        </div>
                      )}
                    </div>

                    {/* TIME */}

                    <div className="whitespace-nowrap max-lg:col-start-2 max-lg:col-span-2 max-lg:row-start-2">
                      <div
                        className="
                        text-xs
                        font-semibold
                        text-[#34415b]
                      "
                      >
                        {order.createdAt
                          ? new Date(order.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "--"}
                      </div>

                      <div
                        className={`
                        mt-0.5
                        text-[11px]
                        ${
                          isUrgent
                            ? "text-rose-600 font-semibold"
                            : "text-gray-400"
                        }
                      `}
                      >
                        {isUrgent && (
                          <AlertTriangle
                            size={10}
                            className="
                            inline
                            mr-1
                          "
                          />
                        )}

                        {isDone
                          ? order.completedAt
                            ? `Done ${new Date(
                                order.completedAt,
                              ).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}`
                            : "Done"
                          : formatElapsed(order.createdAt)}
                      </div>
                    </div>

                    {/* ITEMS */}

                    <div
                      className="
                      max-lg:col-start-1
                      max-lg:col-span-4
                      max-lg:row-start-3
                      flex
                      items-center
                      gap-1
                      min-w-0
                      whitespace-nowrap
                      overflow-hidden
                    "
                    >
                      {firstItem ? (
                        <>
                          <span
                            className="
                            shrink-0
                            w-5
                            h-5
                            rounded-md
                            bg-blue-50
                            text-blue-600
                            flex
                            items-center
                            justify-center
                            text-[10px]
                            font-bold
                          "
                          >
                            {firstItem.quantity}
                          </span>

                          <span
                            className="
                            truncate
                            text-xs
                            font-semibold
                            text-[#34415b]
                          "
                          >
                            {firstItem.name}
                          </span>

                          {extraItems > 0 && (
                            <button
                              type="button"
                              onClick={() => setSelectedDetailOrder(order)}
                              className="
                              shrink-0
                              flex
                              items-center
                              gap-0.5
                              px-2
                              py-1
                              rounded-full
                              bg-blue-50
                              hover:bg-blue-100
                              text-blue-600
                              border-none
                              cursor-pointer
                              text-[10px]
                              font-semibold
                            "
                            >
                              +{extraItems}
                            </button>
                          )}
                        </>
                      ) : (
                        <span
                          className="
                          text-xs
                          text-gray-400
                        "
                        >
                          No items
                        </span>
                      )}
                    </div>

                    {/* TOTAL */}
                    {/* FIX: total shows red when the order was cancelled. */}

                    <div
                      className={`
                      max-lg:col-start-4
                      max-lg:row-start-1
                      max-lg:text-right
                      text-sm
                      font-bold
                      whitespace-nowrap
                      ${isCancelled ? "text-rose-600" : "text-[#12213f]"}
                    `}
                    >
                      ${Number(order.total || 0).toFixed(2)}
                    </div>

                    {/* DISCOUNT */}

                    <div
                      className="
                      max-lg:col-start-4
                      max-lg:row-start-2
                      max-lg:text-right
                      text-sm
                      font-semibold
                      text-rose-500
                      whitespace-nowrap
                    "
                    >
                      {discount > 0 ? `-$${discount.toFixed(2)}` : "$0.00"}
                    </div>

                    {/* STATUS */}

                    <div className="max-lg:col-start-1 max-lg:col-span-4 max-lg:row-start-4">
                      <select
                        value={orderType}
                        onChange={(event) =>
                          handleOrderTypeChange(order, event.target.value)
                        }
                        className={`
                          text-xs
                          font-semibold
                          px-3
                          py-1.5
                          rounded-lg
                          border-none
                          outline-none
                          cursor-pointer
                          ${
                            orderType === "take away"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-blue-100 text-blue-700"
                          }
                        `}
                      >
                        {ORDER_TYPES.map((type) => (
                          <option key={type.value} value={type.value}>
                            {type.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* ACTIONS */}

                    <div
                      className="
                      max-lg:col-start-1
                      max-lg:col-span-4
                      max-lg:row-start-5
                      max-lg:justify-start
                      max-lg:flex-wrap
                      flex
                      items-center
                      justify-end
                      gap-2
                      whitespace-nowrap
                    "
                    >
                      {/* DETAIL */}

                      <button
                        type="button"
                        onClick={() => setSelectedDetailOrder(order)}
                        className="
                        flex
                        items-center
                        gap-1
                        px-2.5
                        py-1.5
                        rounded-lg
                        bg-emerald-50
                        hover:bg-emerald-100
                        text-emerald-700
                        border-none
                        cursor-pointer
                        text-xs
                        font-medium
                      "
                      >
                        <FileText size={13} />
                        Detail
                      </button>

                      {/* DONE RECORD ACTIONS */}

                      {isDone ? (
                        <button
                          type="button"
                          onClick={() => handleRestore(order)}
                          className="
                          flex
                          items-center
                          gap-1
                          px-2.5
                          py-1.5
                          rounded-lg
                          bg-red-400
                          hover:bg-gray-200
                          text-white
                          border-none
                          cursor-pointer
                          text-xs
                          font-medium
                        "
                          title="Restore this order"
                        >
                          <CheckCircle2 size={13} />
                          Restore
                        </button>
                      ) : (
                        <>
                          {/* EDIT */}

                          {isEditing ? (
                            <button
                              type="button"
                              onClick={handleCancelEdit}
                              className="
                              flex
                              items-center
                              gap-1
                              px-2.5
                              py-1.5
                              rounded-lg
                              bg-gray-100
                              hover:bg-gray-200
                              text-gray-600
                              border-none
                              cursor-pointer
                              text-xs
                              font-medium
                            "
                            >
                              <X size={13} />
                              Cancel Edit
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleEditOrder(order)}
                              className="
                              flex
                              items-center
                              gap-1
                              text-blue-600
                              hover:text-blue-800
                              bg-transparent
                              border-none
                              cursor-pointer
                              text-xs
                              font-medium
                            "
                            >
                              <Pencil size={13} />
                              Edit
                            </button>
                          )}

                          {/* CANCEL ORDER */}

                          <button
                            type="button"
                            onClick={() => handleCancel(order)}
                            className="
                            flex
                            items-center
                            gap-1
                            px-2.5
                            py-1.5
                            rounded-lg
                            bg-red-100
                            hover:bg-red-200
                            text-red-700
                            border-none
                            cursor-pointer
                            text-xs
                            font-semibold
                          "
                            title="Cancel order and move it to Done"
                          >
                            <Ban size={13} />
                            Cancel
                          </button>

                          {/* DONE */}

                          <button
                            type="button"
                            onClick={() => handleDone(order)}
                            className="
                            flex
                            items-center
                            gap-1
                            px-3
                            py-1.5
                            rounded-lg
                            bg-emerald-100
                            hover:bg-emerald-200
                            text-emerald-700
                            hover:text-emerald-900
                            border-none
                            cursor-pointer
                            text-xs
                            font-semibold
                          "
                          >
                            <CheckCircle2 size={13} />
                            Done
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* DETAIL MODAL */}

      {selectedDetailOrder && (
        <div
          className="
            fixed
            inset-0
            z-50
            bg-black/40
            flex
            items-center
            justify-center
            p-4
          "
        >
          <div
            className="
              w-full
              max-w-lg
              max-h-full
              overflow-y-auto
              bg-white
              rounded-2xl
              shadow-xl
              p-5
            "
          >
            {/* MODAL HEADER */}

            <div
              className="
                flex
                items-center
                justify-between
                pb-4
              "
            >
              <div>
                <h2
                  className="
                    text-lg
                    font-semibold
                    text-[#12213f]
                  "
                >
                  Order Details
                </h2>

                <p
                  className="
                    text-xs
                    text-gray-400
                    mt-1
                  "
                >
                  #{selectedDetailOrder._referenceId}
                  {" · "}
                  {selectedDetailOrder.createdAt
                    ? new Date(selectedDetailOrder.createdAt).toLocaleString()
                    : "--"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDetailOrder(null)}
                className="
                  w-8
                  h-8
                  rounded-lg
                  flex
                  items-center
                  justify-center
                  bg-transparent
                  hover:bg-gray-100
                  text-gray-400
                  hover:text-gray-700
                  border-none
                  cursor-pointer
                "
              >
                <X size={17} />
              </button>
            </div>

            {/* STATUS */}

            <div
              className="
                flex
                items-center
                justify-between
                mb-3
                px-3
                py-2
                rounded-lg
                bg-gray-50
              "
            >
              <span
                className="
                  text-xs
                  font-semibold
                  text-gray-500
                "
              >
                Status
              </span>

              {selectedDetailOrder.status === "done" ? (
                <span
                  className={`
                    text-xs
                    font-semibold
                    px-2.5
                    py-1
                    rounded-lg
                    ${
                      selectedDetailOrder.completionType === "cancelled"
                        ? "bg-red-100 text-red-700"
                        : "bg-emerald-100 text-emerald-700"
                    }
                  `}
                >
                  {selectedDetailOrder.completionType === "cancelled"
                    ? "Cancelled"
                    : "Done"}
                </span>
              ) : (
                <span
                  className={`
                    text-xs
                    font-semibold
                    px-2.5
                    py-1
                    rounded-lg
                    ${
                      getOrderType(selectedDetailOrder) === "take away"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-blue-100 text-blue-700"
                    }
                  `}
                >
                  {getOrderType(selectedDetailOrder) === "take away"
                    ? "Take Away"
                    : "Stay"}
                </span>
              )}
            </div>

            {/* COMPLETION INFORMATION */}

            {selectedDetailOrder.status === "done" && (
              <div
                className={`
                  mb-3
                  px-3
                  py-2
                  rounded-lg
                  text-xs
                  font-semibold
                  ${
                    selectedDetailOrder.completionType === "cancelled"
                      ? "bg-red-50 text-red-700"
                      : "bg-emerald-50 text-emerald-700"
                  }
                `}
              >
                {selectedDetailOrder.completionType === "cancelled"
                  ? "This order was cancelled and moved to Done records."
                  : "This order was completed and moved to Done records."}
              </div>
            )}

            {/* ITEMS */}

            <div
              className="
                flex
                flex-col
                gap-1
                max-h-72
                overflow-y-auto
              "
            >
              {(selectedDetailOrder.items || []).map((item, index) => {
                const image = getItemImage(item);

                return (
                  <div
                    key={item.id || `${item.name}-${index}`}
                    className="
                      flex
                      items-center
                      justify-between
                      gap-3
                      py-2
                    "
                  >
                    <div
                      className="
                        flex
                        items-center
                        gap-3
                        min-w-0
                      "
                    >
                      {image ? (
                        <img
                          src={image}
                          alt={item.name || "Item"}
                          className="
                            w-10
                            h-10
                            rounded-lg
                            object-cover
                            shrink-0
                          "
                        />
                      ) : (
                        <div
                          className="
                            w-10
                            h-10
                            rounded-lg
                            bg-gray-100
                            flex
                            items-center
                            justify-center
                            shrink-0
                            text-gray-400
                          "
                        >
                          <ImageIcon size={16} />
                        </div>
                      )}

                      <div className="min-w-0">
                        <p
                          className="
                            text-sm
                            font-semibold
                            text-[#34415b]
                            truncate
                          "
                        >
                          {item.name}
                        </p>

                        <p
                          className="
                            text-xs
                            text-gray-400
                          "
                        >
                          {item.quantity} × $
                          {Number(item.price || 0).toFixed(2)}
                        </p>
                      </div>
                    </div>

                    <span
                      className="
                        shrink-0
                        text-sm
                        font-semibold
                        text-[#34415b]
                      "
                    >
                      $
                      {(
                        Number(item.price || 0) * Number(item.quantity || 0)
                      ).toFixed(2)}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* TOTAL + DISCOUNT */}

            <div
              className="
                pt-4
                mt-3
                border-t
                border-gray-100
                space-y-3
              "
            >
              <div
                className="
                  flex
                  items-center
                  justify-between
                "
              >
                <span
                  className="
                    text-sm
                    font-semibold
                    text-[#34415b]
                  "
                >
                  Total
                </span>

                <span
                  className={`
                    text-lg
                    font-bold
                    ${
                      selectedDetailOrder.completionType === "cancelled"
                        ? "text-rose-600"
                        : "text-emerald-600"
                    }
                  `}
                >
                  ${Number(selectedDetailOrder.total || 0).toFixed(2)}
                </span>
              </div>

              <div
                className="
                  flex
                  items-center
                  justify-between
                "
              >
                <span
                  className="
                    text-sm
                    font-semibold
                    text-[#34415b]
                  "
                >
                  Discount
                </span>

                <span
                  className="
                    text-sm
                    font-bold
                    text-rose-500
                  "
                >
                  {getOrderDiscount(selectedDetailOrder) > 0
                    ? `-$${getOrderDiscount(selectedDetailOrder).toFixed(2)}`
                    : "$0.00"}
                </span>
              </div>
            </div>

            {/* FOOTER */}

            <div
              className="
                flex
                justify-end
                gap-2
                mt-5
              "
            >
              {/* PRINT */}

              <button
                type="button"
                onClick={() => handlePrintReceipt(selectedDetailOrder)}
                className="
                  flex
                  items-center
                  gap-1.5
                  px-4
                  py-2
                  rounded-lg
                  bg-blue-50
                  hover:bg-blue-100
                  text-blue-600
                  border-none
                  cursor-pointer
                  text-xs
                  font-medium
                "
              >
                <Printer size={13} />
                Print
              </button>

              {/* CLOSE */}

              <button
                type="button"
                onClick={() => setSelectedDetailOrder(null)}
                className="
                  px-4
                  py-2
                  rounded-lg
                  bg-gray-100
                  hover:bg-gray-200
                  text-gray-600
                  border-none
                  cursor-pointer
                  text-xs
                  font-medium
                "
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
