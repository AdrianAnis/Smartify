import Image from "next/image";
import { screens, type Screen } from "./content/layar";

interface ScreenProps {
  screen: Screen;
  className?: string;
}

function PhoneScreen({ screen, className = "" }: ScreenProps) {
  return (
    <div className={`site-phone ${className}`}>
      <Image src={screen.src} alt={screen.alt} sizes="280px" />
    </div>
  );
}

export function FramedScreen({ screen, className = "" }: ScreenProps) {
  return (
    <div className={`site-frame ${className}`}>
      {screen.phone ? (
        <div className="site-frame-inner h-96 bg-hero pt-8 sm:h-[30rem] sm:pt-10">
          <PhoneScreen screen={screen} className="mx-auto w-60 sm:w-70" />
        </div>
      ) : (
        <Image src={screen.src} alt={screen.alt} sizes="(min-width: 1024px) 560px, 92vw" className="site-frame-inner" />
      )}
    </div>
  );
}

export function PairedScreens({ screen, phone }: { screen: Screen; phone: Screen }) {
  return (
    <div className="relative pb-10 pr-10 sm:pb-12 sm:pr-16">
      <FramedScreen screen={screen} />
      <PhoneScreen screen={phone} className="absolute bottom-0 right-0 w-28 sm:w-40" />
    </div>
  );
}

export function DeviceShowcase() {
  return (
    <div className="relative mx-auto max-w-5xl pb-6 sm:pr-16">
      <div className="site-laptop">
        <Image src={screens.result.src} alt={screens.result.alt} sizes="(min-width: 1080px) 960px, 92vw" priority />
      </div>
      <PhoneScreen
        screen={screens.studentScore}
        className="absolute bottom-0 right-0 hidden w-40 sm:block lg:w-52"
      />
    </div>
  );
}
