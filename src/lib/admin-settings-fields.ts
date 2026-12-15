/* Store Settings limits and messages shared by the forms, the server actions and the mock (B10.5). Client-safe. */

export const MAX_SHIPPING_METHODS = 10;
export const METHOD_LABEL_MAX = 80;
export const METHOD_ETA_MAX = 80;
export const METHOD_DESCRIPTION_MAX = 200;
export const SHIPPING_FEE_MAX = 100_000;

export const NO_SHIPPING_ON = "Keep at least one delivery method turned on.";
export const NO_PAYMENT_ON = "Keep at least one payment method turned on.";
