import { test } from "node:test";
import { strictEqual } from "node:assert";
import { canServeGalleryImage, canServeMarketplaceImage } from "./public-image-access";

const guardianId = "11111111-1111-4111-8111-111111111111";
const otherGuardianId = "22222222-2222-4222-8222-222222222222";
const path = `${guardianId}/photo.png`;
const imageUrl = `/api/public/marketplace-image/${encodeURIComponent(path)}`;

test("Only published gallery records can serve their exact image URL", () => {
  strictEqual(canServeGalleryImage({ url: imageUrl, published: true }, imageUrl), true);
  strictEqual(canServeGalleryImage({ url: imageUrl, published: false }, imageUrl), false);
  strictEqual(canServeGalleryImage({ url: "/another-image.png", published: true }, imageUrl), false);
});

test("Approved marketplace photos must match their seller's storage folder", () => {
  const reference = {
    cover_url: imageUrl,
    status: "approved",
    creator: { guardian_id: guardianId, status: "approved" },
  };
  strictEqual(canServeMarketplaceImage(reference, path, imageUrl), true);
  strictEqual(canServeMarketplaceImage(reference, `${otherGuardianId}/photo.png`, imageUrl), false);
});

test("Marketplace photos stay private until both listing and creator are approved", () => {
  const reference = {
    cover_url: imageUrl,
    status: "pending",
    creator: { guardian_id: guardianId, status: "approved" },
  };
  strictEqual(canServeMarketplaceImage(reference, path, imageUrl), false);
  strictEqual(canServeMarketplaceImage({ ...reference, status: "approved", creator: { guardian_id: guardianId, status: "pending" } }, path, imageUrl), false);
});