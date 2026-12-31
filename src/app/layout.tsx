import type { Metadata } from "next";

export const metadata: Metadata = {
  verification: {
    google: "QTcvasnMi-twPndCniYLq_2KSNBYBJFqjbVFV8rrbA8",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
