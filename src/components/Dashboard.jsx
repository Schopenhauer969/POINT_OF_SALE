import React, { useMemo, useState, useEffect } from "react";
import {
  CheckCircle2,
  XCircle,
  DollarSign,
  Tag,
  ClipboardList,
  UtensilsCrossed,
  ShoppingBag,
  Trophy,
  Star,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useAppData } from "../context/AppDataContext";
import Chart from "./Chart";

export default function Dashboard() {
  const { orders = [], clearOrders, deleteOrder } = useAppData();

  /*
   * ============================================================
   * GET DONE ORDERS DIRECTLY FROM APP DATA CONTEXT
   * ============================================================
   */
  const doneOrders = useMemo(() => {
    return orders.filter((order) => order.status === "done");
  }, [orders]);

  /*
   * ============================================================
   * TOTAL REVENUE
   * ============================================================
   * FIX: cancelled orders were being counted into revenue just
   * because they live in the same "done" bucket as completed
   * orders. A cancelled order was never actually paid for, so
   * its value must NOT be added to the total.
   */
  const totalRevenue = useMemo(() => {
    return doneOrders.reduce((total, order) => {
      if (order.completionType === "cancelled") return total;

      return total + (Number(order.total) || 0);
    }, 0);
  }, [doneOrders]);

  /*
   * ============================================================
   * TOTAL RECORD
   * ============================================================
   */
  const totalRecord = doneOrders.length;

  /*
   * ============================================================
   * ORDER TYPE CALCULATIONS (STAY VS TAKE AWAY)
   * ============================================================
   */
  const getOrderType = (order) => {
    if (
      order?.orderType === "take away" ||
      order?.type === "take away" ||
      order?.orderStatus === "take away" ||
      order?.previousStatus === "take away"
    ) {
      return "take away";
    }

    return "stay";
  };

  const { totalStay, totalTakeAway } = useMemo(() => {
    return doneOrders.reduce(
      (acc, order) => {
        if (getOrderType(order) === "take away") {
          acc.totalTakeAway += 1;
        } else {
          acc.totalStay += 1;
        }
        return acc;
      },
      { totalStay: 0, totalTakeAway: 0 },
    );
  }, [doneOrders]);

  /*
   * ============================================================
   * TOTAL DISCOUNT
   * ============================================================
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

  const totalDiscount = useMemo(() => {
    return doneOrders.reduce((total, order) => {
      return total + getOrderDiscount(order);
    }, 0);
  }, [doneOrders]);

  /*
   * ============================================================
   * TARGET / ANIMATED PROGRESS ON RELOAD
   * ============================================================
   */
  const targetAmount = 100;

  const actualTargetPercent = useMemo(() => {
    return targetAmount > 0
      ? Math.min(Math.round((totalRevenue / targetAmount) * 100), 100)
      : 0;
  }, [totalRevenue, targetAmount]);

  // Animated percentage state starting at 0 on reload
  const [animatedPercent, setAnimatedPercent] = useState(0);

  useEffect(() => {
    setAnimatedPercent(0); // Reset to 0 when page/component loads

    let current = 0;
    const duration = 1200; // Animation duration in milliseconds (1.2 seconds)
    const stepTime = 15;
    const increment = actualTargetPercent / (duration / stepTime);

    const timer = setInterval(() => {
      current += increment;
      if (current >= actualTargetPercent) {
        setAnimatedPercent(actualTargetPercent);
        clearInterval(timer);
      } else {
        setAnimatedPercent(Math.floor(current));
      }
    }, stepTime);

    return () => clearInterval(timer);
  }, [actualTargetPercent]);

  /*
   * ============================================================
   * HELPER FUNCTIONS FOR TABLE DISPLAY
   * ============================================================
   */
  const getItemsCount = (order) => {
    return (order.items || []).reduce((total, item) => {
      return total + (Number(item.quantity) || 0);
    }, 0);
  };

  const getOrderReference = (order) => {
    if (order?.orderReference) {
      return String(order.orderReference);
    }

    if (order?.referenceId) {
      return String(order.referenceId);
    }

    if (order?.id) {
      return String(order.id);
    }

    return "--";
  };

  /*
   * ============================================================
   * CLEAR ALL DONE RECORDS
   * ============================================================
   */
  const handleClearAllRecords = () => {
    if (doneOrders.length === 0) return;

    const confirmed = window.confirm(
      "Clear all done order records? This cannot be undone.",
    );

    if (!confirmed) return;

    if (typeof clearOrders === "function") {
      // Preferred: a dedicated clear function from context.
      clearOrders("done");
      return;
    }

    if (typeof deleteOrder === "function") {
      // Fallback: delete each done order one by one.
      doneOrders.forEach((order) => {
        deleteOrder(order.id);
      });
    }
  };

  return (
    <div className="w-full h-full bg-[#fff38a] p-4 sm:p-6 overflow-y-auto overflow-x-hidden box-border">
      {/* HEADER */}
      <div className="pb-3">
        <h1 className="text-2xl font-semibold text-[#12213f]">Dashboard</h1>
        <p className="text-sm text-[#596681] pt-1">
          Sales overview and completed order records.
        </p>
      </div>

      {/* TOP STAT CARDS */}
      <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 pb-2">
        {/* TOTAL REVENUE */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-yellow-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#596681]">
                Total Revenue
              </p>
              <p className="text-2xl font-bold text-[#12213f] mt-1">
                ${totalRevenue.toFixed(2)}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
              <DollarSign size={21} />
            </div>
          </div>
        </div>

        {/* TOTAL DONE RECORD */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-yellow-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#596681]">
                Done Orders
              </p>
              <p className="text-2xl font-bold text-[#12213f] mt-1">
                {totalRecord}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600 shrink-0">
              <ClipboardList size={21} />
            </div>
          </div>
        </div>

        {/* TOTAL DISCOUNT */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-yellow-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#596681]">
                Total Discount
              </p>
              <p className="text-2xl font-bold text-[#12213f] mt-1">
                ${totalDiscount.toFixed(2)}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-rose-100 flex items-center justify-center text-rose-500 shrink-0">
              <Tag size={21} />
            </div>
          </div>
        </div>

        {/* TOTAL STAY */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-yellow-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#596681]">
                Total Stay
              </p>
              <p className="text-2xl font-bold text-[#12213f] mt-1">
                {totalStay}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
              <UtensilsCrossed size={21} />
            </div>
          </div>
        </div>

        {/* TOTAL TAKE AWAY */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-yellow-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#596681]">
                Total Take Away
              </p>
              <p className="text-2xl font-bold text-[#12213f] mt-1">
                {totalTakeAway}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700 shrink-0">
              <ShoppingBag size={21} />
            </div>
          </div>
        </div>
      </div>

      {/* SALES VS TARGET CARD WITH ANIMATED RELOAD */}
      <div
        className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-yellow-100 relative overflow-hidden transition-all duration-1000 ease-out"
        style={{
          borderColor:
            animatedPercent >= 100 ? "rgba(252, 211, 77, 1)" : "#fef9c3",
          boxShadow:
            animatedPercent >= 100
              ? "0 20px 25px -5px rgba(251, 191, 36, 0.15), 0 8px 10px -6px rgba(251, 191, 36, 0.1)"
              : "none",
        }}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pb-4 border-b border-gray-100 b-6">
          <div>
            <h2 className="text-lg font-bold text-[#12213f] flex items-center gap-2">
              Sales vs Target
              {animatedPercent >= 100 && (
                <Trophy size={20} className="text-amber-500 animate-bounce" />
              )}
            </h2>
            <p className="text-xs text-[#596681] mt-1">
              Goal: ${targetAmount.toFixed(2)}
            </p>
          </div>

          {/* Dynamic Badge */}
          <span
            className={`text-xs font-extrabold px-3.5 py-1.5 rounded-full flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-all duration-700 ease-in-out ${
              animatedPercent >= 100
                ? "bg-amber-400 text-white shadow-md shadow-amber-200 uppercase tracking-wider"
                : "bg-blue-100 text-blue-700"
            }`}
          >
            {animatedPercent >= 100 ? (
              <>
                <Sparkles size={14} /> Champion Goal!
              </>
            ) : (
              `${animatedPercent}% Reached`
            )}
          </span>
        </div>

        {/* Content: Circular Chart + Progress Bar Side-by-Side */}
        <div className="flex flex-col sm:flex-row items-center gap-8">
          {/* Circular Chart */}
          <div className="shrink-0 flex items-center justify-center relative">
            <Chart
              value={animatedPercent}
              percentage={animatedPercent}
              data={doneOrders}
            />
            {animatedPercent >= 100 && (
              <div className="absolute -top-2 -right-2 bg-amber-400 text-white p-1.5 rounded-full shadow-md ring-2 ring-white">
                <Star size={16} className="fill-white" />
              </div>
            )}
          </div>

          {/* Progress Bar & Details */}
          <div className="w-full flex-1 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs font-semibold text-[#596681] mb-2">
                <span className="flex items-center gap-1">
                  Progress
                  <span
                    className="text-amber-600 font-bold text-[10px] uppercase tracking-wide transition-opacity duration-700 ease-in-out"
                    style={{ opacity: animatedPercent >= 100 ? 1 : 0 }}
                  >
                    (Goal Achieved 🎉)
                  </span>
                </span>
                <span>
                  ${totalRevenue.toFixed(2)} / ${targetAmount.toFixed(2)}
                </span>
              </div>

              {/* Progress Bar Track with Smooth Border Transition */}
              <div
                className="w-full h-5 bg-gray-100 rounded-full overflow-hidden p-0.5 mb-5 relative border transition-colors duration-1000 ease-in-out"
                style={{
                  borderColor: animatedPercent >= 100 ? "#fcd34d" : "#e5e7eb",
                }}
              >
                {/* Active Progress Bar Width Wrapper */}
                <div
                  className="h-full rounded-full relative overflow-hidden transition-[width] duration-500 ease-out"
                  style={{ width: `${animatedPercent}%` }}
                >
                  {/* Layer 1: Normal Blue State */}
                  <div
                    className="absolute inset-0 bg-blue-500 rounded-full transition-opacity duration-1000 ease-in-out"
                    style={{ opacity: animatedPercent >= 100 ? 0 : 1 }}
                  />

                  {/* Layer 2: Gold Metallic Gradient State */}
                  <div
                    className="absolute inset-0 bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-300 shadow-inner rounded-full transition-opacity duration-1000 ease-in-out"
                    style={{ opacity: animatedPercent >= 100 ? 1 : 0 }}
                  />

                  {/* Shimmer Effect */}
                  <div
                    className="absolute inset-0 bg-white/30 rounded-full animate-pulse transition-opacity duration-1000 ease-in-out"
                    style={{ opacity: animatedPercent >= 100 ? 1 : 0 }}
                  />
                </div>
              </div>
            </div>

            {/* Target Remaining / Victory Footer Box */}
            <div className="p-4 rounded-xl border relative overflow-hidden bg-gray-50 border-gray-100">
              {/* Smooth Gold Background Overlay */}
              <div
                className="absolute inset-0 bg-gradient-to-r from-amber-50 via-yellow-50 to-amber-100 border-amber-300 transition-opacity duration-1000 ease-in-out"
                style={{ opacity: animatedPercent >= 100 ? 1 : 0 }}
              />

              <div className="relative z-10 flex items-center justify-between w-full">
                <span className="text-xs font-medium text-[#596681]">
                  {animatedPercent >= 100
                    ? "Target Defeated"
                    : "Target Remaining"}
                </span>
                <span
                  className="text-sm font-bold transition-colors duration-700 ease-in-out"
                  style={{
                    color: animatedPercent >= 100 ? "#b45309" : "#12213f",
                  }}
                >
                  {animatedPercent >= 100
                    ? "🎉 Target Completed!"
                    : `$${Math.max(0, targetAmount - totalRevenue).toFixed(2)}`}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* DONE DATA / ORDER RECORD TABLE */}
      <div className="py-3">
        <div className="bg-white rounded-2xl shadow-sm border border-yellow-100 py-6">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-4 border-b border-gray-100">
            <div>
              <h2 className="text-lg font-bold text-[#12213f]">Done Data</h2>
              <p className="text-xs text-[#596681] mt-1">
                Complete order records from Orders.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">
                {totalRecord} Done
              </span>
              <span className="px-3 py-1.5 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">
                ${totalRevenue.toFixed(2)}
              </span>

              <button
                type="button"
                onClick={handleClearAllRecords}
                disabled={doneOrders.length === 0}
                className={
                  doneOrders.length === 0
                    ? "flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-200 text-gray-400 text-xs font-bold cursor-not-allowed border-none"
                    : "flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer border-none transition-colors"
                }
              >
                <Trash2 size={13} />
                Clear Records
              </button>
            </div>
          </div>

          {/* DESKTOP TABLE */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-xs font-semibold text-[#596681] bg-gray-50">
                  <th className="px-5 py-3">Order ID</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Items</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Discount</th>
                  <th className="px-5 py-3">Completed</th>
                  <th className="px-5 py-3 text-right">Status</th>
                </tr>
              </thead>

              <tbody>
                {doneOrders.length === 0 ? (
                  <tr>
                    <td
                      colSpan="7"
                      className="px-5 py-12 text-center text-sm text-gray-400"
                    >
                      No done order records yet.
                    </td>
                  </tr>
                ) : (
                  doneOrders.map((order) => {
                    const orderType = getOrderType(order);
                    const itemsCount = getItemsCount(order);
                    const discount = getOrderDiscount(order);

                    return (
                      <tr
                        key={order.id}
                        className="border-t border-gray-100 hover:bg-gray-50 transition"
                      >
                        <td className="px-5 py-4">
                          <span className="text-sm font-bold text-[#12213f]">
                            #{getOrderReference(order)}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-semibold ${
                              orderType === "take away"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-blue-100 text-blue-700"
                            }`}
                          >
                            {orderType === "take away" ? "Take Away" : "Stay"}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span className="text-sm text-[#34415b]">
                            {itemsCount} {itemsCount === 1 ? "item" : "items"}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`text-sm font-bold ${
                              order.completionType === "cancelled"
                                ? "text-rose-600"
                                : "text-emerald-600"
                            }`}
                          >
                            ${Number(order.total || 0).toFixed(2)}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span className="text-sm font-semibold text-rose-500">
                            {discount > 0
                              ? `-$${discount.toFixed(2)}`
                              : "$0.00"}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span className="text-xs text-gray-500">
                            {order.completedAt
                              ? new Date(order.completedAt).toLocaleString()
                              : "--"}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-right">
                          {/* FIX: status now reflects the actual record
                              instead of always showing "Done". */}
                          {order.completionType === "cancelled" ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-bold">
                              <XCircle size={12} />
                              Cancel
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">
                              <CheckCircle2 size={12} />
                              Done
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* MOBILE DONE DATA */}
          <div className="md:hidden p-4 space-y-3">
            {doneOrders.length === 0 ? (
              <div className="py-10 text-center text-sm text-gray-400">
                No done order records yet.
              </div>
            ) : (
              doneOrders.map((order) => {
                const orderType = getOrderType(order);
                const itemsCount = getItemsCount(order);
                const discount = getOrderDiscount(order);

                return (
                  <div
                    key={order.id}
                    className="p-4 rounded-xl bg-gray-50 border border-gray-100"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-[#12213f]">
                          #{getOrderReference(order)}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {itemsCount} {itemsCount === 1 ? "item" : "items"}
                        </p>
                      </div>

                      {/* FIX: mobile card status also reflects the
                          actual record instead of always "Done". */}
                      {order.completionType === "cancelled" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-bold">
                          <XCircle size={12} />
                          Cancel
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">
                          <CheckCircle2 size={12} />
                          Done
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-4">
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                          orderType === "take away"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {orderType === "take away" ? "Take Away" : "Stay"}
                      </span>

                      <span
                        className={`text-sm font-bold ${
                          order.completionType === "cancelled"
                            ? "text-rose-600"
                            : "text-emerald-600"
                        }`}
                      >
                        ${Number(order.total || 0).toFixed(2)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-200">
                      <span className="text-xs text-gray-500">Discount</span>
                      <span className="text-xs font-semibold text-rose-500">
                        {discount > 0 ? `-$${discount.toFixed(2)}` : "$0.00"}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
