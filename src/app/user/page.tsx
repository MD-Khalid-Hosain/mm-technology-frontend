import { redirect } from "next/navigation";

/** /user → the account's main page. */
export default function AccountIndexPage() {
  redirect("/user/profile");
}
