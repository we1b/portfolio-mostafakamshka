import { redirect } from "next/navigation";

export const dynamic = "force-static";

export default function StartProjectRedirect() {
  redirect("/en/start-a-project/");
}
