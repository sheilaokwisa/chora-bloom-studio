// Central place for site-wide contact + brand info.
export const site = {
  name: "ChoraNami",
  tagline: "Creative Education for Young Minds",
  description:
    "Art classes for children in Nairobi: weekly school clubs, homeschool lessons, group painting events and birthday parties. We bring every brush and apron.",
  phone: "0713 268 806",
  phoneIntl: "+254713268806",
  whatsapp: "254713268806",
  email: "ChoraNamihub0@gmail.com",
  address: "Nairobi, Kenya",
  socials: {
    instagram: "https://instagram.com/choranami",
    facebook: "https://facebook.com/choranami",
    tiktok: "https://tiktok.com/@choranami",
  },
};

export const clubNav = [
  { club: "art", label: "Art" },
  { club: "fashion", label: "Fashion" },
  { club: "crochet", label: "Crochet" },
  { club: "textile-bead-art", label: "Textile & Bead Art" },
  { club: "ai-teens", label: "AI for Teens" },
] as const;

export const whatsappLink = (topic = "your clubs") =>
  `https://wa.me/254713268806?text=${encodeURIComponent(`Hello ChoraNami, I would like to know more about ${topic}`)}`;

export const nav = [
  { to: "/gallery", label: "Gallery" },
  { to: "/marketplace", label: "Marketplace" },
  { to: "/shop", label: "Shop With Us" },
  { to: "/about", label: "About" },
  { to: "/events", label: "Events" },
  { to: "/contact", label: "Contact" },
] as const;
