import React, { useState } from "react";
import { useGlobalTranslation } from "fdk-core/utils";
import * as styles from "./b2b-credit-payment.less";
import FyButton from "../core/fy-button/fy-button";
import HTMLContent from "../core/html-content/html-content";

function CreditPayment({
  getCurrencySymbol,
  getTotalValue,
  availableCredit,
  isActive = false,
  consentRequired = false,
  onReviewTerms,
  overdueBlocked = false,
  overdueAmount,
  onPayOverdue,
  lender,
  proceedToPay,
  acceptOrder,
  selectedPaymentPayload,
  enableLinkPaymentOption,
  isPaymentLoading,
  onPriceDetailsClick,
  priceFormatCurrencySymbol,
  isTablet,
  StickyPayNow,
  styles: sharedStyles,
  loader,
}) {
  const { t } = useGlobalTranslation("translation");
  const [isCreditPaymentSubmitting, setIsCreditPaymentSubmitting] =
    useState(false);
  const totalValue = getTotalValue();
  const formattedTotal = priceFormatCurrencySymbol(
    getCurrencySymbol,
    totalValue
  );
  const formattedCredit = priceFormatCurrencySymbol(
    getCurrencySymbol,
    availableCredit ?? 0
  );

  const isInsufficientCredit = (availableCredit ?? 0) < totalValue;
  const isCreditPaymentLoading = isPaymentLoading || isCreditPaymentSubmitting;
  const isPayDisabled =
    isCreditPaymentLoading ||
    isInsufficientCredit ||
    !isActive ||
    consentRequired ||
    overdueBlocked;

  const handlePayNow = async () => {
    if (isPayDisabled) return;
    setIsCreditPaymentSubmitting(true);
    try {
      await proceedToPay("CREDIT", selectedPaymentPayload);
      acceptOrder();
    } catch {
      // error handled by proceedToPay
    } finally {
      setIsCreditPaymentSubmitting(false);
    }
  };

  const tagline = lender?.tagline || "";
  const lenderDescription = lender?.description || "";

  return (
    <>
      <div className={styles.creditPaymentContainer}>
        <div className={styles.creditWrapper}>
          <div className={styles.creditCard}>
            <div className={styles.creditCardTopRow}>
              <p className={styles.creditLabel}>
                {t("resource.checkout.credit_available_credit")}
              </p>
              {/* Unaccepted credit terms take precedence: it is the one block
                  the buyer can clear themselves, without leaving checkout. */}
              <div
                className={`${styles.creditReadyBadge} ${
                  consentRequired
                    ? styles.creditReadyBadgeInfo
                    : overdueBlocked || !isActive || isInsufficientCredit
                      ? styles.creditReadyBadgeDanger
                      : ""
                }`}
              >
                <span aria-hidden="true">&bull;</span>
                <span>
                  {consentRequired
                    ? t("resource.checkout.credit_terms_not_accepted")
                    : overdueBlocked
                      ? t("resource.checkout.credit_overdue")
                      : !isActive
                      ? t("resource.checkout.credit_inactive")
                      : isInsufficientCredit
                        ? t("resource.checkout.credit_insufficient")
                        : t("resource.checkout.credit_ready_to_use")}
                </span>
              </div>
            </div>
            <p className={styles.creditAmount}>{formattedCredit}</p>
            {consentRequired ? (
              <p className={styles.consentRequiredMsg} role="status">
                {t("resource.checkout.credit_terms_not_accepted_msg")}
                {onReviewTerms && (
                  <>
                    {" "}
                    <button
                      type="button"
                      className={styles.reviewTermsBtn}
                      onClick={onReviewTerms}
                    >
                      {t("resource.checkout.credit_review_terms")}
                    </button>
                  </>
                )}
              </p>
            ) : overdueBlocked ? (
              // An overdue invoice blocks credit until it is paid; the server
              // refuses the order too, so this only explains it up front.
              <p className={styles.insufficientCreditMsg} role="status">
                {overdueAmount != null
                  ? t("resource.checkout.credit_overdue_msg", {
                      amount: priceFormatCurrencySymbol(getCurrencySymbol, overdueAmount),
                    })
                  : t("resource.checkout.credit_overdue_msg_no_amount")}
                {onPayOverdue && (
                  <>
                    {" "}
                    <button
                      type="button"
                      className={styles.reviewTermsBtn}
                      onClick={onPayOverdue}
                    >
                      {t("resource.checkout.credit_pay_overdue")}
                    </button>
                  </>
                )}
              </p>
            ) : !isActive ? (
              <p className={styles.insufficientCreditMsg}>
                {t("resource.checkout.credit_inactive_msg")}
              </p>
            ) : (
              isInsufficientCredit && (
                <p className={styles.insufficientCreditMsg}>
                  {t("resource.checkout.credit_insufficient_msg")}
                </p>
              )
            )}
          </div>

          {(tagline || lenderDescription) && (
            <div className={styles.infoContainer}>
              {tagline && <p className={styles.infoTag}>{tagline}</p>}
              {lenderDescription && (
                <div className={styles.infoRow}>
                  <div className={styles.infoText}>
                    <HTMLContent content={lenderDescription} />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div>
          {isTablet ? (
            <StickyPayNow
              customClassName={sharedStyles?.visibleOnTab}
              value={formattedTotal}
              onPriceDetailsClick={onPriceDetailsClick}
              enableLinkPaymentOption={enableLinkPaymentOption}
              isPaymentLoading={isCreditPaymentLoading}
              disabled={isPayDisabled}
              loader={loader}
              proceedToPay={handlePayNow}
            />
          ) : (
            <div className={styles.creditFooter}>
              <div className={styles.creditFooterLeft}>
                <span className={styles.youPayLabel}>
                  {t("resource.checkout.credit_you_pay")}
                </span>
                <span className={styles.youPayAmount}>{formattedTotal}</span>
              </div>
              <FyButton
                className={styles.creditPayBtn}
                onClick={handlePayNow}
                disabled={isPayDisabled}
                isLoading={isCreditPaymentLoading}
              >
                {t("resource.checkout.credit_pay_now")}
              </FyButton>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default CreditPayment;
