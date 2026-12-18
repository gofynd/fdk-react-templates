/**
 * SizeHints shows the two helper lines under the size cards: the "what is in this size" chips
 * (e.g. "35 - 2 Pcs", from the size's child details) and one short suggestive line that says
 * how the buyer can pay less, or what the ordering rules are. It is shared by the PDP size
 * selector and the PLP add to cart popup, so both always say the same thing.
 *
 * The suggestion is the first scenario that applies: contract quantity left, quoted quantity
 * left, the next ladder slab that beats the current price, the best price, maximum reached,
 * minimum order quantity, order multiples, maximum order quantity.
 *
 * @param {Object} props - The properties object.
 * @param {Object} [props.best] - Price details of the active size: `contract`, `quotation`,
 * `ladder` (with `price_slabs`), `best_price`, `pricing_tier` and `currency_symbol`.
 * @param {Object} [props.display] - `{ effective, marked, symbol }`, the unit price the buyer
 * pays now, its MRP, and the currency symbol.
 * @param {boolean} [props.canSeeDiscounts=false] - Whether ladder and best-price offers may be
 * shown (signed in, and KYC approved or discounts allowed for non-KYC buyers).
 * @param {number} [props.productCartQuantity=0] - Quantity of this product in the cart, across
 * all sizes (ladder slabs are counted on it).
 * @param {number} [props.activeQuantity=0] - Quantity of the active size in the cart.
 * @param {number} [props.maxQuantity] - Maximum quantity of the active size.
 * @param {number} [props.minQuantity=1] - Minimum order quantity.
 * @param {number} [props.incrementDecrementUnit=1] - Order multiple.
 * @param {boolean} [props.showQuantityHints=true] - Show the min / multiples / max hints; off where the counter already shows the same error.
 * @param {Object} [props.moq] - Product MOQ (`maximum` is used as the last-resort hint).
 * @param {Function} [props.onLoginClick] - When set, the login hint (part="hint") renders as one
 *   tappable row with a chevron that calls this, instead of plain text.
 * @param {boolean} [props.showLoginHint=false] - Guests who cannot see full pricing / actions get
 * "Login to view Pricing and access other features" instead of any other suggestion. Pass it
 * only while the buyer is signed out, so it goes away on login.
 * @param {boolean} [props.showSavingsHint=true] - Turns the suggestive line off.
 * @param {Array<Object>} [props.childDetails=[]] - `{ seller_identifier, required_quantity }`.
 * @param {Function} [props.formatPrice] - `(value, symbol) => string`; defaults to the theme's
 * number + currency formatting.
 * @param {"all"|"chips"|"hint"} [props.part="all"] - Which part to render: both, only the size
 * chips (under the size cards), or only the suggestive line (shown above the sticky bar).
 * @param {string} [props.className] - Extra class for the wrapper.
 *
 * @returns {JSX.Element|null} The chips and/or the suggestion, or null when there is neither.
 */

import React from "react";
import { useGlobalTranslation } from "fdk-core/utils";
import * as styles from "./size-hints.less";
import { currencyFormat, numberWithCommas } from "../../helper/utils";

const PREFIX = "resource.b2b.components.size_wrapper";

const extractSizeFromSellerIdentifier = (sellerIdentifier) => {
  if (!sellerIdentifier) return "";
  const parts = sellerIdentifier.split("-");
  return parts[parts.length - 1];
};

const remaining = (entry) =>
  Math.max((entry?.total_count || 0) - (entry?.used_count || 0), 0);

// Same unit price the ladder table shows for a slab.
const getSlabPrice = (slab) =>
  slab.ladder_type === "fixed" ? slab.ladder_price : slab.offer_price;

