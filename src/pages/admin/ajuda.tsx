import type { GetServerSideProps } from "next";
import AdminHelp from "@/modules/admin/presentation/AdminHelp";
import { requireAdminPage } from "@/modules/auth/server/page-auth";

export const getServerSideProps: GetServerSideProps = async (context) =>
  requireAdminPage(context, { requiredRole: "admin" });

export default function AdminHelpPage() {
  return <AdminHelp />;
}
