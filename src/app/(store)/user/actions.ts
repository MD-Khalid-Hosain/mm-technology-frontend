"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  changePassword,
  getCurrentSession,
  getSessionToken,
  revokeSession,
  saveAddress,
  updateProfile,
  type SaveResult,
} from "@/lib/api/account";
import { issueDevToken, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/api/auth";
import { usesDevMock } from "@/lib/api/config";
import { isEmail, normalizeBdPhone, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/validation";
import type { AddressState, DeliveryAddress, PasswordState, ProfileState } from "@/types/account";

const SERVER_UNREACHABLE = "We couldn't reach the server. Please try again in a moment.";

/** Signs the customer out on the API and in this browser. */
export async function logout() {
  const token = await getSessionToken();
  if (token) {
    await revokeSession(token);
  }
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/");
}

/** Token + session for an account form; guests are sent to login. */
async function signedIn(path: string) {
  const [token, session] = await Promise.all([getSessionToken(), getCurrentSession()]);
  if (!token || !session) {
    redirect(`/login?next=${encodeURIComponent(path)}`);
  }
  return { token, customer: session.customer };
}

/** Maps an API result to form state; `null` means it saved. */
function failure<Field extends string>(result: SaveResult<Field>, path: string) {
  if (result.ok) {
    return null;
  }
  if (result.unauthenticated) {
    redirect(`/login?next=${encodeURIComponent(path)}`);
  }
  return { error: result.error ?? (result.fieldErrors ? undefined : "Please check your details and try again."), fieldErrors: result.fieldErrors };
}

export async function saveProfile(_previous: ProfileState, formData: FormData): Promise<ProfileState> {
  const { token, customer } = await signedIn("/user/profile/edit");
  const name = String(formData.get("name") ?? "").trim().replace(/\s+/g, " ");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const values = { name, email };

  const fieldErrors: ProfileState["fieldErrors"] = {};
  if (name.length < 2) {
    fieldErrors.name = name ? "Name must be at least 2 characters." : "Enter your full name.";
  } else if (name.length > 60) {
    fieldErrors.name = "Name must be 60 characters or fewer.";
  }
  if (!email) {
    fieldErrors.email = "Enter your email address.";
  } else if (!isEmail(email)) {
    fieldErrors.email = "Enter a valid email address, e.g. you@example.com.";
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, values };
  }

  try {
    const result = await updateProfile(token, customer, values);
    const failed = failure(result, "/user/profile/edit");
    if (failed) {
      return { ...failed, values };
    }
  } catch (error) {
    console.error(error);
    return { error: SERVER_UNREACHABLE, values };
  }

  if (usesDevMock("auth")) {
    // Dev mock: the session token carries the customer, so issue an updated one.
    (await cookies()).set(SESSION_COOKIE, issueDevToken({ ...customer, ...values }), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });
  }
  // The header (in the layout) shows the name; re-render it, not only the page redirected to.
  refresh();
  redirect("/user/profile?updated=profile");
}

/** Laravel's limit for the address name, district and area (the inputs use the same maxLength). */
const ADDRESS_PART_MAX = 60;

export async function saveDeliveryAddress(_previous: AddressState, formData: FormData): Promise<AddressState> {
  const { token, customer } = await signedIn("/user/address");
  const text = (key: string) => String(formData.get(key) ?? "").trim().replace(/\s+/g, " ");
  const values: DeliveryAddress = {
    name: text("name"),
    phone: text("phone"),
    district: text("district"),
    area: text("area"),
    address: text("address"),
  };
  const phone = normalizeBdPhone(values.phone);

  const fieldErrors: AddressState["fieldErrors"] = {};
  if (values.name.length < 2) {
    fieldErrors.name = "Enter the receiver's full name.";
  } else if (values.name.length > ADDRESS_PART_MAX) {
    fieldErrors.name = `Name must be ${ADDRESS_PART_MAX} characters or fewer.`;
  }
  if (!values.phone) {
    fieldErrors.phone = "Enter a mobile number for delivery.";
  } else if (!phone) {
    fieldErrors.phone = "Enter a valid 11-digit mobile number (01XXXXXXXXX).";
  }
  if (!values.district) {
    fieldErrors.district = "Enter your district or city.";
  } else if (values.district.length > ADDRESS_PART_MAX) {
    fieldErrors.district = `District must be ${ADDRESS_PART_MAX} characters or fewer.`;
  }
  if (!values.area) {
    fieldErrors.area = "Enter your area or thana.";
  } else if (values.area.length > ADDRESS_PART_MAX) {
    fieldErrors.area = `Area must be ${ADDRESS_PART_MAX} characters or fewer.`;
  }
  if (values.address.length < 5) {
    fieldErrors.address = "Enter your house, road and block / village.";
  } else if (values.address.length > 200) {
    fieldErrors.address = "Address must be 200 characters or fewer.";
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, values };
  }

  try {
    const result = await saveAddress(token, customer, { ...values, phone: phone! });
    const failed = failure(result, "/user/address");
    if (failed) {
      return { ...failed, values };
    }
  } catch (error) {
    console.error(error);
    return { error: SERVER_UNREACHABLE, values };
  }
  redirect("/user/profile?updated=address");
}

export async function updatePassword(_previous: PasswordState, formData: FormData): Promise<PasswordState> {
  const { token, customer } = await signedIn("/user/password");
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const password = String(formData.get("password") ?? "");
  const passwordConfirmation = String(formData.get("passwordConfirmation") ?? "");

  const fieldErrors: PasswordState["fieldErrors"] = {};
  if (!currentPassword) {
    fieldErrors.currentPassword = "Enter your current password.";
  }
  if (!password) {
    fieldErrors.password = "Enter a new password.";
  } else if (password.length < PASSWORD_MIN_LENGTH) {
    fieldErrors.password = `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  } else if (password.length > PASSWORD_MAX_LENGTH) {
    fieldErrors.password = `Password must be ${PASSWORD_MAX_LENGTH} characters or fewer.`;
  } else if (password === currentPassword) {
    fieldErrors.password = "Choose a password different from your current one.";
  }
  if (!passwordConfirmation) {
    fieldErrors.passwordConfirmation = "Repeat your new password.";
  } else if (password && passwordConfirmation !== password) {
    fieldErrors.passwordConfirmation = "Passwords do not match.";
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  try {
    const result = await changePassword(token, customer, { currentPassword, password });
    const failed = failure(result, "/user/password");
    if (failed) {
      return failed;
    }
  } catch (error) {
    console.error(error);
    return { error: SERVER_UNREACHABLE };
  }
  return { success: "Your password has been changed." };
}
