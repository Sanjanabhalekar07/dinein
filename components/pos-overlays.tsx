"use client";
import { useState, type ChangeEvent } from "react";
import { usePos } from "@/components/pos-provider";
import MenuItemImage from "@/components/menu-item-image";
import { allocateCents, lineUnitPrice } from "@/lib/pos-domain";
import type {
  MenuItem,
  MenuModifier,
  OrderLine,
  PaymentMethod,
} from "@/lib/pos-data";

const money = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(amount);
const itemById = (id: string, items: MenuItem[]) =>
  items.find((item) => item.id === id);
const modifiersByCategory: Record<MenuItem["category"], MenuModifier[]> = {
  Starters: [
    { id: "extra-sauce", label: "Extra sauce", price: 30 },
    { id: "no-garnish", label: "No garnish", price: 0 },
  ],
  Mains: [
    { id: "extra-protein", label: "Extra protein", price: 120 },
    { id: "no-onion", label: "No onion", price: 0 },
  ],
  "Street Food": [
    { id: "extra-chutney", label: "Extra chutney", price: 25 },
    { id: "extra-pav", label: "Extra pav", price: 20 },
  ],
  "South Indian": [
    { id: "extra-sambar", label: "Extra sambar", price: 30 },
    { id: "extra-chutney", label: "Extra chutney", price: 25 },
  ],
  Soups: [
    { id: "soup-cream", label: "Add cream", price: 25 },
    { id: "soup-croutons", label: "Extra croutons", price: 30 },
  ],
  "Breads & Sides": [
    { id: "extra-butter", label: "Extra butter", price: 20 },
    { id: "roasted-garlic", label: "Roasted garlic", price: 25 },
  ],
  Drinks: [
    { id: "extra-syrup", label: "Add flavor syrup", price: 30 },
    { id: "less-ice", label: "Less ice", price: 0 },
  ],
  Desserts: [
    { id: "ice-cream", label: "Add ice cream", price: 80 },
    { id: "extra-cream", label: "Extra cream", price: 40 },
  ],
};
const lineVariantLabel = (line: OrderLine) =>
  line.variant ? `${line.variant.label} ? ` : "";

