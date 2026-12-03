import type { GetServerSideProps } from "next";
import { requireAdminPage } from "@/modules/auth/server/page-auth";

export const getServerSideProps: GetServerSideProps = async (context) => {
  const guard = await requireAdminPage(context, { requiredRole: "admin" });
  if ("redirect" in guard || "notFound" in guard) return guard;
  return { redirect: { destination: "/admin/formularios", permanent: false } };
};

export default function AdminIndex() { return null; }
