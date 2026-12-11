import React, { useState, useId, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import {
  checkIfNumber,
  translateDynamicLabel,
  validateEmailField,
  validatePhone,
  validatePasswordField,
} from "../../../../helper/utils";
import * as styles from "./login-password.less";
import SvgWrapper from "../../../../components/core/svgWrapper/SvgWrapper";
import MobileNumber from "../../../auth/mobile-number/mobile-number";
import { useGlobalTranslation } from "fdk-core/utils";

function loginPassword({
  loginButtonText,
  error = null,
  isForgotPassword = true,
  onForgotPasswordClick = () => {},
  onLoginFormSubmit = () => {},
  isTermsAccepted = false,
  setShowConsentTooltip = () => {},
  // When true the identifier field is labelled "Email" and accepts an email
  // address only (typing digits no longer switches it to a phone field).
  // Defaults to false so existing consumers keep "Email or Phone".
  isEmailOnly = false,
}) {
  const { t } = useGlobalTranslation("translation");
  const usernameInputId = useId();
  const passwordInputId = useId();
  const [isPasswordShow, setIsPasswordShow] = useState(false);
  const [showInputNumber, setShowInputNumber] = useState(false);

  const togglePasswordDisplay = (e) => {
    e.stopPropagation();
    e.preventDefault();
    setIsPasswordShow((prevState) => !prevState);
  };

  const handleForgotPasswordClick = (e) => {
    e.stopPropagation();
    e.preventDefault();
    onForgotPasswordClick(e);
  };

  const {
    handleSubmit,
    register,
    setValue,
    control,
    getValues,
    watch,
    setError,
    clearErrors,
    reset,
    setFocus,
    formState: { errors, isValid },
  } = useForm({
    mode: "onChange",
    defaultValues: {
      username: "",
      phone: {
        countryCode: "91",
        mobile: "",
        isValidNumber: false,
      },
      password: "",
    },
    reValidateMode: "onChange",
  });

  useEffect(() => {
    if (error) {
      clearErrors();
      setError("root", error);
    } else {
      clearErrors("root");
    }
  }, [error]);

  // Switching to email-only (e.g. header country changed) must also leave the
  // phone input if the customer had already typed digits into it.
  useEffect(() => {
    if (isEmailOnly && showInputNumber) {
      setShowInputNumber(false);
      setValue("username", getValues("phone")?.mobile || "", {
        shouldValidate: true,
      });
    }
  }, [isEmailOnly]);

  useEffect(() => {
    if (!isEmailOnly && checkIfNumber(watch("username"))) {
      const mobile = watch("username");
      setValue("phone", {
        ...getValues("phone"),
        mobile,
        isValidNumber: validatePhone(mobile),
      });
      setShowInputNumber(true);
    }
  }, [watch("username"), isEmailOnly]);

  useEffect(() => {
    if (errors?.root) {
      clearErrors("root");
    }
  }, [watch("password"), watch("username"), watch("phone")]);

  const handleFormSubmit = ({ username, phone, password }) => {
    if (!isTermsAccepted) {
      setShowConsentTooltip(true);
      return;
    }
    const data = {
      username: showInputNumber
        ? `${phone.countryCode}${phone.mobile}`
        : isEmailOnly
          ? username?.trim()
          : username,
      password,
    };
    onLoginFormSubmit(data);
  };

  useEffect(() => {
    if (!showInputNumber) {
      setFocus("username");
    }
  }, [showInputNumber]);

  const handleKeyDown = (e) => {
    if (e.key.length !== 1) return;
    if (/[a-zA-Z!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?`~ ]/.test(e.key)) {
      const { mobile } = getValues("phone") || {};
      e.preventDefault();
      setShowInputNumber(false);
      setValue("username", mobile + e.key);
    }
  };

  return (
    <form
      className={styles.loginInputWrapper}
      onSubmit={handleSubmit(handleFormSubmit)}
    >
      <div className={styles.loginMobileInput}>
        <div
          className={`${styles.loginInputGroup} ${errors?.username || errors?.phone || errors?.root ? styles.error : ""}`}
        >
          <label className={styles.loginInputTitle} htmlFor={usernameInputId}>
            {isEmailOnly
              ? t("resource.common.email")
              : t("resource.auth.login.email_or_phone")}
          </label>
          {!showInputNumber ? (
            <input
              id={usernameInputId}
              type={isEmailOnly ? "email" : "text"}
              {...(isEmailOnly
                ? { autoComplete: "email", inputMode: "email" }
                : {})}
              {...register("username", {
                validate: (value) => {
                  if (showInputNumber) {
                    return true;
                  }
                  if (isEmailOnly) {
                    return (
                      validateEmailField(value?.trim()) ||
                      t("resource.common.please_enter_valid_email_address")
                    );
                  }
                  return !!value || t("resource.common.enter_valid_username");
                },
              })}
            />
          ) : (
            <Controller
              name="phone"
              control={control}
              rules={{
                validate: (value) => {
                  if (!showInputNumber) {
                    return true;
                  }
                  return (
                    value.isValidNumber ||
                    t("resource.common.enter_valid_phone_number")
                  );
                },
              }}
              render={({ field, fieldState: { error } }) => (
                <MobileNumber
                  isShowLabel={false}
                  isFocused={true}
                  mobile={field.value.mobile}
                  countryCode={field.value.countryCode}
                  error={error}
                  handleKeyDown={handleKeyDown}
                  onChange={(value) => {
                    field.onChange(value);
                  }}
                />
              )}
            />
          )}
        </div>
        <div
          className={`${styles.loginInputGroup} ${errors?.password || errors?.root ? styles.error : ""}`}
        >
          <div style={{ position: "relative" }}>
            <label className={styles.loginInputTitle} htmlFor={passwordInputId}>
              {t("resource.auth.login.password")}
            </label>
            <input
              id={passwordInputId}
              type={isPasswordShow ? "text" : "password"}
              {...register("password", {
                validate: (value) =>
                  validatePasswordField(value) ||
                  t("resource.common.password_message"),
              })}
            />
            {watch("password") && (
              <button
                className={styles.passwordToggle}
                onClick={togglePasswordDisplay}
                aria-label={
                  !isPasswordShow
                    ? t("resource.auth.login.show_password")
                    : t("resource.auth.login.hide_password")
                }
              >
                <SvgWrapper
                  svgSrc={!isPasswordShow ? "show-password" : "hide-password"}
                />
              </button>
            )}
          </div>
          {(errors?.password || errors?.root) && (
            <p className={styles.loginAlert}>
              {errors?.password?.message || errors?.root?.message}
            </p>
          )}
        </div>

        {isForgotPassword && (
          <div className={styles.forgotBtnWrapper}>
            <button
              className={styles.forgotBtn}
              onClick={handleForgotPasswordClick}
            >
              {t("resource.auth.login.forgot_password")}
            </button>
          </div>
        )}
      </div>

      <button
        className={styles.loginButton}
        type="submit"
        disabled={!isValid}
      >
        {translateDynamicLabel(loginButtonText, t) ||
          t("resource.auth.login.login_caps")}
      </button>
    </form>
  );
}

export default loginPassword;
