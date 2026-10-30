import studioPartyTable from "@/assets/studio-party-table.png";
import outdoorArtParty from "@/assets/outdoor-art-party.png";
import schoolArtClub from "@/assets/school-art-club.png";
import workshopTable from "@/assets/workshop-table.png";
import miniCanvasArtwork from "@/assets/mini-canvas-artwork.png";
import handprintFlowers from "@/assets/handprint-flowers.png";
import handprintTree from "@/assets/handprint-tree.png";
import fingerprintBalloon from "@/assets/fingerprint-balloon.png";
import tshirtLeaves from "@/assets/tshirt-leaves.png";
import tshirtWave from "@/assets/tshirt-wave.png";

/** Real ChoraNami photography, grouped by what each image actually shows. */
export const photos = {
  partyTable: studioPartyTable,
  outdoorParty: outdoorArtParty,
  schoolClub: schoolArtClub,
  workshopTable: workshopTable,
  miniCanvases: miniCanvasArtwork,
  handprintFlowers: handprintFlowers,
  handprintTree: handprintTree,
  fingerprintBalloon: fingerprintBalloon,
  tshirtLeaves: tshirtLeaves,
  tshirtWave: tshirtWave,
} as const;

export const galleryPhotos = [
  { url: photos.schoolClub, title: "Splash-mat easel setup", category: "School Art Clubs" },
  { url: photos.partyTable, title: "Party table ready to paint", category: "Birthday Parties" },
  { url: photos.handprintTree, title: "Four-seasons handprint tree", category: "Children's Artwork" },
  { url: photos.tshirtWave, title: "Hand-painted wave tee", category: "T-Shirt Painting" },
  { url: photos.workshopTable, title: "Planting & painting workshop", category: "Homeschool Lessons" },
  { url: photos.miniCanvases, title: "Mini canvas showcase", category: "Canvas Painting" },
  { url: photos.outdoorParty, title: "Garden art party", category: "Birthday Parties" },
  { url: photos.handprintFlowers, title: "Handprint flower garden", category: "Children's Artwork" },
  { url: photos.fingerprintBalloon, title: "Fingerprint hot-air balloon", category: "Children's Artwork" },
  { url: photos.tshirtLeaves, title: "Botanical tee printing", category: "T-Shirt Painting" },
];
