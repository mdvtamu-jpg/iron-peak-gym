import { MenuItem, CategoryTab } from '../types';

// GYM VERSION — "menu items" are membership plans, training, classes & more.
// Structure is identical to the working cafe version so the whole engine
// (Firebase, admin panel, likes, comments, sub-options) works unchanged.
// "price" = NRs.  "options" = sub-choices (e.g. 1 month / 3 month / annual).

export const PREMIUM_MENU_ITEMS: MenuItem[] = [
  {
    id: 'strength-membership',
    name: 'Iron Forge Membership',
    nepaliName: 'आइरन फोर्ज सदस्यता',
    category: 'memberships',
    price: 2500,
    description: 'Full access to our strength and conditioning floor — Olympic platforms, power racks, free weights, and resistance machines. Train with no time limits and reach your strongest self.',
    whyLoved: 'Members love the unlimited floor access and the motivating community of lifters who push each other to new personal records every week.',
    fact: 'Strength training boosts resting metabolism for up to 48 hours after a session — you keep burning energy long after you leave.',
    ingredients: ['Full Weights Floor', 'Power Racks & Platforms', 'Locker & Shower Access', 'Free Fitness Assessment'],
    image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&q=80&w=800',
    rating: 4.9,
    reviewCount: 218,
    spicyLevel: 0,
    dietary: ['Most Popular'],
    optionsLabel: 'Choose Your Plan Duration',
    options: [
      {
        id: 'strength-1m',
        name: '1 Month',
        description: 'Perfect to get started and feel the difference. Full floor access for 30 days.',
        whyPeopleLoveIt: 'No long commitment — ideal for first-timers testing the waters.',
        priceDelta: 0,
        ingredients: ['30 days unlimited access', 'Free assessment'],
        image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&q=80&w=800'
      },
      {
        id: 'strength-3m',
        name: '3 Months',
        description: 'Build a real habit and see visible results. Includes one free personal-training taster session.',
        whyPeopleLoveIt: 'The sweet spot where transformations actually start to show.',
        priceDelta: 4000,
        ingredients: ['90 days unlimited access', '1 PT taster session', 'Body composition check'],
        image: 'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?auto=format&fit=crop&q=80&w=800'
      },
      {
        id: 'strength-12m',
        name: '12 Months (Best Value)',
        description: 'Commit to the full journey and save big. Includes quarterly progress reviews.',
        whyPeopleLoveIt: 'Lowest monthly cost and the accountability of a full-year goal.',
        priceDelta: 17500,
        ingredients: ['365 days unlimited access', 'Quarterly reviews', '2 PT sessions', 'Guest passes'],
        image: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&q=80&w=800'
      }
    ]
  },
  {
    id: 'personal-training',
    name: 'Elite Personal Training',
    nepaliName: 'व्यक्तिगत प्रशिक्षण',
    category: 'training',
    price: 1200,
    description: 'One-on-one coaching with a certified trainer who builds a plan around your goals — fat loss, muscle gain, mobility or sport performance. Every session is tailored to you.',
    whyLoved: 'Clients love the personalised attention and the accountability that makes them actually show up and progress faster than training alone.',
    fact: 'People who train with a coach are significantly more likely to stick to their program and hit their goals than those who go solo.',
    ingredients: ['Certified Coach', 'Custom Program', 'Form Correction', 'Progress Tracking'],
    image: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&q=80&w=800',
    rating: 5.0,
    reviewCount: 156,
    spicyLevel: 0,
    dietary: ['Trainer Led'],
    optionsLabel: 'Choose Session Package',
    options: [
      {
        id: 'pt-single',
        name: 'Single Session',
        description: 'One focused 60-minute one-on-one session. Great to try it out.',
        whyPeopleLoveIt: 'Zero commitment, full personalised attention.',
        priceDelta: 0,
        ingredients: ['60 min 1-on-1', 'Goal consultation'],
        image: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&q=80&w=800'
      },
      {
        id: 'pt-10',
        name: '10-Session Pack',
        description: 'Ten sessions to build momentum and real, measurable change.',
        whyPeopleLoveIt: 'Discounted rate and a structured multi-week plan.',
        priceDelta: 9000,
        ingredients: ['10 x 60 min sessions', 'Nutrition guidance', 'Progress photos'],
        image: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&q=80&w=800'
      }
    ]
  },
  {
    id: 'group-classes',
    name: 'Group Class Pass',
    nepaliName: 'समूह कक्षा',
    category: 'classes',
    price: 1800,
    description: 'Unlimited access to all group classes — HIIT, spin, yoga, Zumba, and bootcamp. High energy, great music, and a community that keeps you coming back.',
    whyLoved: 'The group energy makes tough workouts fly by — members say classes are the most fun way to stay consistent.',
    fact: 'Working out in a group has been shown to lower perceived effort and stress while boosting enjoyment and consistency.',
    ingredients: ['Unlimited Classes', 'All Class Types', 'Expert Instructors', 'Flexible Schedule'],
    image: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&q=80&w=800',
    rating: 4.8,
    reviewCount: 189,
    spicyLevel: 0,
    dietary: ['High Energy'],
    optionsLabel: 'Choose Class Focus',
    options: [
      {
        id: 'class-hiit',
        name: 'HIIT & Bootcamp',
        description: 'High-intensity interval training that torches calories and builds endurance fast.',
        whyPeopleLoveIt: 'Maximum results in minimum time — perfect for busy schedules.',
        priceDelta: 0,
        ingredients: ['45 min sessions', 'Circuit training', 'All levels welcome'],
        image: 'https://images.unsplash.com/photo-1599058917212-d750089bc07e?auto=format&fit=crop&q=80&w=800'
      },
      {
        id: 'class-yoga',
        name: 'Yoga & Mobility',
        description: 'Restorative flows to build flexibility, balance, and calm. Recover and realign.',
        whyPeopleLoveIt: 'The perfect balance to heavy training — improves recovery and posture.',
        priceDelta: 0,
        ingredients: ['60 min flows', 'Breathwork', 'Beginner friendly'],
        image: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&q=80&w=800'
      },
      {
        id: 'class-spin',
        name: 'Spin & Cardio',
        description: 'Heart-pumping indoor cycling set to powerful music. Ride your way to fitness.',
        whyPeopleLoveIt: 'Low-impact but seriously sweaty — kind on the joints, tough on calories.',
        priceDelta: 200,
        ingredients: ['45 min rides', 'Performance bikes', 'Energy playlists'],
        image: 'https://images.unsplash.com/photo-1534258936925-c58bed479fcb?auto=format&fit=crop&q=80&w=800'
      }
    ]
  },
  {
    id: 'trainer-arjun',
    name: 'Coach Arjun — Strength Specialist',
    nepaliName: 'प्रशिक्षक अर्जुन',
    category: 'trainers',
    price: 0,
    description: 'Certified strength & conditioning coach with 8 years of experience. Specialises in powerlifting, muscle building, and helping beginners build confidence under the bar.',
    whyLoved: 'Members describe Arjun as patient, motivating, and incredibly knowledgeable about safe lifting technique.',
    fact: 'Arjun has coached over 300 members to their first-ever barbell personal records.',
    ingredients: ['Strength & Conditioning', 'Powerlifting', 'Beginner Coaching', '8 Years Experience'],
    image: 'https://images.unsplash.com/photo-1567013127542-490d757e51fc?auto=format&fit=crop&q=80&w=800',
    rating: 5.0,
    reviewCount: 94,
    spicyLevel: 0,
    dietary: ['Certified Coach']
  },
  {
    id: 'trainer-priya',
    name: 'Coach Priya — Fitness & Yoga',
    nepaliName: 'प्रशिक्षक प्रिया',
    category: 'trainers',
    price: 0,
    description: 'Holistic fitness coach blending functional training, fat-loss programming, and yoga. Known for building sustainable habits and a strong mind-body connection.',
    whyLoved: 'Clients love Priyas warm energy and her focus on long-term health rather than quick fixes.',
    fact: 'Priya is a certified yoga instructor and nutrition coach, helping members train and eat smarter.',
    ingredients: ['Functional Training', 'Yoga & Mobility', 'Nutrition Coaching', 'Fat-Loss Programs'],
    image: 'https://images.unsplash.com/photo-1594381898411-846e7d193883?auto=format&fit=crop&q=80&w=800',
    rating: 5.0,
    reviewCount: 87,
    spicyLevel: 0,
    dietary: ['Certified Coach']
  },
  {
    id: 'day-pass',
    name: 'Single Day Pass',
    nepaliName: 'एक दिन पास',
    category: 'memberships',
    price: 300,
    description: 'Full gym access for one day — perfect for travellers, visitors, or anyone wanting to try us out before committing. Includes floor, classes, and locker access.',
    whyLoved: 'No commitment, full access — the easiest way to experience everything we offer in a single visit.',
    fact: 'Many of our long-term members started with a single day pass and never looked back.',
    ingredients: ['Full Day Access', 'All Facilities', 'One Group Class', 'Locker & Shower'],
    image: 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?auto=format&fit=crop&q=80&w=800',
    rating: 4.7,
    reviewCount: 63,
    spicyLevel: 0,
    dietary: ['No Commitment']
  }
];

export const PREMIUM_CATEGORIES: CategoryTab[] = [
  { id: 'all', label: 'All Programs', icon: 'Sparkles' },
  { id: 'memberships', label: 'Memberships', icon: 'Award' },
  { id: 'training', label: 'Personal Training', icon: 'Flame' },
  { id: 'classes', label: 'Group Classes', icon: 'Compass' },
  { id: 'trainers', label: 'Our Trainers', icon: 'Award' }
];
