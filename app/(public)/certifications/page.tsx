import { redirect } from "next/navigation";

// This section now lives on the home page; keep the old URL working.
export default function Page() {
  redirect("/#certifications");
}
