export function categoryAvailable(category: { active: boolean; status: string } | null | undefined) {
  return category?.active === true && category.status === 'available';
}

export function requireCategoryAvailable(category: { active: boolean; status: string } | null | undefined) {
  if (!categoryAvailable(category)) throw new Error('This category is coming soon and is not accepting creations or purchases yet.');
}