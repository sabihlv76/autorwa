import { ProductsAdminClient } from "@/components/admin/ProductsAdminClient";
import { requireAdminPage } from "@/lib/auth/requireAdmin";
import * as productRepository from "@/repositories/productRepository";

const PAGE_SIZE = 20;

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireAdminPage("products");
  const resolved = await searchParams;
  const page = Number(resolved.page) || 1;

  const { items, totalPages } = await productRepository.findManyForAdmin({
    page,
    pageSize: PAGE_SIZE,
  });

  return (
    <ProductsAdminClient items={items} page={page} totalPages={totalPages} />
  );
}