export default function PosOverlays() {
  const {
    data,
    setNotice,
    setCheckoutOrderId,
    setSplitOrderId,
    splitLineKeys,
    setSplitLineKeys,
    discountPercent,
    setDiscountPercent,
    splitPayment,
    setSplitPayment,
    paymentMethod,
    setPaymentMethod,
    guestCount,
    setGuestCount,
    guestMethods,
    setGuestMethods,
    splitMode,
    setSplitMode,
    itemGuests,
    setItemGuests,
    customizingItem,
    setCustomizingItem,
    customQuantity,
    setCustomQuantity,
    customModifierIds,
    setCustomModifierIds,
    customVariantId,
    setCustomVariantId,
    customNote,
    setCustomNote,
    setCancelOrderId,
    cancelReason,
    setCancelReason,
    setReservationTableId,
    reservationGuestName,
    setReservationGuestName,
    reservationGuests,
    setReservationGuests,
    reservationTime,
    setReservationTime,
    menuEditorId,
    menuFormName,
    setMenuFormName,
    menuFormDescription,
    setMenuFormDescription,
    menuFormCategory,
    setMenuFormCategory,
    menuFormPrice,
    setMenuFormPrice,
    menuFormStock,
    setMenuFormStock,
    menuFormLowStockThreshold,
    setMenuFormLowStockThreshold,
    menuFormImageUrl,
    setMenuFormImageUrl,
    menuFormImagePublicId,
    setMenuFormImagePublicId,
    menuFormVariants,
    setMenuFormVariants,
    menuFormModifiers,
    setMenuFormModifiers,
    menuFormAvailable,
    setMenuFormAvailable,
    menuEditorOpen,
    setMenuEditorOpen,
    categoryEditor,
    setCategoryEditor,
    categoryFormName,
    setCategoryFormName,
    tableEditorOpen,
    setTableEditorOpen,
    tableFormName,
    setTableFormName,
    tableFormSeats,
    setTableFormSeats,
    menuItems,
    menuCategories,
    splitOrder,
    checkoutOrder,
    orderPendingCancellation,
    reservationTable,
    checkoutSubtotal,
    checkoutDiscount,
    checkoutTax,
    checkoutTotal,
    splitOpenOrder,
    confirmCustomizedItem,
    printBill,
    completePayment,
    cancelOrder,
    setTableStatus,
    saveReservation,
    saveCategory,
    saveMenuItem,
    addTable,
  } = usePos();
  const [imageUploadBusy, setImageUploadBusy] = useState(false);

  async function uploadMenuImage(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setNotice("Choose a JPG, PNG, or WebP image.");
      input.value = "";
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setNotice("Choose an image smaller than 8 MB.");
      input.value = "";
      return;
    }

    setImageUploadBusy(true);
    try {
      const form = new FormData();
      form.set("file", file);
      const response = await fetch("/api/menu-images", { method: "POST", body: form });
      const result = (await response.json()) as { imageUrl?: string; imagePublicId?: string; error?: string };
      if (!response.ok || !result.imageUrl || !result.imagePublicId) {
        throw new Error(result.error ?? "Could not upload this image.");
      }
      setMenuFormImageUrl(result.imageUrl);
      setMenuFormImagePublicId(result.imagePublicId);
      setNotice("Menu image uploaded. Save the menu item to apply it.");
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : "Could not upload this image.");
    } finally {
      setImageUploadBusy(false);
      input.value = "";
    }
  }

  return (
    <>
      {" "}
      {tableEditorOpen && (
        <div
          className="payment-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setTableEditorOpen(false);
          }}
        >
          <section
            className="payment-dialog table-editor-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="table-editor-title"
          >
            <div className="payment-dialog-head">
              <div>
                <span className="ticket-kicker">FLOOR MANAGEMENT</span>
                <h2 id="table-editor-title">Add a dining table</h2>
                <p>Choose a table label and guest capacity.</p>
              </div>
              <button
                className="payment-close"
                aria-label="Close table form"
                onClick={() => setTableEditorOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="menu-editor-row table-editor-row">
              <label className="menu-editor-field">
                <span>Table name</span>
                <input
                  autoFocus
                  maxLength={12}
                  value={tableFormName}
                  onChange={(event) => setTableFormName(event.target.value)}
                  placeholder="e.g. Patio 1"
                />
              </label>
              <label className="menu-editor-field">
                <span>Seats</span>
                <select
                  value={tableFormSeats}
                  onChange={(event) => setTableFormSeats(event.target.value)}
                >
                  {[2, 4, 6, 8, 10, 12].map((seats) => (
                    <option key={seats} value={seats}>
                      {seats} seats
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="menu-editor-actions">
              <button onClick={() => setTableEditorOpen(false)}>Cancel</button>
              <button className="send-button" onClick={addTable}>
                Add table
              </button>
            </div>
          </section>
        </div>
      )}
      {menuEditorOpen && (
        <div
          className="payment-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setMenuEditorOpen(false);
          }}
        >
          <section
            className="payment-dialog menu-editor-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="menu-editor-title"
          >
            <div className="payment-dialog-head">
              <div>
                <span className="ticket-kicker">MENU MANAGER</span>
                <h2 id="menu-editor-title">
                  {menuEditorId ? "Edit menu item" : "Add a menu item"}
                </h2>
                <p>Changes are saved to this device and appear in ordering.</p>
              </div>
              <button
                className="payment-close"
                aria-label="Close menu editor"
                onClick={() => setMenuEditorOpen(false)}
              >
                ×
              </button>
            </div>
            <label className="menu-editor-field">
              <span>Item name</span>
              <input
                maxLength={60}
                value={menuFormName}
                onChange={(event) => setMenuFormName(event.target.value)}
                placeholder="e.g. House special biryani"
              />
            </label>
            <label className="menu-editor-field">
              <span>Description</span>
              <textarea
                maxLength={120}
                value={menuFormDescription}
                onChange={(event) => setMenuFormDescription(event.target.value)}
                placeholder="Ingredients or a short description"
              />
            </label>
            <div className="menu-image-picker">
              <div className="menu-image-preview">
                <MenuItemImage
                  key={menuFormImageUrl || "placeholder"}
                  src={menuFormImageUrl}
                  alt={`${menuFormName || "Menu item"} image preview`}
                  sizes="120px"
                />
              </div>
              <div className="menu-image-controls">
                <label className="menu-editor-field">
                  <span>Menu item image</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadMenuImage} disabled={imageUploadBusy} />
                </label>
                <small>JPG, PNG, or WebP. Maximum file size: 8 MB.</small>
                {imageUploadBusy && <small role="status">Uploading image...</small>}
                {menuFormImageUrl && <button type="button" className="menu-image-remove" disabled={imageUploadBusy} onClick={() => { setMenuFormImageUrl(""); setMenuFormImagePublicId(""); }}>Use placeholder image</button>}
              </div>
            </div>
            <div className="menu-editor-row">
              <label className="menu-editor-field">
                <span>Category</span>
                <select
                  value={menuFormCategory}
                  onChange={(event) =>
                    setMenuFormCategory(
                      event.target.value as MenuItem["category"],
                    )
                  }
                >
                  {menuCategories
                    .filter((entry) => entry !== "All")
                    .map((entry) => (
                      <option key={entry} value={entry}>
                        {entry}
                      </option>
                    ))}
                </select>
              </label>
              <label className="menu-editor-field">
                <span>Base price (₹)</span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={menuFormPrice}
                  onChange={(event) => setMenuFormPrice(event.target.value)}
                  placeholder="350"
                />
              </label>
            </div>
            <label className="menu-editor-field variant-editor-field">
              <span>Variants (optional, one per line: Name | Price in ₹)</span>
              <textarea
                value={menuFormVariants}
                onChange={(event) => setMenuFormVariants(event.target.value)}
                placeholder={"Half | 240\nFull | 420"}
              />
            </label>
            <label className="menu-editor-field variant-editor-field">
              <span>
                Add-ons &amp; modifiers (one per line: Name | Price in ₹; zero
                is allowed)
              </span>
              <textarea
                value={menuFormModifiers}
                onChange={(event) => setMenuFormModifiers(event.target.value)}
              />
            </label>
            <div className="menu-editor-row stock-editor-row">
              <label className="menu-editor-field">
                <span>Stock on hand (blank for untracked)</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={menuFormStock}
                  onChange={(event) => setMenuFormStock(event.target.value)}
                  placeholder="e.g. 24"
                />
              </label>
              <label className="menu-editor-field">
                <span>Low-stock alert at</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={menuFormLowStockThreshold}
                  onChange={(event) =>
                    setMenuFormLowStockThreshold(event.target.value)
                  }
                />
              </label>
            </div>
            <label className="menu-availability-check">
              <input
                type="checkbox"
                checked={menuFormAvailable}
                onChange={(event) => setMenuFormAvailable(event.target.checked)}
              />
              <span>Available to order</span>
            </label>
            <div className="menu-editor-actions">
              <button onClick={() => setMenuEditorOpen(false)}>Cancel</button>
              <button className="send-button" onClick={saveMenuItem}>
                {menuEditorId ? "Save changes" : "Add to menu"}
              </button>
            </div>
          </section>
        </div>
      )}
      {categoryEditor !== false && (
        <div
          className="payment-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setCategoryEditor(false);
          }}
        >
          <section
            className="payment-dialog menu-editor-dialog category-editor-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="category-editor-title"
          >
            <div className="payment-dialog-head">
              <div>
                <span className="ticket-kicker">MENU MANAGER</span>
                <h2 id="category-editor-title">
                  {categoryEditor ? "Rename category" : "Add a category"}
                </h2>
                <p>
                  {categoryEditor
                    ? "Menu items in this category will move together."
                    : "New categories are immediately available to menu items."}
                </p>
              </div>
              <button
                className="payment-close"
                aria-label="Close category editor"
                onClick={() => setCategoryEditor(false)}
              >
                ×
              </button>
            </div>
            <label className="menu-editor-field">
              <span>Category name</span>
              <input
                autoFocus
                maxLength={30}
                value={categoryFormName}
                onChange={(event) => setCategoryFormName(event.target.value)}
                placeholder="e.g. Seasonal"
                onKeyDown={(event) => {
                  if (event.key === "Enter") saveCategory();
                }}
              />
            </label>
            <div className="menu-editor-actions">
              <button onClick={() => setCategoryEditor(false)}>Cancel</button>
              <button className="send-button" onClick={saveCategory}>
                {categoryEditor ? "Save category" : "Add category"}
              </button>
            </div>
          </section>
        </div>
      )}
      {reservationTable && (
        <div
          className="payment-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget)
              setReservationTableId(null);
          }}
        >
          <section
            className="payment-dialog reservation-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reservation-title"
          >
            <div className="payment-dialog-head">
              <div>
                <span className="ticket-kicker">
                  TABLE {reservationTable.name} · RESERVATION
                </span>
                <h2 id="reservation-title">
                  {reservationTable.reservation
                    ? "Edit reservation"
                    : "Book this table"}
                </h2>
                <p>Save the guest details and expected arrival time.</p>
              </div>
              <button
                className="payment-close"
                aria-label="Close reservation form"
                onClick={() => setReservationTableId(null)}
              >
                ×
              </button>
            </div>
            <label className="reservation-field">
              <span>Guest name</span>
              <input
                autoFocus
                required
                maxLength={60}
                value={reservationGuestName}
                onChange={(event) =>
                  setReservationGuestName(event.target.value)
                }
                placeholder="Name for the booking"
              />
            </label>
            <div className="reservation-fields-row">
              <label className="reservation-field">
                <span>Party size</span>
                <input
                  type="number"
                  min={1}
                  max={
                    reservationTable.seats +
                    data.tables
                      .filter(
                        (table) => table.mergedInto === reservationTable.id,
                      )
                      .reduce((sum, table) => sum + table.seats, 0)
                  }
                  value={reservationGuests}
                  onChange={(event) =>
                    setReservationGuests(Number(event.target.value))
                  }
                />
              </label>
              <label className="reservation-field">
                <span>Arrival time</span>
                <input
                  type="datetime-local"
                  required
                  value={reservationTime}
                  onChange={(event) => setReservationTime(event.target.value)}
                />
              </label>
            </div>
            <div className="reservation-form-actions">
              {reservationTable.reservation && (
                <button
                  className="remove-reservation"
                  onClick={() => {
                    setTableStatus(reservationTable.id, "available");
                    setReservationTableId(null);
                    setNotice("Reservation cancelled.");
                  }}
                >
                  Cancel reservation
                </button>
              )}
              <button
                className="send-button reservation-save"
                onClick={saveReservation}
              >
                <span>Save reservation</span>
                <b>
                  Table {reservationTable.name} <i>→</i>
                </b>
              </button>
            </div>
          </section>
        </div>
      )}
      {customizingItem && (
        <div
          className="payment-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setCustomizingItem(null);
          }}
        >
          <section
            className="payment-dialog item-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="custom-item-title"
          >
            <div className="payment-dialog-head">
              <div>
                <span className="ticket-kicker">CUSTOMIZE ITEM</span>
                <h2 id="custom-item-title">{customizingItem.name}</h2>
                <p>{customizingItem.description}</p>
              </div>
              <button
                className="payment-close"
                aria-label="Close item options"
                onClick={() => setCustomizingItem(null)}
              >
                ×
              </button>
            </div>
            {customizingItem.variants?.length ? (
              <label className="variant-picker">
                <span>Size / variant</span>
                <select
                  value={customVariantId}
                  onChange={(event) => setCustomVariantId(event.target.value)}
                >
                  {customizingItem.variants.map((variant) => (
                    <option key={variant.id} value={variant.id}>
                      {variant.label} · {money(variant.price)}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <div className="modifier-section">
              <div className="modifier-heading">
                <b>Add-ons &amp; preferences</b>
                <small>Optional · choose any that apply</small>
              </div>
              {(
                customizingItem.modifiers ??
                modifiersByCategory[customizingItem.category] ??
                []
              ).length ? (
                (
                  customizingItem.modifiers ??
                  modifiersByCategory[customizingItem.category] ??
                  []
                ).map((modifier) => (
                  <label className="modifier-option" key={modifier.id}>
                    <input
                      type="checkbox"
                      checked={customModifierIds.includes(modifier.id)}
                      onChange={(event) =>
                        setCustomModifierIds((previous) =>
                          event.target.checked
                            ? [...previous, modifier.id]
                            : previous.filter((id) => id !== modifier.id),
                        )
                      }
                    />
                    <span>{modifier.label}</span>
                    <b>
                      {modifier.price > 0
                        ? `+${money(modifier.price)}`
                        : "No charge"}
                    </b>
                  </label>
                ))
              ) : (
                <p className="empty-note">
                  No add-ons configured for this item.
                </p>
              )}
            </div>
            <label className="instruction-field">
              <span>Kitchen instructions</span>
              <textarea
                maxLength={120}
                value={customNote}
                onChange={(event) => setCustomNote(event.target.value)}
                placeholder="For example: sauce on the side, well done..."
              />
              <small>{customNote.length}/120</small>
            </label>
            <div className="customize-footer">
              <div className="quantity-controls customize-quantity">
                <button
                  aria-label="Decrease item quantity"
                  disabled={customQuantity <= 1}
                  onClick={() =>
                    setCustomQuantity((quantity) => Math.max(1, quantity - 1))
                  }
                >
                  −
                </button>
                <b>{customQuantity}</b>
                <button
                  aria-label="Increase item quantity"
                  disabled={customQuantity >= 99}
                  onClick={() =>
                    setCustomQuantity((quantity) => Math.min(99, quantity + 1))
                  }
                >
                  ＋
                </button>
              </div>
              <button
                className="send-button payment-submit"
                onClick={confirmCustomizedItem}
              >
                <span>Add to ticket</span>
                <b>
                  {money(
                    ((customizingItem.variants?.find(
                      (variant) => variant.id === customVariantId,
                    )?.price ?? customizingItem.price) +
                      (
                        customizingItem.modifiers ??
                        modifiersByCategory[customizingItem.category] ??
                        []
                      )
                        .filter((modifier) =>
                          customModifierIds.includes(modifier.id),
                        )
                        .reduce((sum, modifier) => sum + modifier.price, 0)) *
                      customQuantity,
                  )}{" "}
                  <i>→</i>
                </b>
              </button>
            </div>
          </section>
        </div>
      )}
      {splitOrder && (
        <div
          className="payment-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSplitOrderId(null);
          }}
        >
          <section
            className="payment-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="split-order-title"
          >
            <div className="payment-dialog-head">
              <div>
                <span className="ticket-kicker">
                  SPLIT ORDER · {splitOrder.id}
                </span>
                <h2 id="split-order-title">Move items to a new ticket</h2>
                <p>
                  Select complete order lines to create a separate kitchen
                  ticket and bill. Inventory is unchanged.
                </p>
              </div>
              <button
                className="payment-close"
                aria-label="Close order split"
                onClick={() => setSplitOrderId(null)}
              >
                ×
              </button>
            </div>
            <div className="split-item-assignments">
              {splitOrder.items.map((line, index) => {
                const key = line.id ?? `${line.menuItemId}-${index}`;
                const item = itemById(line.menuItemId, menuItems);
                return (
                  <label key={key}>
                    <span>
                      {line.quantity} × {item?.name ?? "Menu item"}
                      <small>
                        {money(lineUnitPrice(line, menuItems) * line.quantity)}
                      </small>
                    </span>
                    <input
                      type="checkbox"
                      checked={splitLineKeys.includes(key)}
                      onChange={(event) =>
                        setSplitLineKeys((previous) =>
                          event.target.checked
                            ? [...previous, key]
                            : previous.filter((entry) => entry !== key),
                        )
                      }
                      aria-label={`Move ${item?.name ?? "menu item"} to new ticket`}
                    />
                  </label>
                );
              })}
            </div>
            <div className="cancel-dialog-actions">
              <button onClick={() => setSplitOrderId(null)}>Cancel</button>
              <button className="send-button" onClick={splitOpenOrder}>
                Create separate ticket
              </button>
            </div>
          </section>
        </div>
      )}
      {orderPendingCancellation && (
        <div
          className="payment-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setCancelOrderId(null);
          }}
        >
          <section
            className="payment-dialog cancel-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-title"
          >
            <div className="payment-dialog-head">
              <div>
                <span className="ticket-kicker">
                  CANCEL TICKET · {orderPendingCancellation.id}
                </span>
                <h2 id="cancel-title">Cancel this order?</h2>
                <p>
                  This removes the ticket from the kitchen queue. The reason
                  will be kept in order history.
                </p>
              </div>
              <button
                className="payment-close"
                aria-label="Close cancellation"
                onClick={() => setCancelOrderId(null)}
              >
                ×
              </button>
            </div>
            <label className="discount-row cancel-reason">
              <span>Reason</span>
              <select
                value={cancelReason}
                onChange={(event) => setCancelReason(event.target.value)}
              >
                <option>Guest changed their mind</option>
                <option>Duplicate order</option>
                <option>Item unavailable</option>
                <option>Long wait time</option>
                <option>Entered by mistake</option>
              </select>
            </label>
            <div className="cancel-dialog-actions">
              <button onClick={() => setCancelOrderId(null)}>Keep order</button>
              <button
                onClick={() =>
                  cancelOrder(orderPendingCancellation.id, cancelReason)
                }
              >
                Cancel ticket
              </button>
            </div>
          </section>
        </div>
      )}
      {checkoutOrder && (
        <div
          className="payment-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setCheckoutOrderId(null);
          }}
        >
          <section
            className="payment-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-title"
          >
            <div className="payment-dialog-head">
              <div>
                <span className="ticket-kicker">
                  PAYMENT · {checkoutOrder.id}
                </span>
                <h2 id="payment-title">Complete checkout</h2>
                <p>
                  {checkoutOrder.tableId
                    ? `Table ${data.tables.find((table) => table.id === checkoutOrder.tableId)?.name}`
                    : `${checkoutOrder.type} order`}{" "}
                  ·{" "}
                  {checkoutOrder.items.reduce(
                    (sum, line) => sum + line.quantity,
                    0,
                  )}{" "}
                  items
                </p>
              </div>
              <button
                className="payment-close"
                aria-label="Close checkout"
                onClick={() => setCheckoutOrderId(null)}
              >
                ×
              </button>
            </div>
            <section
              className="invoice-print"
              aria-label="Printable guest bill"
            >
              <header>
                <span>DINE IN</span>
                <h1>Guest bill</h1>
                <p>Restaurant order summary</p>
              </header>
              <div className="invoice-meta">
                <span>
                  Order <b>{checkoutOrder.id}</b>
                </span>
                <span>
                  {new Date(checkoutOrder.createdAt).toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </span>
                <span>
                  {checkoutOrder.tableId
                    ? `Table ${data.tables.find((table) => table.id === checkoutOrder.tableId)?.name}`
                    : checkoutOrder.type}
                </span>
                {checkoutOrder.deliveryDetails && (
                  <>
                    <span>
                      {checkoutOrder.deliveryDetails.recipientName} |{" "}
                      {checkoutOrder.deliveryDetails.phone}
                    </span>
                    <span>{checkoutOrder.deliveryDetails.address}</span>
                  </>
                )}
              </div>
              <div className="invoice-lines">
                {checkoutOrder.items.map((line) => {
                  const item = itemById(line.menuItemId, menuItems);
                  return (
                    <div key={line.id ?? line.menuItemId}>
                      <span>
                        {line.quantity} x {item?.name ?? "Menu item"}
                        {(line.variant ||
                          line.modifiers?.length ||
                          line.note) && (
                          <small>
                            {lineVariantLabel(line)}
                            {line.modifiers
                              ?.map((modifier) => modifier.label)
                              .join(", ")}
                            {line.note ? ` | ${line.note}` : ""}
                          </small>
                        )}
                      </span>
                      <b>
                        {money(lineUnitPrice(line, menuItems) * line.quantity)}
                      </b>
                    </div>
                  );
                })}
              </div>
              <div className="invoice-totals">
                <div>
                  <span>Subtotal</span>
                  <b>{money(checkoutSubtotal)}</b>
                </div>
                {discountPercent > 0 && (
                  <div>
                    <span>Discount ({discountPercent}%)</span>
                    <b>-{money(checkoutDiscount)}</b>
                  </div>
                )}
                <div>
                  <span>Tax (8%)</span>
                  <b>{money(checkoutTax)}</b>
                </div>
                <div className="invoice-grand-total">
                  <span>Amount due</span>
                  <b>{money(checkoutTotal)}</b>
                </div>
              </div>
              <footer>
                Payment pending | Payment method:{" "}
                {splitPayment ? "Split payment" : paymentMethod}
                <br />
                Payment is simulated in this demonstration.
              </footer>
            </section>
            <div className="payment-summary">
              {checkoutOrder.items.map((line) => {
                const item = itemById(line.menuItemId, menuItems);
                return (
                  <div key={line.id ?? line.menuItemId}>
                    <span>
                      {line.quantity} × {item?.name ?? "Menu item"}
                      {(line.variant ||
                        line.modifiers?.length ||
                        line.note) && (
                        <small className="payment-line-details">
                          {lineVariantLabel(line)}
                          {line.modifiers
                            ?.map((modifier) => modifier.label)
                            .join(", ")}
                          {line.note ? ` · ${line.note}` : ""}
                        </small>
                      )}
                    </span>
                    <b>
                      {money(lineUnitPrice(line, menuItems) * line.quantity)}
                    </b>
                  </div>
                );
              })}
            </div>
            <label className="discount-row">
              <span>Discount</span>
              <select
                value={discountPercent}
                onChange={(event) =>
                  setDiscountPercent(Number(event.target.value))
                }
              >
                <option value={0}>No discount</option>
                <option value={5}>5% off</option>
                <option value={10}>10% off</option>
                <option value={15}>15% off</option>
              </select>
            </label>
            <div className="payment-totals">
              <div>
                <span>Subtotal</span>
                <b>{money(checkoutSubtotal)}</b>
              </div>
              {discountPercent > 0 && (
                <div>
                  <span>Discount ({discountPercent}%)</span>
                  <b className="discount-value">−{money(checkoutDiscount)}</b>
                </div>
              )}
              <div>
                <span>
                  Tax <small>(8% after discount)</small>
                </span>
                <b>{money(checkoutTax)}</b>
              </div>
              <div className="payment-total">
                <span>Amount due</span>
                <b>{money(checkoutTotal)}</b>
              </div>
            </div>
            {!splitPayment && (
              <>
                <div className="payment-method-heading">
                  <b>Payment method</b>
                  <span>SIMULATED PAYMENT</span>
                </div>
                <div className="payment-methods">
                  {(["UPI", "Card", "Cash"] as const).map((method) => (
                    <button
                      key={method}
                      className={
                        paymentMethod === method ? "method-selected" : ""
                      }
                      aria-pressed={paymentMethod === method}
                      onClick={() => setPaymentMethod(method)}
                    >
                      <span>
                        {method === "UPI" ? "⌁" : method === "Card" ? "▣" : "₹"}
                      </span>
                      {method}
                    </button>
                  ))}
                </div>
              </>
            )}
            <label className="split-payment-option">
              <input
                type="checkbox"
                checked={splitPayment}
                onChange={(event) => setSplitPayment(event.target.checked)}
              />
              <span>
                <b>Split bill between guests</b>
                <small>Divide equally; choose a method per guest</small>
              </span>
              <i />
            </label>
            {splitPayment && (
              <div className="split-methods">
                <label>
                  <span>Split style</span>
                  <select
                    value={splitMode}
                    onChange={(event) =>
                      setSplitMode(event.target.value as "equal" | "items")
                    }
                  >
                    <option value="equal">Equal shares</option>
                    <option value="items">Assign items to guests</option>
                  </select>
                </label>
                <label>
                  <span>Number of guests</span>
                  <select
                    value={guestCount}
                    onChange={(event) => {
                      const count = Number(event.target.value);
                      setGuestCount(count);
                      setGuestMethods(
                        Array.from(
                          { length: count },
                          (_, index) => guestMethods[index] ?? paymentMethod,
                        ),
                      );
                    }}
                  >
                    {Array.from({ length: 7 }, (_, index) => index + 2).map(
                      (count) => (
                        <option key={count} value={count}>
                          {count} guests
                        </option>
                      ),
                    )}
                  </select>
                </label>
                {splitMode === "items" && (
                  <div className="split-item-assignments">
                    {checkoutOrder.items.map((line, lineIndex) => {
                      const item = itemById(line.menuItemId, menuItems);
                      return (
                        <label
                          key={line.id ?? `${line.menuItemId}-${lineIndex}`}
                        >
                          <span>
                            {line.quantity} × {item?.name ?? "Menu item"}
                          </span>
                          <select
                            value={itemGuests[lineIndex] ?? 0}
                            onChange={(event) =>
                              setItemGuests((previous) => ({
                                ...previous,
                                [lineIndex]: Number(event.target.value),
                              }))
                            }
                          >
                            {Array.from({ length: guestCount }, (_, index) => (
                              <option key={index} value={index}>
                                Guest {index + 1}
                              </option>
                            ))}
                          </select>
                        </label>
                      );
                    })}
                  </div>
                )}
                {Array.from({ length: guestCount }, (_, index) => {
                  const equalAmounts = allocateCents(
                    checkoutTotal,
                    Array.from({ length: guestCount }, () => 1),
                  );
                  const itemAmounts = allocateCents(
                    checkoutTotal,
                    Array.from({ length: guestCount }, (_, guestIndex) =>
                      checkoutOrder.items.reduce(
                        (sum, line, lineIndex) =>
                          (itemGuests[lineIndex] ?? 0) === guestIndex
                            ? sum +
                              lineUnitPrice(line, menuItems) * line.quantity
                            : sum,
                        0,
                      ),
                    ),
                  );
                  const amount =
                    splitMode === "items"
                      ? itemAmounts[index]
                      : equalAmounts[index];
                  return (
                    <label key={index}>
                      <span>
                        Guest {index + 1} - {money(amount)}
                      </span>
                      <select
                        value={guestMethods[index] ?? paymentMethod}
                        onChange={(event) =>
                          setGuestMethods((previous) =>
                            previous.map((method, methodIndex) =>
                              methodIndex === index
                                ? (event.target.value as PaymentMethod)
                                : method,
                            ),
                          )
                        }
                      >
                        <option>UPI</option>
                        <option>Card</option>
                        <option>Cash</option>
                      </select>
                    </label>
                  );
                })}
              </div>
            )}
            <button
              className="secondary-button payment-print-button"
              onClick={printBill}
            >
              Print guest bill
            </button>
            <button
              className="send-button payment-submit"
              onClick={completePayment}
            >
              <span>Complete simulated payment</span>
              <b>
                {money(checkoutTotal)} <i>→</i>
              </b>
            </button>
            <p className="payment-note">No real payment will be taken.</p>
          </section>
        </div>
      )}
    </>
  );
}
