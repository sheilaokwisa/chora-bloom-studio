import { photos } from "@/lib/photos";
import { crochetPhotos } from "@/lib/crochet-photos";
import { fashionPhotos } from "@/lib/fashion-photos";
import brochure from "@/assets/programmes-brochure.pdf";
import textilePhoto from "@/assets/textile-bead-art.jpg";

export type Photo = { url?: string; label: string };
export type Faq = { q: string; a: string };

export type Section = {
  slug: string;
  name: string;
  line: string;
  /** Matching program slug used to pre-select the booking form. */
  programSlug?: string;
  whoFor: string;
  whatTheyDo: string[];
  session: string[];
  included: string[];
  logistics: { label: string; value: string }[];
  photos: Photo[];
  faqs: Faq[];
  brochureUrl?: string;
};

export type ClubPage = {
  slug: "art" | "fashion" | "crochet" | "ai-teens" | "textile-bead-art";
  name: string;
  line: string;
  intro: string;
  cover: Photo;
  comingSoon?: boolean;
  sections: Section[];
  photos: Photo[];
  faqs: Faq[];
  brochureUrl?: string;
};

const ASK = "Tell us when you book and we will confirm.";
const draftLogistics = [
  { label: "Group size", value: ASK },
  { label: "Duration", value: ASK },
  { label: "Location", value: "At your school, home or venue in Nairobi." },
];

const artPhotos: Photo[] = [
  { url: photos.schoolClub, label: "Art club easels" },
  { url: photos.miniCanvases, label: "Mini canvases" },
  { url: photos.handprintFlowers, label: "Handprint flowers" },
  { url: photos.tshirtLeaves, label: "Painted T-shirt" },
  { url: photos.partyTable, label: "Party painting table" },
  { url: photos.handprintTree, label: "Handprint tree" },
];
const fashionGallery: Photo[] = Object.values(fashionPhotos)
  .slice(0, 6)
  .map((url) => ({ url, label: "Fashion club work" }));
const crochetGallery: Photo[] = Object.values(crochetPhotos)
  .slice(0, 6)
  .map((url) => ({ url, label: "Crochet club work" }));

const B = brochure;

