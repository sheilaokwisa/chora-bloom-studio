// Central place for site-wide contact + brand info.
export const site = {
  name: "ChoraNami",
  tagline: "Creative Education for Young Minds",
  description:
    "Art classes for children in Nairobi: weekly school clubs, homeschool lessons, group painting events and birthday parties. We bring every brush and apron.",
  phone: "+254 700 000 000",
  whatsapp: "254700000000",
  email: "hello@choranami.co.ke",
  address: "Nairobi, Kenya",
  socials: {
    instagram: "https://instagram.com/choranami",
    facebook: "https://facebook.com/choranami",
    tiktok: "https://tiktok.com/@choranami",
  },
};

export const nav = [
  { to: "/programs", label: "Programs" },
  { to: "/gallery", label: "Gallery" },
  { to: "/about", label: "About" },
  { to: "/events", label: "Events" },
  { to: "/contact", label: "Contact" },
] as const;
