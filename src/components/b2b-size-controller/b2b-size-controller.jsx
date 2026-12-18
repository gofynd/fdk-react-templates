/**
 * QuantityControl is a React component that provides a user interface for incrementing
 * and decrementing a numerical count, typically used for adjusting quantities in a cart.
 *
 * @param {Object} props - The properties object.
 * @param {boolean} props.isCartUpdating - Indicates whether the cart is currently updating,
 * which disables the increment and decrement buttons when true.
 * @param {number} [props.count=0] - The current count or quantity to be displayed.
 * @param {Function} [props.onDecrementClick=() => {}] - Callback function to be called when
 * the decrement button is clicked.
 * @param {Function} [props.onIncrementClick=() => {}] - Callback function to be called when
 * the increment button is clicked.
 *
 * @returns {JSX.Element} A JSX element representing the quantity control interface.
 */

import React, { useState, useEffect, useRef } from "react";
import * as styles from "./b2b-size-controller.less";
import SvgWrapper from "../core/svgWrapper/SvgWrapper";
import Tooltip from "../tool-tip/tool-tip";
import { useMobile } from "../../helper/hooks/useMobile";

function B2BSizeQuantityControll({
  isCartUpdating,
  count = 0,
  onDecrementClick = () => { },
  onIncrementClick = () => { },
  onQtyChange = () => { },
  maxCartQuantity = 0,
  minCartQuantity = 0,
  containerClassName = "",
  inputClassName = "",
  size = "",
  placeholder = "Add Qty",
  serviceable = true,
  hasError = false,
  errorMessage = "",
  sizeType = "large",
  isSizeWrapperVisible = true,
  incrementDecrementUnit = 1,
}) {
  const [quantity, setQuantity] = useState(count);
  // `quantity` is only the draft while the buyer types. Otherwise the box shows `count`
  // straight from the cart, so a new number never flashes the old one for a frame
  // (a state copy synced in an effect lags one paint behind the prop).
  const [isEditing, setIsEditing] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const [hasInternalError, setHasInternalError] = useState(hasError);
  const [internalErrorMessage, setInternalErrorMessage] =
    useState(errorMessage);

  const clearInternalError = () => {
    if (!hasError) {
      setHasInternalError(false);
      setInternalErrorMessage("");
    }
  };

  const setInternalError = (message) => {
    setHasInternalError(true);
    setInternalErrorMessage(message);
  };

  const isMobile = useMobile(0, 768);

  // Function to truncate text with ellipsis
  const truncateText = (text, limit) => {
    if (!text) return "";
    if (text.length <= limit) return text;
    return text.substring(0, limit) + "...";
  };

  // Truncate based on device type
  const displaySize = isMobile
    ? truncateText(size, 20)
    : truncateText(size, 47);

  // Show tooltip if original text is longer than the limit for the current device
  const shouldShowTooltip = isMobile ? size.length > 20 : size.length > 47;

  // Drop the draft once the cart settles (new count, or the call ended with no change).
  useEffect(() => {
    if (!isCartUpdating) {
      setQuantity(count);
      setIsEditing(false);
    }
  }, [count, isCartUpdating]);

  const shownQty = isEditing ? quantity : count;

  const onQtyFocus = () => {
    setQuantity(count);
    setIsEditing(true);
  };

  useEffect(() => {
    setHasInternalError(hasError);
    setInternalErrorMessage(errorMessage);
  }, [hasError, errorMessage]);

  const handleDecrement = (e) => {
    e.stopPropagation();
    e.preventDefault();
    clearInternalError();
    onDecrementClick(e);
  };

  const handleIncrement = (e) => {
    e.stopPropagation();
    e.preventDefault();
    clearInternalError();
    onIncrementClick(e);
  };

  const onCurrentQtyChange = (evt) => {
    const newQty = Number(evt.target?.value);
    setQuantity(newQty);

    clearInternalError();

    if (newQty && newQty > 0) {
      if (newQty % incrementDecrementUnit !== 0) {
        setInternalError(
          `Quantity must be a multiple of ${incrementDecrementUnit}`
        );
      } else if (newQty > maxCartQuantity) {
        setInternalError(`Max Quantity is ${maxCartQuantity}`);
      }
    }
  };

  const onQtyLostFocus = (evt) => {
    const currentQty = Number(quantity);

    if (!currentQty) {
      setQuantity(count);
      setIsEditing(false);
      clearInternalError();
    } else if (currentQty === count) {
      setIsEditing(false);
    } else if (currentQty !== count) {
      let newQty = currentQty;
      let shouldShowError = false;

      if (newQty > maxCartQuantity) {
        newQty = maxCartQuantity;
      } else if (newQty < minCartQuantity) {
        newQty = minCartQuantity;
      }

      if (newQty % incrementDecrementUnit !== 0) {
        newQty =
          Math.round(newQty / incrementDecrementUnit) * incrementDecrementUnit;

        if (currentQty % incrementDecrementUnit !== 0) {
          shouldShowError = true;
        }
      }

      setQuantity(newQty);

      if (shouldShowError) {
        setInternalError(
          `Quantity must be a multiple of ${incrementDecrementUnit}`
        );
      } else {
        clearInternalError();
      }

      onQtyChange(evt, newQty);
    }
  };

  const handleKeyDown = (event) => {
    /** Submit if the Enter key is pressed */
    if (event?.key === "Enter") {
      event.target?.blur?.();
      return;
    }

    /** Allow specific keys */
    const allowedKeys = ["Backspace", "ArrowLeft", "ArrowRight", "Delete"];

    const isNumber = /^[0-9]$/.test(event.key); // Allow numeric keys

    if (!isNumber && !allowedKeys.includes(event.key)) {
      event.preventDefault(); // Block invalid input
    }
  };

  return (
    <>
      <div
        className={`${styles.quantityCtrlContainer} ${styles[sizeType]} ${containerClassName} ${serviceable ? "" : styles.notServiceable
          } ${isSizeWrapperVisible ? "" : styles.borderRadius}`}
      >
        {isSizeWrapperVisible && (
          <div
            className={styles.sizeWrapper}
            onMouseEnter={() => shouldShowTooltip && setShowTooltip(true)}
            onMouseLeave={() => setShowTooltip(false)}
          >
            <Tooltip
              title={size}
              position="top"
              showTooltip={shouldShowTooltip}
            >
              <p className={`${styles.size} ${styles[sizeType]}`}>
                {displaySize}
              </p>
            </Tooltip>
          </div>
        )}

        <div
          className={`${styles.quantityControl} ${!isSizeWrapperVisible ? styles.removeBorderLeft : ""
            }`}
        >
          <button
            disabled={isCartUpdating || !serviceable || shownQty === 0}
            className={styles.decreaseCount}
            onClick={handleDecrement}
            data-testid="qty-decrement"
          >
            <div className={`${styles.svgContainer} ${styles[sizeType]}`}>
              <SvgWrapper
                svgSrc="decrease"
                className={styles.decreaseCountSvg}
              />
            </div>
          </button>
          <div className={`${styles.count} ${inputClassName}`}>
            {isCartUpdating ? (
              <div className={styles.loaderContainer}>
                <img
                  src="https://cdn.pixelbin.io/v2/b2b-commerce/original/b2b-console/animations/qty_loader_x2.gif"
                  alt="Loading"
                  className={styles.sizeLoader}
                />
              </div>
            ) : (
              <input
                className={`${styles.qtyInput} ${styles[sizeType]}`}
                placeholder={placeholder}
                type="text"
                value={shownQty === 0 ? "" : shownQty}
                onChange={onCurrentQtyChange}
                onFocus={onQtyFocus}
                onBlur={onQtyLostFocus}
                onKeyDown={handleKeyDown}
                readOnly={isCartUpdating || !serviceable}
                data-testid="quantity-input-box"
              />
            )}
          </div>
          <button
            disabled={
              isCartUpdating || shownQty === maxCartQuantity || !serviceable
            }
            className={styles.increaseCount}
            onClick={handleIncrement}
            data-testid="qty-increment"
          >
            <span className={`${styles.svgContainer} ${styles[sizeType]}`}>
              <SvgWrapper
                svgSrc="increase"
                className={styles.increaseCountSvg}
              />
            </span>
          </button>
        </div>
      </div>
      {hasInternalError && (
        <p className={styles.errorMessage}>{internalErrorMessage}</p>
      )}
    </>
  );
}

export default B2BSizeQuantityControll;
