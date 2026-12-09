export const metaData = {
  baseUrl: "https://pixelprince.dev",
  title: "Prince",
  seoTitle: "Prince Kukreja | Design Engineer in London",
  titleShort: "Prince",
  name: "princekukreja",
  ogImage: "/og",
  description:
    "Design engineer in London. I design interfaces and build them in code: frontend, design systems, prototyping and UX research. Open to freelance projects and roles.",
  keywords: [
    "design engineer London",
    "freelance design engineer",
    "frontend developer London",
    "design systems",
    "UX research",
    "prototyping",
    "React developer",
    "Next.js developer",
    "accessible web design",
  ],
};

export const socialLinks = {
  twitter: "https://x.com/pixelprincedev",
  github: "https://github.com/princek64",
  instagram: "https://www.instagram.com/",
  linkedin: "https://www.linkedin.com/in/princekukreja/",
  linkedinRecommendations:
    "https://www.linkedin.com/in/princekukreja/details/recommendations/",
  devTo: "https://dev.to/princekukreja",
  dribbble: "https://dribbble.com/princek",
  email: "mailto:contact@pixelprince.dev",
};

// "Book a call" opens this. Set NEXT_PUBLIC_BOOKING_URL (your cal.com link) in Vercel.
// Until it is set, the button opens an email with the subject "Intro call".
export const bookingLink =
  process.env.NEXT_PUBLIC_BOOKING_URL || `${socialLinks.email}?subject=Intro%20call`;
