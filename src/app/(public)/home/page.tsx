import NavigationBar from "@/components/navbar";
import FirstHomePage from "@/components/home/home-1";
import SecondHomePage from "@/components/home/home-2";
import ThirdHomePage from "@/components/home/home-3";
import FourHomePage from "@/components/home/home-4";
import FifthHomePage from "@/components/home/home-5";
import Footer from "@/components/footer";

export default function HomePage() {
  return (
    <div className="bg-[#f9ead4]">
      <NavigationBar />
      <main>
        <FirstHomePage />
        <SecondHomePage />
        <ThirdHomePage />
        <FourHomePage />
        <FifthHomePage />
      </main>
      <Footer />
    </div>
  );
}
