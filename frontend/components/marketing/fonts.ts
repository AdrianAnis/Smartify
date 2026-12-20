import { Inter, Plus_Jakarta_Sans } from "next/font/google";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"], weight: ["700", "800"] });

export const siteFonts = `${inter.variable} ${jakarta.variable}`;
