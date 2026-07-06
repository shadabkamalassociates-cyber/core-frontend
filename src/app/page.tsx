//create a redirect page for the home page
import { redirect } from "next/navigation";

export default function Home() {
  redirect("/admin/");
}