export const CLUB_PAGES: ClubPage[] = [
  {
    slug: "textile-bead-art", name: "Textile & Bead Art", line: "Beading, embroidery and bead-and-thread artwork.",
    intro: "Children make jewellery, stitch decorative patterns and combine beads with thread on fabric. Ask us about a session for your family or school.",
    cover: { url: textilePhoto, label: "Illustrative bead jewellery, hand embroidery and beaded embroidery" },
    photos: [{ url: textilePhoto, label: "Illustrative textile and bead craft projects" }],
    faqs: [{ q: "How do I book?", a: "Choose a programme area and send an enquiry. We will confirm suitable activities, materials and a quote for your group." }],
    sections: [
      ["beading", "Beading Club", "textile-beading"],
      ["embroidery", "Embroidery Club", "textile-embroidery"],
      ["beaded-embroidery", "Beaded Embroidery", "textile-beaded-embroidery"],
    ].map(([slug, name, programSlug]) => ({
      slug, name, programSlug, line: "Hands-on bead and textile projects.", whoFor: "Children and young creators interested in making with beads and thread.",
      whatTheyDo: [], session: ["Discuss a design", "Practise the technique with guidance", "Work on a personal piece", "Share the work and tidy up"],
      included: ["Ask us to confirm materials and session arrangements when booking."], logistics: draftLogistics,
      photos: [{ url: textilePhoto, label: "Illustrative bead and textile projects" }], faqs: [],
    })),
  },
  {
    slug: "art",
    name: "Art",
    line: "Drawing, painting and making, in schools, homes and at events.",
    intro:
      "Our Art Club is where ChoraNami started. Children draw, paint and build things with their hands. A trained art teacher leads every session, and we bring all the materials.",
    cover: { url: photos.schoolClub, label: "Photo: Art club, children painting" },
    photos: artPhotos,
    brochureUrl: B,
    faqs: [
      { q: "Do you bring the materials?", a: "Yes. Paint, brushes, paper, canvases and aprons all come with us." },
      { q: "Do children need to be good at art?", a: "No. We start where each child is and help them improve from there." },
      { q: "How do I get a price?", a: "Send a booking request and we will reply with a quote for your group." },
    ],
    sections: [
      {
        slug: "school-clubs",
        name: "School Art Clubs",
        line: "A weekly after-school art club, run at your school.",
        programSlug: "school-art-clubs",
        whoFor: "Schools that want a structured art club for their pupils after lessons.",
        whatTheyDo: ["Drawing", "Painting", "Crafts", "Sculpture", "Mixed media"],
        session: ["Children arrive and put on aprons", "The teacher shows the day's skill", "Children work on their own piece", "Tidy up and share what they made"],
        included: ["10 lessons per term", "Professional art instructors", "All materials provided", "An exhibition at the end of term"],
        logistics: [
          { label: "Group size", value: ASK },
          { label: "Duration", value: "10 lessons per term" },
          { label: "Location", value: "At your school" },
        ],
        photos: artPhotos.slice(0, 3),
        brochureUrl: B,
        faqs: [
          { q: "Who runs the club?", a: "One of our professional art instructors, every week." },
          { q: "What happens at the end of term?", a: "We hold an exhibition so parents can see what the children made." },
          { q: "Does the school need to buy materials?", a: "No. All materials are included." },
        ],
      },
      {
        slug: "homeschool",
        name: "Homeschool Art Classes",
        line: "Art lessons for homeschooled children, one-on-one or in small groups.",
        programSlug: "homeschool-art-classes",
        whoFor: "Homeschooling families who want regular art lessons, for one child or a small group.",
        whatTheyDo: ["Drawing", "Painting", "Colour theory", "Crafts", "Mixed media", "Creative thinking"],
        session: ["A short warm-up sketch", "The teacher explains one new idea", "Children make their piece", "We talk about what worked"],
        included: ["A trained art teacher", "All materials provided", "Lessons planned around your child"],
        logistics: [
          { label: "Group size", value: "One-on-one or a small group" },
          { label: "Duration", value: ASK },
          { label: "Location", value: "At your home or a place you choose in Nairobi" },
        ],
        photos: artPhotos.slice(1, 4),
        brochureUrl: B,
        faqs: [
          { q: "Can siblings join together?", a: "Yes. Small groups are welcome." },
          { q: "Do you follow a curriculum?", a: "We plan lessons around your child and can fit in with your homeschool plan." },
        ],
      },
      {
        slug: "artogether",
        name: "ArTogether",
        line: "Group painting sessions for schools, churches, companies and organisations.",
        programSlug: "artogether",
        whoFor: "Schools, churches, companies and organisations with 50 or more people.",
        whatTheyDo: ["Canvas painting", "Tote bag painting", "T-shirt painting"],
        session: ["We set up the painting stations", "A short demonstration for everyone", "Everyone paints their own piece", "Pieces dry and go home with each person"],
        included: ["Instructors to guide the group", "All materials provided", "Setup and clean-up"],
        logistics: [
          { label: "Group size", value: "Minimum 50 participants" },
          { label: "Duration", value: ASK },
          { label: "Location", value: "At your venue in Nairobi" },
        ],
        photos: [artPhotos[3], artPhotos[1], { url: photos.tshirtWave, label: "Painted T-shirt" }],
        brochureUrl: B,
        faqs: [
          { q: "Is there a minimum group size?", a: "Yes. ArTogether is for groups of 50 or more." },
          { q: "What do people take home?", a: "Their own painted canvas, tote bag or T-shirt." },
        ],
      },
      {
        slug: "party-boom",
        name: "Party Boom",
        line: "Art entertainment at birthdays and events.",
        programSlug: "party-boom",
        whoFor: "Parents and hosts planning a birthday or event who want something creative for the guests.",
        whatTheyDo: ["Canvas painting", "Painting stations", "Crafts", "Creative games", "Group art projects"],
        session: ["We arrive early and set up", "Guests choose a station", "Games and a group art project", "We pack up and leave the space clean"],
        included: ["Instructors on site", "All materials provided", "Setup and clean-up"],
        logistics: [
          { label: "Group size", value: ASK },
          { label: "Duration", value: ASK },
          { label: "Location", value: "At your home or venue in Nairobi" },
        ],
        photos: [artPhotos[4], { url: photos.outdoorParty, label: "Outdoor art party" }, artPhotos[1]],
        brochureUrl: B,
        faqs: [
          { q: "Will it get messy?", a: "We cover tables and floors and clean up before we leave." },
          { q: "Can adults join in?", a: "Yes, parents often paint too." },
        ],
      },
    ],
  },
  {
    slug: "fashion",
    name: "Fashion",
    line: "Sketching, stitching and making clothes and accessories.",
    intro:
      "In Fashion Club, children sketch ideas and learn to make them with fabric and thread. This page is a draft, and we will add more details soon.",
    cover: { url: fashionPhotos ? Object.values(fashionPhotos)[0] : undefined, label: "Photo: Fashion club, children sketching" },
    photos: fashionGallery,
    faqs: [
      { q: "How do I find out more?", a: "Send us a booking request or a WhatsApp message and we will tell you what is on offer." },
    ],
    sections: [
      draftSection("about", "About Fashion Club", "What Fashion Club is and how it works.", "fashion-design-club", "Children who like drawing clothes and making things with fabric.", fashionGallery),
      draftSection("homeschool", "Homeschool Fashion Classes", "Fashion lessons for homeschooled children.", "fashion-design-club", "Homeschooling families who want fashion lessons at home.", fashionGallery),
      draftSection("school-club", "Fashion School Club", "A fashion club run at your school.", "fashion-design-club", "Schools that want a fashion club for their pupils.", fashionGallery),
    ],
  },
  {
    slug: "crochet",
    name: "Crochet",
    line: "Hooks, yarn and patience, one stitch at a time.",
    intro:
      "In Crochet Club, children learn to hold a hook and make things from yarn. This page is a draft, and we will add more details soon.",
    cover: { url: crochetPhotos.flower, label: "Photo: Crochet club, children at work" },
    photos: crochetGallery,
    faqs: [
      { q: "How do I find out more?", a: "Send us a booking request or a WhatsApp message and we will tell you what is on offer." },
    ],
    sections: [
      draftSection("about", "About Crochet Club", "What Crochet Club is and how it works.", "crochet-club", "Children who want to learn to crochet.", crochetGallery),
      draftSection("homeschool", "Homeschool Crochet Classes", "Crochet lessons for homeschooled children.", "crochet-club", "Homeschooling families who want crochet lessons at home.", crochetGallery),
      draftSection("school-club", "Crochet School Club", "A crochet club run at your school.", "crochet-club", "Schools that want a crochet club for their pupils.", crochetGallery),
    ],
  },
  {
    slug: "ai-teens",
    name: "AI for Teens",
    line: "Teens learning to use AI tools to make and create.",
    intro:
      "Teenagers learn how AI tools work and use them to make real creative projects. The Learning Hub is open: students, tutors and reviewers each have their own space, and an administrator confirms every place.",
    cover: { label: "Photo: AI for Teens" },
    comingSoon: false,
    photos: [],
    faqs: [],
    sections: [],
  },
];

function draftSection(slug: string, name: string, line: string, programSlug: string, whoFor: string, gallery: Photo[]): Section {
  return {
    slug,
    name,
    line,
    programSlug,
    whoFor,
    whatTheyDo: ["Details coming soon. Ask us and we will explain."],
    session: ["Details coming soon"],
    included: ["A ChoraNami instructor", "Details coming soon"],
    logistics: draftLogistics,
    photos: gallery.slice(0, 3),
    faqs: [{ q: "How do I book?", a: "Use the booking button below and we will get back to you with details and a quote." }],
  };
}

export const CLUB_PAGE_BY_SLUG = Object.fromEntries(CLUB_PAGES.map((c) => [c.slug, c])) as Record<string, ClubPage>;
