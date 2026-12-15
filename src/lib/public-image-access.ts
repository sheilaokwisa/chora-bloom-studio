export type GalleryImageReference = {
  url: string;
  published: boolean;
};

export function canServeGalleryImage(reference: GalleryImageReference | undefined, requestedUrl: string) {
  return reference?.published === true && reference.url === requestedUrl;
}

export type MarketplaceImageReference = {
  cover_url: string | null;
  status: string;
  creator: { guardian_id: string; status: string } | null;
};

export function canServeMarketplaceImage(
  reference: MarketplaceImageReference | undefined,
  path: string,
  requestedUrl: string,
) {
  const ownerFolder = path.split("/")[0];
  return Boolean(
    reference &&
      reference.status === "approved" &&
      reference.creator?.status === "approved" &&
      reference.cover_url === requestedUrl &&
      ownerFolder === reference.creator.guardian_id,
  );
}