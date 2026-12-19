import Home from "./home/page";

export const metadata = {
  title: "IGTS - Dhanak 2k27",
  description:
    "IGTS - Dhanak 2k27 is the official GATE 2027 Mock Test Series organised by the students of Indian Institute of Space Science and Technology (IIST), Thiruvananthapuram.",
  icons: {
    icon: "/images/icon.png",
  },
  url: "https://igts.dhanakiist.org",
  type: "website",
  siteName: "IGTS - Dhanak 2k27",
};

export default function RootPage() {
  return <Home />;
}
