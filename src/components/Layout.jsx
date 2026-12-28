import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";

export default function Layout() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-5xl px-5 py-7"><Outlet /></main>
      <Footer />
    </>
  );
}
