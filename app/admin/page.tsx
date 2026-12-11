import type { Metadata } from "next";
import ReferenceAdmin from "@/components/ReferenceAdmin";

export const metadata: Metadata = {
  title: "Reference Editor | The Vedic Files",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <ReferenceAdmin />;
}
