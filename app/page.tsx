import Showcase from '@/components/sections/showcase';
import Header from '@/components/sections/header';
import Footer from '@/components/sections/footer';

export default function Home() {
  return (
    <div className="relative mx-auto flex max-w-[720px] flex-col px-4 md:px-0">
      <Header />
      <Showcase />
      <Footer />
    </div>
  );
}
