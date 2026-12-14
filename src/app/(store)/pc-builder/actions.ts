"use server";

import { getCurrentSession, getSessionToken } from "@/lib/api/account";
import { getBuilderGroups, saveCustomerBuild } from "@/lib/api/pc-builder";
import type { BuilderComponentKey } from "@/types/pc-builder";

export type SaveBuildResult = { status: "saved" | "login" | "error"; message: string };

/** Saves the build to the signed-in customer's account; asks guests to log in first. */
export async function saveBuild(
  items: { component: BuilderComponentKey; productId: string }[],
): Promise<SaveBuildResult> {
  const [token, session] = await Promise.all([getSessionToken(), getCurrentSession()]);
  if (!token || !session) {
    return { status: "login", message: "Log in to save your build to your account." };
  }

  const keys = new Set((await getBuilderGroups()).flatMap((group) => group.components.map((component) => component.key)));
  const valid =
    Array.isArray(items) &&
    items.length > 0 &&
    items.length <= 20 &&
    items.every(
      (item) =>
        typeof item?.productId === "string" && /^[\w-]{1,64}$/.test(item.productId) && keys.has(item.component),
    );
  if (!valid) {
    return { status: "error", message: "Choose at least one component before saving." };
  }

  try {
    await saveCustomerBuild(token, session.customer.id, items);
    return { status: "saved", message: "Your build has been saved to your account." };
  } catch (error) {
    console.error(error);
    return { status: "error", message: "We couldn't save your build. Please try again in a moment." };
  }
}
