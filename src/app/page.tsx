import Background from "../components/Landing/Background";
import Navbar from "../components/Landing/Navbar";
import Hero from "../components/Landing/Hero";
import ContactForm from "../components/Landing/ContactForm";
import FigmaSections from "../components/Landing/FigmaSections";
import Footer from "../components/Landing/Footer";

export default function Page() {
  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#020617] text-white selection:bg-blue-500/30">
      <Background />
      <Navbar />
      <div className="relative z-10 flex flex-col pt-0 lg:pt-20">
        <Hero />
        <FigmaSections />
        <ContactForm />
        <Footer />
      </div>
    </main>
  );
}