function SizeHints({
  best = null,
  display = {},
  canSeeDiscounts = false,
  productCartQuantity = 0,
  activeQuantity = 0,
  maxQuantity,
  minQuantity = 1,
  incrementDecrementUnit = 1,
  moq = null,
  showSavingsHint = true,
  showLoginHint = false,
  onLoginClick = null,
  showQuantityHints = true,
  childDetails = [],
  formatPrice = (value, symbol) =>
    currencyFormat(numberWithCommas(value), symbol),
  part = "all",
  className = "",
}) {
  const { t } = useGlobalTranslation("translation");

  const getHint = () => {
    const symbol = display?.symbol;

    if (showLoginHint) return t(`${PREFIX}.hint_login_for_pricing`);

    // A suggestion goes away once the buyer has done what it asks: the contract / quoted
    // quantity is in the cart, a slab is reached, or the price is already the best price.
    if (
      best?.contract?.is_applicable &&
      remaining(best.contract) > activeQuantity
    ) {
      return t(`${PREFIX}.hint_contract_qty`, {
        count: remaining(best.contract),
      });
    }
    if (
      best?.quotation?.is_applicable &&
      remaining(best.quotation) > activeQuantity
    ) {
      return t(`${PREFIX}.hint_quotation_qty`, {
        count: remaining(best.quotation),
      });
    }

    if (canSeeDiscounts && best?.ladder?.is_applicable) {
      // With a pricing tier too, the tier overrides the price, so the slab's own price (and
      // the saving worked out from it) would be wrong. Only the quantity is suggested then.
      // The tier can show up as its own block or as the thing that overrode the best price.
      const hasPricingTier =
        !!best?.pricing_tier?.is_applicable ||
        best?.best_price?.override_by === "pricing_tier";
      // Without a tier, only suggest a slab that actually beats what the buyer pays now (a
      // contract or best price can already be lower than the ladder's first slabs).
      const nextSlab = [...(best.ladder.price_slabs || [])]
        .sort((a, b) => a.min_qty - b.min_qty)
        .find((slab) => {
          if (!(slab.min_qty > productCartQuantity)) return false;
          if (hasPricingTier) return true;
          const price = getSlabPrice(slab);
          return (
            !price || !(display?.effective > 0) || price < display.effective
          );
        });
      if (nextSlab) {
        // With a tier, a percentage slab still says how much the buyer saves (never an amount);
        // a fixed slab has no percentage to quote, so it only says the price per unit gets lower.
        if (hasPricingTier) {
          const tierPercent =
            nextSlab.ladder_type === "percentage"
              ? Math.round(Number(nextSlab.ladder_price))
              : 0;
          if (tierPercent > 0) {
            return productCartQuantity > 0
              ? t(`${PREFIX}.hint_ladder_tier_percent_add_more`, {
                  count: nextSlab.min_qty - productCartQuantity,
                  percent: tierPercent,
                })
              : t(`${PREFIX}.hint_ladder_tier_percent_buy`, {
                  qty: nextSlab.min_qty,
                  percent: tierPercent,
                });
          }
        }
        const slabPrice = hasPricingTier ? null : getSlabPrice(nextSlab);
        if (slabPrice) {
          // Only a percentage slab states a saving, and it is the slab's own discount (the ladder
          // table shows the same number). A fixed slab just states its price: a saving worked out
          // from the MRP would add the product's regular discount on top.
          const percent =
            nextSlab.ladder_type === "percentage" &&
            Number(nextSlab.ladder_price) > 0
              ? Math.round(Number(nextSlab.ladder_price))
              : 0;
          const values = {
            qty: nextSlab.min_qty,
            count: nextSlab.min_qty - productCartQuantity,
            price: formatPrice(slabPrice, best.currency_symbol || symbol),
          };
          let key;
          if (productCartQuantity > 0) {
            key =
              percent > 0
                ? "hint_ladder_add_more_percent"
                : "hint_ladder_add_more";
          } else {
            key =
              percent > 0 ? "hint_ladder_buy_percent" : "hint_ladder_buy";
          }
          return t(`${PREFIX}.${key}`, { ...values, percent });
        }
        // No price to show: only the quantity, counted from what is already in the cart.
        return productCartQuantity > 0
          ? t(`${PREFIX}.hint_ladder_add_more_generic`, {
              count: nextSlab.min_qty - productCartQuantity,
            })
          : t(`${PREFIX}.hint_ladder_generic`, { qty: nextSlab.min_qty });
      }
    }

    if (
      canSeeDiscounts &&
      best?.best_price?.is_applicable &&
      best?.best_price?.price
    ) {
      const bestPrice = formatPrice(
        best.best_price.price,
        best.currency_symbol || symbol
      );
      // The best price has no quantity of its own; when it matches a ladder slab, that slab's
      // quantity is what the buyer has to reach.
      const unlockSlab = [...(best?.ladder?.price_slabs || [])]
        .sort((a, b) => a.min_qty - b.min_qty)
        .find((slab) => {
          const price = getSlabPrice(slab);
          return price && price <= best.best_price.price;
        });
      if (unlockSlab && unlockSlab.min_qty > productCartQuantity) {
        return productCartQuantity > 0
          ? t(`${PREFIX}.hint_best_price_add_more`, {
              count: unlockSlab.min_qty - productCartQuantity,
              price: bestPrice,
            })
          : t(`${PREFIX}.hint_best_price_buy`, {
              qty: unlockSlab.min_qty,
              price: bestPrice,
            });
      }
      // Already paying the best price (or the slab that unlocks it is reached): nothing to suggest.
      const alreadyBest =
        (display?.effective > 0 && display.effective <= best.best_price.price) ||
        (unlockSlab && unlockSlab.min_qty <= productCartQuantity);
      if (!alreadyBest) {
        return t(`${PREFIX}.hint_best_price`, { price: bestPrice });
      }
    }

    // Quantity rules (min / multiples / max) are for screens that show no inline error of their own.
    if (!showQuantityHints) return "";

    const max = Number(maxQuantity);
    if (activeQuantity > 0 && Number.isFinite(max) && activeQuantity >= max) {
      return t(`${PREFIX}.hint_max_reached`, { max });
    }
    if (activeQuantity === 0 && minQuantity > 1) {
      return t(`${PREFIX}.hint_min_qty`, { min: minQuantity });
    }
    if (incrementDecrementUnit > 1) {
      return t(`${PREFIX}.hint_multiples`, { unit: incrementDecrementUnit });
    }
    if (moq?.maximum) {
      return t(`${PREFIX}.hint_max_qty`, { max: moq.maximum });
    }
    return "";
  };

  const hint = part !== "chips" && showSavingsHint ? getHint() : "";
  const chips =
    part !== "hint" && Array.isArray(childDetails) ? childDetails : [];

  if (!hint && !chips.length) return null;

  // Only the suggestive line: a slim strip meant to sit right above the sticky bar.
  if (part === "hint") {
    if (showLoginHint && typeof onLoginClick === "function") {
      return (
        <button
          type="button"
          className={`${styles.barHint} ${styles.barHintLink} ${className}`}
          onClick={onLoginClick}
        >
          <span>{hint}</span>
          <span className={styles.barHintChevron} aria-hidden="true">
            ›
          </span>
        </button>
      );
    }
    return <p className={`${styles.barHint} ${className}`}>{hint}</p>;
  }

  return (
    <div className={`${styles.sizeHints} ${className}`}>
      {chips.length > 0 && (
        <div className={styles.childDetailsContainer}>
          {chips.map((child, index) => (
            <div key={index} className={styles.childDetailBox}>
              <span className={styles.childSize}>
                {extractSizeFromSellerIdentifier(child.seller_identifier)}
              </span>
              <span className={styles.childSeparator}>-</span>
              <span className={styles.childQuantity}>
                {child.required_quantity} Pcs
              </span>
            </div>
          ))}
        </div>
      )}
      {!!hint && <p className={styles.savingsHint}>{hint}</p>}
    </div>
  );
}

export default SizeHints;
