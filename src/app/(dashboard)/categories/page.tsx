import CategoriesClient from "@/components/CategoriesClient";
import { getCategories } from "@/lib/actions";

export default async function CategoriesPage() {
  const categories = await getCategories();
  return <CategoriesClient initialCategories={categories} />;
}
