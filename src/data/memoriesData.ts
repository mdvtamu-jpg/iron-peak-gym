export interface MemoryPost {
  id?: string;
  guestName: string;
  caption: string;
  imageUrl: string;
  createdAt?: any;
}

// Aesthetic pre-selected backdrops so guests can easily pick one if they do not have a custom image
export const PHOTO_PRESETS = [
  {
    name: "Golden Hearth Fire",
    url: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=600",
    icon: "🔥"
  },
  {
    name: "Saffron Spiced Thali",
    url: "https://images.unsplash.com/photo-1585938338392-50a59970d8ee?auto=format&fit=crop&q=80&w=600",
    icon: "🍛"
  },
  {
    name: "Aromatic Hot Chai",
    url: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&q=80&w=600",
    icon: "☕"
  },
  {
    name: "Cozy Dining Corner",
    url: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80&w=600",
    icon: "🕯️"
  },
  {
    name: "Workout Moment",
    url: "https://images.unsplash.com/photo-1587314168485-3236d6710814?auto=format&fit=crop&q=80&w=600",
    icon: "🍰"
  }
];

// Beautiful pre-seeded memories to show rich content before any guest creates theirs
export const PRESEEDED_MEMORIES: MemoryPost[] = [
  {
    id: "seed-1",
    guestName: "@fit_aarati",
    caption: "Down 8kg in 3 months! Coach Arjun pushed me to lift weights I never thought possible. Best decision ever. 💪🔥",
    imageUrl: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&q=80&w=600",
  },
  {
    id: "seed-2",
    guestName: "Aarav & Priya",
    caption: "Joined together as a couple and we love the group classes! The energy here keeps us coming back every day. ❤️🏋️",
    imageUrl: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80&w=600",
  },
  {
    id: "seed-3",
    guestName: "@chai_connoisseur",
    caption: "The spin classes are addictive! Great music, great energy, and I have never felt fitter. Highly recommend! 🚴🔥",
    imageUrl: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&q=80&w=600",
  },
  {
    id: "seed-4",
    guestName: "@foodie_palace",
    caption: "Coach Priya built me a custom plan and the results speak for themselves. This gym changed my life! 🏋️✨",
    imageUrl: "https://images.unsplash.com/photo-1587314168485-3236d6710814?auto=format&fit=crop&q=80&w=600"
  }
];
