/* The Finder's questions, shared by the quiz (client) and the admin insights page (server). */

export const QUESTIONS = [
    {
        id: 'q1',
        question: "What best describes you?",
        subtitle: "This helps us understand what you’ll care about most when we pick your top matches.",
        options: [
            { id: 'nostalgia', label: 'Nostalgia hunter', description: 'Reliving childhood classics' },
            { id: 'completionist', label: 'Completionist', description: "Gotta catch 'em all" },
            { id: 'performance', label: 'Performance chaser', description: 'Wants the most powerful option' },
            { id: 'onthego', label: 'On-the-go', description: 'Commuter, traveler' },
            { id: 'gift', label: 'Finding the perfect gift', description: 'For someone special' },
        ]
    },
    {
        id: 'q2',
        question: "Form Factor - How do you want to hold it?",
        subtitle: "This is mostly about comfort and nostalgia — we’ll prioritize your preferred shape when we can.",
        options: [
            { id: 'horizontal', label: 'Classic horizontal (like Game Boy Advance)' },
            { id: 'vertical', label: 'Vertical pocket device (like original Game Boy)' },
            { id: 'clamshell', label: 'Clamshell flip-style (like DS/GBA SP)' },
            { id: 'surprise', label: 'Surprise me!' },
        ]
    },
    {
        id: 'q3',
        question: "What do you mainly want to play?",
        subtitle: "We’ll make sure your top matches can handle these systems perfectly.",
        options: [
            { id: '8bit', label: '8-16 bit era', description: 'NES, SNES, Game Boy, Genesis' },
            { id: '32bit', label: 'PlayStation 1 & Nintendo 64', description: 'The early 3D era' },
            { id: '2000s', label: '2000s Handhelds', description: 'GBA, PSP, Nintendo DS' },
            { id: '6thgen', label: '6th generation consoles', description: 'PS2, GameCube, Dreamcast' },
            { id: 'modern', label: 'Modern Era', description: 'Switch, PS3, Vita, 3DS' },
        ]
    },
    {
        id: 'q4',
        question: "What's your budget?",
        subtitle: "We’ll aim to stay inside your range. If your performance target needs more power, we’ll show the closest option and explain why.",
        options: [
            { id: 'b_under_60', label: 'Budget-friendly', description: 'Under $60' },
            { id: 'b_60_120', label: 'Sweet spot', description: '$60–$120' },
            { id: 'b_120_180', label: 'Mid-range', description: '$120–$180' },
            { id: 'b_180_300', label: 'High-end', description: '$180–$300' },
            { id: 'b_300_plus', label: 'No budget limit', description: '$300+' },
        ]
    },
    {
        id: 'q5',
        question: "How portable do you want it to be?",
        subtitle: "Portability usually trades off with screen size and comfort — we’ll balance based on your pick.",
        options: [
            { id: 'pocket', label: 'Pocket Carry', description: 'Must fit in a standard jeans pocket' },
            { id: 'jacket', label: 'Bag/Jacket Carry', description: 'I don\'t mind a little bulk if the screen is better' },
            { id: 'home', label: 'Home-focused', description: 'Portability not important, bigger screens welcome' },
            { id: 'versatile', label: 'Versatile', description: 'Mix of portability and screen size' },
        ]
    },
    {
        id: 'q6',
        question: "How much setup are you willing to do?",
        subtitle: "Some handhelds are plug-and-play, others need a bit of tuning. This keeps recommendations realistic.",
        options: [
            { id: 'beginner', label: 'Total beginner', description: 'want it to work out of the box' },
            { id: 'guide', label: 'I can follow a guide or tutorial' },
            { id: 'tinker', label: 'Happy to tinker and customize' },
            { id: 'power', label: 'Power user', description: 'give me all the options' },
        ]
    },
    {
        id: 'q7',
        question: "Any must-have features?",
        subtitle: "Optional — select only if it’s a deal-breaker. Leaving this blank gives the best recommendations.",
        multiSelect: true,
        isOptional: true,
        options: [
            { id: 'hdmi', label: 'Must have HDMI / video output' },
            { id: 'bluetooth', label: 'Must have Bluetooth', description: 'wireless audio/controllers' },
            { id: 'wifi', label: 'Must have Wi-Fi', description: 'updates, scraping, online features' },
            { id: 'dual_sticks', label: 'Must have dual analog sticks' },
            { id: 'dual_screen', label: 'Must support dual-screen', description: 'for DS games' },
            { id: 'none', label: 'None of these matter' }
        ]
    },
    {
        id: 'q8',
        question: "Does color or aesthetic matter?",
        subtitle: "We can slightly boost consoles that match your vibe.",
        isBonus: true,
        options: [
            { id: 'retro', label: 'Classic Retro', description: 'Grey, beige, DMG style, woodgrain' },
            { id: 'transparent', label: 'Transparent', description: 'Clear, atomic purple, ice blue' },
            { id: 'modern', label: 'Sleek & Modern', description: 'Matte black, silver, minimal' },
            { id: 'colorful', label: 'Fun & Colorful', description: 'Bright reds, blues, yellows' },
            { id: 'surprise', label: 'Anything, surprise me!', description: 'No color preference, just the best device' }
        ]
    }
];
