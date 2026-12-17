import { redirect } from "next/navigation";
// There is no separate admin login: everyone signs in on /login and admins are sent to the dashboard.
export default function AdminLogin() { redirect("/login"); }
